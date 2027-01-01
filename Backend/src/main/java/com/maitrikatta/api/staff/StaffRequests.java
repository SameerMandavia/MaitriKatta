package com.maitrikatta.api.staff;

import com.maitrikatta.api.user.RoleName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** {@code yourPassword} is that of whoever asks. The ones with passwords must not end up in a log. */
final class StaffRequests {

    private static final String LENGTH = "Use 12 to 72 characters.";

    private StaffRequests() {
    }

    record NewAccount(
            @NotBlank(message = "Enter a name.")
            @Size(max = 100, message = "Use at most 100 characters.") String name,
            @NotBlank(message = "Enter an email address.") @Email(message = "Check this email address.")
            @Size(max = 190, message = "Use at most 190 characters.") String email,
            @NotNull(message = "Choose what this person does.") RoleName role,
            @NotNull(message = LENGTH) @Size(min = 12, max = 72, message = LENGTH) String password,
            @NotBlank(message = "Enter your own password.") @Size(max = 200) String yourPassword) {

        @Override
        public String toString() {
            return "NewAccount[redacted]";
        }
    }

    record NewPassword(
            @NotNull(message = LENGTH) @Size(min = 12, max = 72, message = LENGTH) String password,
            @NotBlank(message = "Enter your own password.") @Size(max = 200) String yourPassword) {

        @Override
        public String toString() {
            return "NewPassword[redacted]";
        }
    }

    record NewRole(@NotNull(message = "Choose what this person does.") RoleName role) {
    }

    record Access(@NotNull(message = "Say whether this person may log in.") Boolean enabled) {
    }
}
