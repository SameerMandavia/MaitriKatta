package com.maitrikatta.api.twostep;

import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import com.maitrikatta.api.security.SessionCookies;
import com.maitrikatta.api.staff.StaffService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Everybody sets up their own second step. Any admin can switch off somebody's, for when a phone is lost. */
@RestController
@RequestMapping("/api/admin/staff")
@Tag(name = "Admin: staff accounts")
public class TwoStepController {

    private final StaffService staff;
    private final SessionCookies cookies;
    private final RateLimiter rateLimiter;

    TwoStepController(StaffService staff, SessionCookies cookies, RateLimiter rateLimiter) {
        this.staff = staff;
        this.cookies = cookies;
        this.rateLimiter = rateLimiter;
    }

    record Password(@NotBlank(message = "Enter your own password.") @Size(max = 200) String yourPassword) {

        @Override
        public String toString() {
            return "Password[redacted]";
        }
    }

    record Code(@NotBlank(message = "Enter the 6 digits from the app.") @Size(max = 40) String code) {

        @Override
        public String toString() {
            return "Code[redacted]";
        }
    }

    record Secret(String secret) {

        @Override
        public String toString() {
            return "Secret[redacted]";
        }
    }

    record RecoveryCodes(List<String> recoveryCodes) {

        @Override
        public String toString() {
            return "RecoveryCodes[redacted]";
        }
    }

    @PostMapping("/me/two-step")
    Secret prepare(@Valid @RequestBody Password body, @AuthenticationPrincipal AuthUser admin) {
        rateLimiter.check(Limit.STAFF_PASSWORD_PER_USER, admin.id().toString());
        return new Secret(staff.prepareTwoStep(body.yourPassword(), admin.id()));
    }

    /** Logs this person out on every other device, as those got in without the second step. */
    @PostMapping("/me/two-step/confirm")
    ResponseEntity<RecoveryCodes> confirm(@Valid @RequestBody Code body, @AuthenticationPrincipal AuthUser admin) {
        StaffService.TwoStepStart start = staff.confirmTwoStep(body.code(), admin.id());
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookies.create(start.token()).toString())
                .body(new RecoveryCodes(start.recoveryCodes()));
    }

    @PostMapping("/{id}/two-step/off")
    ResponseEntity<Void> switchOff(@PathVariable Long id, @Valid @RequestBody Password body,
                                   @AuthenticationPrincipal AuthUser admin) {
        rateLimiter.check(Limit.STAFF_PASSWORD_PER_USER, admin.id().toString());
        staff.switchOffTwoStep(id, body.yourPassword(), admin.id());
        return ResponseEntity.noContent().build();
    }
}
