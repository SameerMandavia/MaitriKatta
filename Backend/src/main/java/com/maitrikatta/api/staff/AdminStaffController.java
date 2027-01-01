package com.maitrikatta.api.staff;

import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import com.maitrikatta.api.security.SessionCookies;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/staff")
@Tag(name = "Admin: staff accounts")
public class AdminStaffController {

    private final StaffService staff;
    private final SessionCookies cookies;
    private final RateLimiter rateLimiter;

    public AdminStaffController(StaffService staff, SessionCookies cookies, RateLimiter rateLimiter) {
        this.staff = staff;
        this.cookies = cookies;
        this.rateLimiter = rateLimiter;
    }

    /** Everybody for an owner, and only themselves for others. */
    @GetMapping
    List<StaffResponse> list(@AuthenticationPrincipal AuthUser user) {
        return staff.list(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    StaffResponse create(@Valid @RequestBody StaffRequests.NewAccount body, @AuthenticationPrincipal AuthUser admin) {
        rateLimiter.check(Limit.STAFF_PASSWORD_PER_USER, admin.id().toString());
        return staff.create(body, admin.id());
    }

    /** Logs that person out everywhere. */
    @PutMapping("/{id}/role")
    StaffResponse changeRole(@PathVariable Long id, @Valid @RequestBody StaffRequests.NewRole body,
            @AuthenticationPrincipal AuthUser admin) {
        return staff.changeRole(id, body.role(), admin.id());
    }

    @PutMapping("/{id}/enabled")
    StaffResponse setEnabled(@PathVariable Long id, @Valid @RequestBody StaffRequests.Access body,
            @AuthenticationPrincipal AuthUser admin) {
        return staff.setEnabled(id, body.enabled(), admin.id());
    }

    /** Logs that person out everywhere. Whoever changes their own password stays logged in here. */
    @PutMapping("/{id}/password")
    ResponseEntity<Void> changePassword(@PathVariable Long id, @Valid @RequestBody StaffRequests.NewPassword body,
            @AuthenticationPrincipal AuthUser admin) {
        rateLimiter.check(Limit.STAFF_PASSWORD_PER_USER, admin.id().toString());
        String token = staff.changePassword(id, body, admin.id());
        var response = ResponseEntity.noContent();
        if (token != null) {
            response.header(HttpHeaders.SET_COOKIE, cookies.create(token).toString());
        }
        return response.build();
    }
}
