package com.maitrikatta.api.security;

import com.maitrikatta.api.user.RoleName;

/** The logged-in user, available in controllers through {@code @AuthenticationPrincipal}. */
public record AuthUser(Long id, String name, RoleName role) {
}
