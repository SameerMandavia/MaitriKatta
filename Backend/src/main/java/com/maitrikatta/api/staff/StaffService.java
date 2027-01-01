package com.maitrikatta.api.staff;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.security.JwtService;
import com.maitrikatta.api.twostep.TwoStepService;
import com.maitrikatta.api.user.Role;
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
 * The accounts of staff. Only owners decide about others. Every change locks all accounts first. As nobody can switch
 * off their own account or change their own role, one owner always stays, even when two owners act on each other.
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
    public List<StaffResponse> list(AuthUser asking) {
        return users.findByRole_NameNotAndDeletedAtIsNullOrderById(RoleName.CUSTOMER).stream()
                .filter(user -> asking.role() == RoleName.ADMIN || user.getId().equals(asking.id()))
                .map(this::toResponse).toList();
    }

    @Transactional
    public StaffResponse create(StaffRequests.NewAccount request, Long actorId) {
        Staff staff = lock(actorId);
        staff.requireOwner();
        checkPassword(staff.actor(), request.yourPassword());
        Role role = staffRole(request.role());
        String name = TextSanitizer.singleLine(request.name());
        if (name.isEmpty()) {
            throw ApiException.validation(Map.of("name", "Enter a name."));
        }
        String email = request.email().strip().toLowerCase(Locale.ROOT);
        if (users.findByEmail(email).isPresent()) {
            throw ApiException.validation(Map.of("email", "Somebody already logs in with this email address."));
        }
        User user = users.saveAndFlush(User.staff(role, name, email,
                hash(request.password())));
        audit.record(AuditAction.ADMIN_CREATED, "User", user.getId(), null, name + ": " + request.role());
        return toResponse(user);
    }

    @Transactional
    public StaffResponse changeRole(Long id, RoleName wanted, Long actorId) {
        Staff staff = lock(actorId);
        staff.requireOwner();
        if (id.equals(actorId)) {
            throw new ApiException(HttpStatus.CONFLICT, "OWN_ACCOUNT", "You cannot change your own role.");
        }
        Role role = staffRole(wanted);
        User user = staff.find(id);
        RoleName before = user.getRoleName();
        if (before != wanted) {
            user.changeRole(role);
            audit.record(AuditAction.ADMIN_ROLE_CHANGED, "User", id, user.getName() + ": " + before,
                    user.getName() + ": " + wanted);
        }
        return toResponse(user);
    }

    private Role staffRole(RoleName wanted) {
        if (!wanted.isStaff()) {
            throw ApiException.validation(Map.of("role", "Choose what this person does."));
        }
        return roles.getByName(wanted);
    }

    @Transactional
    public StaffResponse setEnabled(Long id, boolean enabled, Long actorId) {
        Staff staff = lock(actorId);
        staff.requireOwner();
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
        staff.requireOwnerOr(id);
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
        staff.requireOwnerOr(id);
        checkPassword(staff.actor(), password);
        User user = staff.find(id);
        if (twoStep.switchOff(id)) {
            audit.record(AuditAction.ADMIN_TWO_STEP_OFF, "User", id, null, user.getName());
        }
    }

    private record Staff(List<User> all, User actor) {

        void requireOwner() {
            if (actor.getRoleName() != RoleName.ADMIN) {
                throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only the owner can do this.");
            }
        }

        /** Everybody may change their own login. */
        void requireOwnerOr(Long id) {
            if (!actor.getId().equals(id)) {
                requireOwner();
            }
        }

        User find(Long id) {
            return all.stream().filter(user -> user.getId().equals(id)).findFirst()
                    .orElseThrow(() -> ApiException.notFound("This staff account does not exist."));
        }
    }

    /** The one who asks may have been switched off while this request waited for the lock. */
    private Staff lock(Long actorId) {
        List<User> all = users.lockByRoleNot(RoleName.CUSTOMER);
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
        return new StaffResponse(user.getId(), user.getName(), user.getEmail(), user.getRoleName(), user.isActive(),
                twoStep.isOn(user.getId()), user.getCreatedAt());
    }
}
