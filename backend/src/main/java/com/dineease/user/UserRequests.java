package com.dineease.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class UserRequests {

    public static final String PHONE = "^0\\d{9}$";
    public static final String PHONE_MESSAGE = "Phone numbers have 10 digits and start with 0";
    public static final String PASSWORD = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    public static final String PASSWORD_MESSAGE = "Use 8 to 72 characters with both letters and numbers";

    private UserRequests() {
    }

    public record Register(
            @NotBlank(message = "Enter your full name") @Size(min = 2, max = 100, message = "Use 2 to 100 characters") String fullName,
            @NotBlank(message = "Enter your email") @Email(message = "Use an email like name@gmail.com") @Size(max = 150) String email,
            @NotBlank(message = "Enter a phone number") @Pattern(regexp = PHONE, message = PHONE_MESSAGE) String phone,
            @Size(max = 255, message = "Keep the address under 255 characters") String address,
            @NotBlank(message = "Enter a password") @Pattern(regexp = PASSWORD, message = PASSWORD_MESSAGE) String password) {
    }

    public record Login(@NotBlank(message = "Enter your email") String email, @NotBlank(message = "Enter your password") String password) {
    }

    public record UpdateProfile(
            @NotBlank(message = "Enter your full name") @Size(min = 2, max = 100, message = "Use 2 to 100 characters") String fullName,
            @NotBlank(message = "Enter a phone number") @Pattern(regexp = PHONE, message = PHONE_MESSAGE) String phone,
            @Size(max = 255, message = "Keep the address under 255 characters") String address) {
    }

    public record ChangePassword(@NotBlank(message = "Enter your current password") String currentPassword,
            @NotBlank(message = "Enter a new password") @Pattern(regexp = PASSWORD, message = PASSWORD_MESSAGE) String newPassword) {
    }

    public record CreateUser(
            @NotBlank(message = "Enter a full name") @Size(min = 2, max = 100, message = "Use 2 to 100 characters") String fullName,
            @NotBlank(message = "Enter an email") @Email(message = "Use an email like name@gmail.com") @Size(max = 150) String email,
            @Pattern(regexp = "^$|" + PHONE, message = PHONE_MESSAGE) String phone,
            @NotNull(message = "Choose a role") RoleName role,
            @NotBlank(message = "Enter a password") @Pattern(regexp = PASSWORD, message = PASSWORD_MESSAGE) String password) {
    }

    public record UpdateUser(
            @Size(min = 2, max = 100, message = "Use 2 to 100 characters") String fullName,
            @Pattern(regexp = "^$|" + PHONE, message = PHONE_MESSAGE) String phone,
            RoleName role) {
    }

    public record ChangeStatus(Boolean active, Boolean unlock) {
    }
}
