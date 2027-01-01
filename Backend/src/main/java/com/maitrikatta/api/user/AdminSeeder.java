package com.maitrikatta.api.user;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first admin from environment variables. This is not a Flyway migration because the
 * password must be hashed and must never appear in source code.
 */
@Component
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final AppProperties.AdminSeed seed;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;

    public AdminSeeder(AppProperties properties, UserRepository users, RoleRepository roles,
                       PasswordEncoder passwordEncoder, AuditService audit) {
        this.seed = properties.adminSeed();
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
        this.audit = audit;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.existsByRole_NameAndDeletedAtIsNull(RoleName.ADMIN)) {
            return;
        }
        String email = seed.email().strip().toLowerCase(Locale.ROOT);
        int passwordBytes = seed.password().getBytes(StandardCharsets.UTF_8).length;
        if (!email.contains("@") || seed.password().length() < 12 || passwordBytes > 72) {
            throw new IllegalStateException("No admin account exists yet. Set ADMIN_EMAIL to an email address and "
                    + "ADMIN_PASSWORD to a password of 12 to 72 characters, then start again.");
        }
        User admin = users.save(User.staff(roles.getByName(RoleName.ADMIN), seed.name(), email,
                passwordEncoder.encode(seed.password())));
        audit.record(AuditAction.ADMIN_CREATED, "User", admin.getId(), null, admin.getName());
        log.info("Created the first admin account (user id {})", admin.getId());
    }
}
