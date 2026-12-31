package com.maitrikatta.api.auth;

import com.maitrikatta.api.user.RoleName;

public record UserResponse(Long id, String name, String phone, String email, RoleName role) {
}
