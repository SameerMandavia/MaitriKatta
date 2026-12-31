package com.maitrikatta.api.staff;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.security.JwtService;
import com.maitrikatta.api.twostep.TwoStepService;
import com.maitrikatta.api.user.RoleName;
import com.maitrikatta.api.user.RoleRepository;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The accounts of admins, who all have the same rights. Every change locks all of them first. As nobody can switch
 * off their own account, this makes sure that one always stays on, even when two admins switch each other off.
 */
@Service
public class StaffService {

    /** BCrypt ignores everything after 72 bytes. */
    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TwoStepService twoStep;
    private final AuditService audit;

    StaffService(UserRepository users, RoleRepository roles, PasswordEncoder passwordEncoder, JwtService jwtService,
                 TwoStepService twoStep, AuditService audit) {
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.twoStep = twoStep;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<StaffResponse> list() {
        return users.findByRole_NameAndDeletedAtIsNullOrderById(RoleName.ADMIN).stream()
                .map(this::toResponse).toList();
    }

    @Transactional
    public StaffResponse create(StaffRequests.NewAccount request, Long actorId) {
        Staff staff = lock(actorId);
        checkPassword(staff.actor(), request.yourPassword());
        String name = TextSanitizer.singleLine(request.name());
        if (name.isEmpty()) {
            throw ApiException.validation(Map.of("name", "Enter a name."));
        }
        String email = request.email().strip().toLowerCase(Locale.ROOT);
        if (users.findByEmail(email).isPresent()) {
            throw ApiException.validation(Map.of("email", "Somebody already logs in with this email address."));
        }
        User user = users.saveAndFlush(User.admin(roles.getByName(RoleName.ADMIN), name, email,
                hash(request.password())));
        audit.record(AuditAction.ADMIN_CREATED, "User", user.getId(), null, name);
        return toResponse(user);
    }

    @Transactional
    public StaffResponse setEnabled(Long id, boolean enabled, Long actorId) {
        Staff staff = lock(actorId);
        if (id.equals(actorId) && !enabled) {
            throw new ApiException(HttpStatus.CONFLICT, "OWN_ACCOUNT", "You cannot switch off your own account.");
        }
        User user = staff.find(id);
        if (user.setEnabled(enabled)) {
            audit.record(enabled ? AuditAction.ADMIN_ENABLED : AuditAction.ADMIN_DISABLED, "User", id, null,
                    user.getName());
        }
        return toResponse(user);
    }

    /** For yourself or for somebody who forgot theirs. Returns a new session token when it is your own. */
    @Transactional
    public String changePassword(Long id, StaffRequests.NewPassword request, Long actorId) {
        Staff staff = lock(actorId);
        checkPassword(staff.actor(), request.yourPassword());
        User user = staff.find(id);
        user.changePassword(hash(request.password()));
        audit.record(AuditAction.ADMIN_PASSWORD_CHANGED, "User", id, null, user.getName());
        return id.equals(actorId) ? jwtService.issue(user) : null;
    }

    /** Returns the secret for the authenticator app. */
    @Transactional
    public String prepareTwoStep(String password, Long actorId) {
        checkPassword(lock(actorId).actor(), password);
        return twoStep.prepare(actorId);
    }

    public record TwoStepStart(List<String> recoveryCodes, String token) {

        @Override
        public String toString() {
            return "TwoStepStart[redacted]";
        }
    }

    @Transactional
    public TwoStepStart confirmTwoStep(String code, Long actorId) {
        User actor = lock(actorId).actor();
        List<String> recoveryCodes = twoStep.confirm(actorId, code);
        actor.endSessions();
        audit.record(AuditAction.ADMIN_TWO_STEP_ON, "User", actorId, null, actor.getName());
        return new TwoStepStart(recoveryCodes, jwtService.issue(actor));
    }

    /** For yourself, or for somebody who lost their phone. */
    @Transactional
    public void switchOffTwoStep(Long id, String password, Long actorId) {
        Staff staff = lock(actorId);
        checkPassword(staff.actor(), password);
        User user = staff.find(id);
        if (twoStep.switchOff(id)) {
            audit.record(AuditAction.ADMIN_TWO_STEP_OFF, "User", id, null, user.getName());
        }
    }

    private record Staff(List<User> all, User actor) {

        User find(Long id) {
            return all.stream().filter(user -> user.getId().equals(id)).findFirst()
                    .orElseThrow(() -> ApiException.notFound("This staff account does not exist."));
        }
    }

    /** The one who asks may have been switched off while this request waited for the lock. */
    private Staff lock(Long actorId) {
        List<User> all = users.lockByRole(RoleName.ADMIN);
        User actor = all.stream().filter(user -> user.getId().equals(actorId) && user.isActive()).findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED",
                        "This account has been disabled."));
        return new Staff(all, actor);
    }

    private void checkPassword(User actor, String password) {
        if (!passwordEncoder.matches(password, actor.getPasswordHash())) {
            throw ApiException.validation(Map.of("yourPassword", "This password is not correct."));
        }
    }

    private String hash(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw ApiException.validation(Map.of("password", "This password is too long."));
        }
        return passwordEncoder.encode(password);
    }

    private StaffResponse toResponse(User user) {
        return new StaffResponse(user.getId(), user.getName(), user.getEmail(), user.isActive(),
                twoStep.isOn(user.getId()), user.getCreatedAt());
    }
}
