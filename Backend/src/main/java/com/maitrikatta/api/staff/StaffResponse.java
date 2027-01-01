package com.maitrikatta.api.staff;

import com.maitrikatta.api.user.RoleName;
import java.time.Instant;

public record StaffResponse(Long id, String name, String email, RoleName role, boolean enabled, boolean twoStep,
                            Instant createdAt) {
}
