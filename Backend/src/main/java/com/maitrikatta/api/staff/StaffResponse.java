package com.maitrikatta.api.staff;

import java.time.Instant;

public record StaffResponse(Long id, String name, String email, boolean enabled, boolean twoStep, Instant createdAt) {
}
