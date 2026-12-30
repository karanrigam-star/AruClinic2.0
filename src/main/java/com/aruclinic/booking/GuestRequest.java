package com.aruclinic.booking;

import jakarta.validation.constraints.*;

public record GuestRequest(
        @NotBlank @Size(max=100) @Pattern(regexp="[\\p{L}\\p{M} .’'-]+") String firstName,
        @NotBlank @Size(max=100) @Pattern(regexp="[\\p{L}\\p{M} .’'-]+") String lastName,
        @NotNull @Min(0) @Max(125) Integer age,
        @NotNull @Pattern(regexp="[6-9][0-9]{9}") String phone,
        @NotBlank @Size(max=255) String address,
        @NotNull @Pattern(regexp="[1-9][0-9]{5}") String pincode,
        @Size(max=100) String city, @Size(max=100) String district, @Size(max=100) String state,
        @NotNull @Pattern(regexp="M|F") String gender,
        @NotNull java.time.LocalDate date,
        @NotNull java.time.LocalTime time,
        @NotNull @Pattern(regexp="NOW|CLINIC") String paymentPreference) {
    public int fee() { return "NOW".equals(paymentPreference) ? 200 : 300; }
}
