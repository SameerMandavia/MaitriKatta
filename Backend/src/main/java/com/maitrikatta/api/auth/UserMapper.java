package com.maitrikatta.api.auth;

import com.maitrikatta.api.user.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getPhone(), user.getEmail(), user.getRoleName());
    }
}
