package com.maitrikatta.api.push;

import com.maitrikatta.api.security.AuthUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/push")
@Tag(name = "Alerts")
public class AdminPushController {

    record Setup(String publicKey) {
    }

    record Subscription(@NotBlank @Size(max = 700) String endpoint) {
    }

    private final PushService push;

    AdminPushController(PushService push) {
        this.push = push;
    }

    @GetMapping
    Setup setup() {
        return new Setup(push.publicKey());
    }

    /** What an alert is about. The device asks for this when an alert wakes it up. */
    @GetMapping("/news")
    PushService.News news(@AuthenticationPrincipal AuthUser user) {
        return push.news(user.role());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void subscribe(@Valid @RequestBody Subscription body, @AuthenticationPrincipal AuthUser user) {
        push.subscribe(user.id(), body.endpoint());
    }
}
