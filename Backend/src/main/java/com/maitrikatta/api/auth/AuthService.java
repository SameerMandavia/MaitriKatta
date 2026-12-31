package com.maitrikatta.api.auth;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.security.JwtService;
import com.maitrikatta.api.user.RoleName;
import com.maitrikatta.api.user.RoleRepository;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    /** BCrypt ignores everything after 72 bytes, and non-Latin characters take several bytes each. */
    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String dummyHash;

    public AuthService(UserRepository users, RoleRepository roles, PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.dummyHash = passwordEncoder.encode("no-such-user");
    }

    public record Session(UserResponse user, String token) {
    }

    public Session register(RegisterRequest request) {
        String phone = PhoneNumbers.normalize(request.phone()).orElseThrow(() -> ApiException.validation(
                Map.of("phone", "Enter a valid 10-digit Indian mobile number.")));
        if (request.password().getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw ApiException.validation(Map.of("password", "This password is too long."));
        }
        if (users.existsByPhone(phone)) {
            throw phoneTaken();
        }
        User user = User.customer(roles.getByName(RoleName.CUSTOMER), TextSanitizer.singleLine(request.name()),
                phone, passwordEncoder.encode(request.password()), Instant.now());
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            // Two sign-ups with the same number at the same moment
            throw phoneTaken();
        }
        return startSession(user);
    }

    public Session login(LoginRequest request) {
        Optional<User> found = findByLogin(request.login());
        // Always check a hash, so response time does not reveal whether the account exists
        boolean passwordMatches = passwordEncoder.matches(request.password(),
                found.map(User::getPasswordHash).orElse(dummyHash));
        if (found.isEmpty() || !passwordMatches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Incorrect login or password.");
        }
        if (!found.get().isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled.");
        }
        return startSession(found.get());
    }

    public UserResponse currentUser(Long userId) {
        return users.findById(userId).map(UserMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound("Account not found."));
    }

    /** One canonical form per account, so rate limits cannot be dodged by reformatting the number. */
    static String canonicalLogin(String login) {
        return login.contains("@")
                ? login.strip().toLowerCase(Locale.ROOT)
                : PhoneNumbers.normalize(login).orElse(login.strip());
    }

    private Optional<User> findByLogin(String login) {
        String canonical = canonicalLogin(login);
        return canonical.contains("@") ? users.findByEmail(canonical) : users.findByPhone(canonical);
    }

    private Session startSession(User user) {
        return new Session(UserMapper.toResponse(user), jwtService.issue(user));
    }

    private static ApiException phoneTaken() {
        return new ApiException(HttpStatus.CONFLICT, "PHONE_TAKEN",
                "An account with this mobile number already exists. Please log in.");
    }
}
