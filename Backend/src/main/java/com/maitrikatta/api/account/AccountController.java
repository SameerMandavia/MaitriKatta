package com.maitrikatta.api.account;

import com.maitrikatta.api.auth.UserResponse;
import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import com.maitrikatta.api.security.SessionCookies;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Every address endpoint answers with the whole list, because one change can move the preferred address. */
@RestController
@RequestMapping("/api/account")
@Tag(name = "Customer account")
public class AccountController {

    private final AccountService accounts;
    private final SessionCookies cookies;
    private final RateLimiter rateLimiter;

    public AccountController(AccountService accounts, SessionCookies cookies, RateLimiter rateLimiter) {
        this.accounts = accounts;
        this.cookies = cookies;
        this.rateLimiter = rateLimiter;
    }

    @PatchMapping
    UserResponse rename(@Valid @RequestBody AccountRequests.Details body, @AuthenticationPrincipal AuthUser user) {
        return accounts.rename(user.id(), body.name());
    }

    @GetMapping("/addresses")
    List<AddressResponse> addresses(@AuthenticationPrincipal AuthUser user) {
        return accounts.addresses(user.id());
    }

    @PostMapping("/addresses")
    List<AddressResponse> add(@Valid @RequestBody AddressRequest body, @AuthenticationPrincipal AuthUser user) {
        return accounts.addAddress(user.id(), body);
    }

    @PutMapping("/addresses/{id}")
    List<AddressResponse> change(@PathVariable Long id, @Valid @RequestBody AddressRequest body,
            @AuthenticationPrincipal AuthUser user) {
        return accounts.changeAddress(user.id(), id, body);
    }

    @DeleteMapping("/addresses/{id}")
    List<AddressResponse> delete(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return accounts.deleteAddress(user.id(), id);
    }

    /** Deletes the account for good. A POST, because a DELETE request may lose its body on the way. */
    @PostMapping("/delete")
    ResponseEntity<Void> deleteAccount(@Valid @RequestBody AccountRequests.Deletion body,
            @AuthenticationPrincipal AuthUser user) {
        rateLimiter.check(Limit.DELETE_PER_USER, user.id().toString());
        accounts.delete(user.id(), body.password());
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookies.clear().toString()).build();
    }
}
