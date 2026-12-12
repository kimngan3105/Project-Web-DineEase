package com.dineease.user;

import java.time.Instant;

public record UserView(Long id, String fullName, String email, String phone, String address, RoleName role, boolean active,
        boolean locked, Instant lastLoginAt, Instant createdAt) {

    public static UserView of(User u) {
        return new UserView(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAddress(), u.getRole(), u.isActive(),
                u.isLocked(), u.getLastLoginAt(), u.getCreatedAt());
    }
}
