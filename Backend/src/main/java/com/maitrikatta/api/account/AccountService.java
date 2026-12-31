package com.maitrikatta.api.account;

import com.maitrikatta.api.auth.UserMapper;
import com.maitrikatta.api.auth.UserResponse;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.content.ContentService;
import com.maitrikatta.api.orders.OrderService;
import com.maitrikatta.api.sms.PhoneCodes;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.time.Clock;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Every change locks the customer first, so changes made at the same moment wait for each other. */
@Service
public class AccountService {

    static final int MAX_ADDRESSES = 10;

    private final UserRepository users;
    private final AddressRepository addresses;
    private final OrderService orders;
    private final ContentService content;
    private final PhoneCodes phoneCodes;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    AccountService(UserRepository users, AddressRepository addresses, OrderService orders, ContentService content,
                   PhoneCodes phoneCodes, PasswordEncoder passwordEncoder, Clock clock) {
        this.users = users;
        this.addresses = addresses;
        this.orders = orders;
        this.content = content;
        this.phoneCodes = phoneCodes;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Transactional
    public UserResponse rename(Long userId, String name) {
        String clean = TextSanitizer.singleLine(name);
        if (clean.isEmpty()) {
            throw ApiException.validation(Map.of("name", "Enter your name."));
        }
        User user = lock(userId);
        user.rename(clean);
        return UserMapper.toResponse(user);
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> addresses(Long userId) {
        return toResponse(addresses.findByUserIdOrderById(userId));
    }

    @Transactional
    public List<AddressResponse> addAddress(Long userId, AddressRequest request) {
        lock(userId);
        List<Address> own = addresses.findByUserIdOrderById(userId);
        if (own.size() >= MAX_ADDRESSES) {
            throw new ApiException(HttpStatus.CONFLICT, "TOO_MANY_ADDRESSES",
                    "You can save up to " + MAX_ADDRESSES + " addresses. Delete one first.");
        }
        Address address = new Address(userId);
        write(address, request);
        own.add(addresses.save(address));
        prefer(own, own.size() == 1 || Boolean.TRUE.equals(request.preferred()) ? address : null);
        return toResponse(own);
    }

    @Transactional
    public List<AddressResponse> changeAddress(Long userId, Long id, AddressRequest request) {
        lock(userId);
        List<Address> own = addresses.findByUserIdOrderById(userId);
        Address address = find(own, id);
        write(address, request);
        prefer(own, Boolean.TRUE.equals(request.preferred()) ? address : null);
        return toResponse(own);
    }

    @Transactional
    public List<AddressResponse> deleteAddress(Long userId, Long id) {
        lock(userId);
        List<Address> own = addresses.findByUserIdOrderById(userId);
        Address address = find(own, id);
        addresses.delete(address);
        own.remove(address);
        prefer(own, address.isPreferred() && !own.isEmpty() ? own.get(0) : null);
        return toResponse(own);
    }

    /** Removes everything personal. Orders stay, without the name, phone, address and notes, for accounting. */
    @Transactional
    public void delete(Long userId, String password) {
        User user = lock(userId);
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw ApiException.validation(Map.of("password", "This password is not correct."));
        }
        if (orders.hasOpenOrders(userId)) {
            throw new ApiException(HttpStatus.CONFLICT, "ORDER_IN_PROGRESS",
                    "You have an order in progress. You can delete your account once it has been delivered.");
        }
        orders.removePersonalDetails(userId);
        addresses.deleteAllOf(userId);
        content.deleteMessagesFrom(user.getPhone());
        phoneCodes.forget(user.getPhone());
        user.delete(clock.instant());
    }

    private User lock(Long userId) {
        return users.lockById(userId).flatMap(users::findById)
                .orElseThrow(() -> ApiException.notFound("Account not found."));
    }

    private static void write(Address address, AddressRequest request) {
        String label = request.label() == null ? "" : TextSanitizer.singleLine(request.label());
        address.write(label.isEmpty() ? null : label, request.address());
    }

    /** Makes {@code chosen} the only preferred address. Null changes nothing. */
    private static void prefer(List<Address> own, Address chosen) {
        if (chosen != null) {
            own.forEach(address -> address.setPreferred(address == chosen));
        }
    }

    private static Address find(List<Address> own, Long id) {
        return own.stream().filter(address -> address.getId().equals(id)).findFirst()
                .orElseThrow(() -> ApiException.notFound("This address does not exist."));
    }

    private static List<AddressResponse> toResponse(List<Address> own) {
        return own.stream().map(Address::toResponse)
                .sorted(Comparator.comparing(AddressResponse::preferred).reversed()).toList();
    }
}
