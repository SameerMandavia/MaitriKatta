package com.maitrikatta.api.delivery;

import com.maitrikatta.api.common.TextSanitizer;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public record DeliveryAddress(
        @NotBlank(message = "Enter your flat, house or building.")
        @Size(max = 200, message = "Use at most 200 characters.") String line1,
        @NotBlank(message = "Enter your street and area.")
        @Size(max = 160, message = "Use at most 160 characters.") String line2,
        @Size(max = 100, message = "Use at most 100 characters.") String landmark,
        @NotBlank(message = "Enter your city.") @Size(max = 80, message = "Use at most 80 characters.") String city,
        @NotNull(message = "Enter your pincode.")
        @Pattern(regexp = "[1-9]\\d{5}", message = "Enter a 6-digit pincode.") String pincode) {

    public DeliveryAddress {
        line1 = clean(line1);
        line2 = clean(line2);
        landmark = clean(landmark);
        city = clean(city);
        pincode = clean(pincode);
    }

    public boolean hasLandmark() {
        return landmark != null && !landmark.isEmpty();
    }

    /** The form saved on the order. */
    public String singleLine() {
        return Stream.of(line1, line2, hasLandmark() ? "Near " + landmark : "", city + " " + pincode)
                .filter(part -> !part.isEmpty())
                .collect(Collectors.joining(", "));
    }

    /** Keeps the address out of logs. */
    @Override
    public String toString() {
        return "DeliveryAddress[redacted]";
    }

    private static String clean(String value) {
        return value == null ? null : TextSanitizer.singleLine(value);
    }
}
