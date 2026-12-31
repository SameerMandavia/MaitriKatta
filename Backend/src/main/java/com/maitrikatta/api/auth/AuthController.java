package com.maitrikatta.api.auth;

import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import com.maitrikatta.api.security.SessionCookies;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService authService;
    private final SessionCookies cookies;
    private final RateLimiter rateLimiter;

    public AuthController(AuthService authService, SessionCookies cookies, RateLimiter rateLimiter) {
        this.authService = authService;
        this.cookies = cookies;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/register")
    ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest body, HttpServletRequest request) {
        rateLimiter.check(Limit.SIGNUP_PER_IP, request.getRemoteAddr());
        return withSession(HttpStatus.CREATED, authService.register(body));
    }

    @PostMapping("/login")
    ResponseEntity<UserResponse> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request) {
        rateLimiter.check(Limit.LOGIN_PER_IP, request.getRemoteAddr());
        rateLimiter.check(Limit.LOGIN_PER_ACCOUNT, AuthService.canonicalLogin(body.login()));
        return withSession(HttpStatus.OK, authService.login(body));
    }

    @PostMapping("/codes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sendCode(@Valid @RequestBody CodeRequest body, HttpServletRequest request) {
        rateLimiter.check(Limit.CODE_PER_IP, request.getRemoteAddr());
        authService.sendCode(body);
    }

    @PostMapping("/password-reset")
    ResponseEntity<UserResponse> resetPassword(@Valid @RequestBody PasswordResetRequest body,
                                               HttpServletRequest request) {
        rateLimiter.check(Limit.RESET_PER_IP, request.getRemoteAddr());
        return withSession(HttpStatus.OK, authService.resetPassword(body));
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookies.clear().toString()).build();
    }

    @GetMapping("/me")
    UserResponse me(@AuthenticationPrincipal AuthUser user) {
        return authService.currentUser(user.id());
    }

    private ResponseEntity<UserResponse> withSession(HttpStatus status, AuthService.Session session) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookies.create(session.token()).toString())
                .body(session.user());
    }
}
