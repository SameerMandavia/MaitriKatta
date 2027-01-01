package com.maitrikatta.api.auth;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.security.JwtService;
import com.maitrikatta.api.security.RobotCheck;
import com.maitrikatta.api.sms.PhoneCodes;
import com.maitrikatta.api.sms.PhoneCodes.Purpose;
import com.maitrikatta.api.twostep.TwoStepService;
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
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuthService {

    /** BCrypt ignores everything after 72 bytes, and non-Latin characters take several bytes each. */
    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TwoStepService twoStep;
    private final PhoneCodes phoneCodes;
    private final RobotCheck robots;
    private final TransactionTemplate transaction;
    private final String dummyHash;

    public AuthService(UserRepository users, RoleRepository roles, PasswordEncoder passwordEncoder,
                       JwtService jwtService, TwoStepService twoStep, PhoneCodes phoneCodes, RobotCheck robots,
                       PlatformTransactionManager transactionManager) {
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.twoStep = twoStep;
        this.phoneCodes = phoneCodes;
        this.robots = robots;
        this.transaction = new TransactionTemplate(transactionManager);
        this.dummyHash = passwordEncoder.encode("no-such-user");
    }

    public record Session(UserResponse user, String token) {
    }

    public Session register(RegisterRequest request) {
        String phone = normalize(request.phone());
        checkLength(request.password());
        if (users.existsByPhone(phone)) {
            throw phoneTaken();
        }
        if (phoneCodes.isOn()) {
            phoneCodes.use(phone, Purpose.SIGN_UP, request.code());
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
            throw disabled(found.get());
        }
        twoStep.check(found.get().getId(), request.code());
        return startSession(found.get());
    }

    /** Sends a code by text message. For a reset, the answer does not tell whether the number has an account. */
    public void sendCode(CodeRequest request) {
        if (!phoneCodes.isOn()) {
            throw new ApiException(HttpStatus.CONFLICT, "SMS_OFF", "We cannot send text messages at the moment.");
        }
        robots.check(request.robotToken());
        String phone = normalize(request.phone());
        boolean hasAccount = users.existsByPhone(phone);
        if (request.purpose() == Purpose.SIGN_UP && hasAccount) {
            throw phoneTaken();
        }
        phoneCodes.checkLimits(phone);
        if (request.purpose() == Purpose.SIGN_UP || hasAccount) {
            phoneCodes.send(phone, request.purpose());
        }
    }

    /** Ends every other session, so whoever knew the old password is logged out. */
    public Session resetPassword(PasswordResetRequest request) {
        String phone = normalize(request.phone());
        checkLength(request.password());
        phoneCodes.use(phone, Purpose.PASSWORD_RESET, request.code());
        String hash = passwordEncoder.encode(request.password());
        return transaction.execute(tx -> {
            User user = users.findByPhone(phone).map(User::getId).flatMap(users::lockById).flatMap(users::findById)
                    .orElseThrow(() -> ApiException.notFound("Account not found."));
            if (!user.isActive()) {
                throw disabled(user);
            }
            user.changePassword(hash);
            return startSession(user);
        });
    }

    private static String normalize(String phone) {
        return PhoneNumbers.normalize(phone).orElseThrow(() -> ApiException.validation(
                Map.of("phone", "Enter a valid 10-digit Indian mobile number.")));
    }

    private static void checkLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw ApiException.validation(Map.of("password", "This password is too long."));
        }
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

    private static ApiException disabled(User user) {
        return new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", user.getRoleName() == RoleName.CUSTOMER
                ? "This account is blocked. Please call us if you think this is a mistake."
                : "This account has been disabled.");
    }

    private static ApiException phoneTaken() {
        return new ApiException(HttpStatus.CONFLICT, "PHONE_TAKEN",
                "An account with this mobile number already exists. Please log in.");
    }
}
