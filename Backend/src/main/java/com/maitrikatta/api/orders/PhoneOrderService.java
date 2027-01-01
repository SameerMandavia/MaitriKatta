package com.maitrikatta.api.orders;

import com.maitrikatta.api.account.AccountService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.user.RoleName;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** For staff who take an order by phone: who is calling? */
@Service
public class PhoneOrderService {

    private final UserRepository users;
    private final OrderRepository orders;
    private final AccountService accounts;

    PhoneOrderService(UserRepository users, OrderRepository orders, AccountService accounts) {
        this.users = users;
        this.orders = orders;
        this.accounts = accounts;
    }

    @Transactional(readOnly = true)
    public CallerResponse findCaller(String enteredPhone) {
        String phone = PhoneNumbers.normalize(enteredPhone).orElseThrow(() -> ApiException.validation(
                Map.of("phone", "Enter a valid 10-digit Indian mobile number.")));
        Optional<User> account = users.findByPhone(phone).filter(user -> user.getRoleName() == RoleName.CUSTOMER);
        Optional<CustomerOrder> last = orders.findFirstByCustomerPhoneOrderByIdDesc(phone);
        return new CallerResponse(account.map(User::getId).orElse(null),
                account.map(User::getName).or(() -> last.map(CustomerOrder::getCustomerName)).orElse(null),
                account.filter(user -> !user.isActive()).isPresent(),
                account.map(user -> accounts.addresses(user.getId())).orElse(List.of()),
                last.map(CustomerOrder::getDeliveryAddress).orElse(null));
    }
}
