package com.aruclinic.controller;

import com.aruclinic.dto.*;
import com.aruclinic.entity.OtpVerification;
import com.aruclinic.entity.User;
import com.aruclinic.security.CustomUserDetailsService;
import com.aruclinic.security.JwtTokenProvider;
import com.aruclinic.service.*;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private com.aruclinic.repository.OtpVerificationRepository otpRepository;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserService userService;

    @Autowired
    private OtpService otpService;

    @Autowired
    private PatientService patientService;

    @Autowired
    private DoctorService doctorService;

    @Autowired
    private ReceptionistService receptionistService;

    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    @Autowired
    private JwtTokenProvider tokenProvider;

    // Direct Login Endpoint
    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        return ResponseEntity.status(403).body(Map.of(
                "message", "Password-only login is disabled. Please use OTP verification."
        ));
    }

    // Step 1 of 2FA Login: Verify Password Credentials & Dispatch Real-Time Brevo Email OTP
    @PostMapping("/login/step1")
    public ResponseEntity<?> loginStep1(@Valid @RequestBody LoginRequest loginRequest) {
        // 1. Verify password credentials
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword())
        );

        User user = userService.findByEmail(loginRequest.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 2. Generate and send real-time Brevo OTP to user's registered Gmail
        otpService.generateAndSendOtp(user.getEmail(), user.getMobileNumber());

        return ResponseEntity.ok(Map.of(
                "requiresOtp", true,
                "email", user.getEmail(),
                "message", "2-Factor Security OTP code dispatched to " + user.getEmail()
        ));
    }

    // Step 2 of 2FA Login: Verify 6-digit OTP Code & Generate JWT Session Token
    @PostMapping("/login/step2")
    public ResponseEntity<?> loginStep2(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otpCode = request.get("otpCode");

        if (email == null || otpCode == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and OTP code are required"));
        }

        // 1. Verify OTP code
        boolean isValid = otpService.verifyOtp(email, otpCode);
        if (!isValid) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid or expired 6-digit OTP code"));
        }

        // 2. Load user & UserDetails to prevent ClassCastException
        User user = userService.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        UserDetails userDetails = customUserDetailsService.loadUserByUsername(user.getEmail());

        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities()
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        Set<String> roles = user.getRoles().stream()
                .map(r -> r.getName().name())
                .collect(Collectors.toSet());

        AuthResponse response = new AuthResponse(
                jwt,
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                roles
        );

        patientService.findByUserId(user.getId()).ifPresent(p -> response.setPatientId(p.getId()));
        doctorService.findByUserId(user.getId()).ifPresent(d -> response.setDoctorId(d.getId()));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest registerRequest) {
        // Public self-registration must never assign staff or administrator roles.
        registerRequest.setRole("ROLE_PATIENT");
        boolean verified = otpRepository.findTopByEmailAndVerifiedTrueOrderByCreatedAtDesc(registerRequest.getEmail())
                .filter(otp -> otp.getExpiresAt().isAfter(java.time.LocalDateTime.now()))
                .filter(otp -> registerRequest.getMobileNumber().equals(otp.getMobileNumber()))
                .isPresent();
        if (!verified) {
            return ResponseEntity.status(403).body(Map.of("message", "Email verification is required before registration."));
        }
        User registeredUser = userService.registerUser(registerRequest);

        UserDetails userDetails = customUserDetailsService.loadUserByUsername(registeredUser.getEmail());

        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities()
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        Set<String> roles = registeredUser.getRoles().stream()
                .map(r -> r.getName().name())
                .collect(Collectors.toSet());

        AuthResponse response = new AuthResponse(
                jwt,
                registeredUser.getId(),
                registeredUser.getEmail(),
                registeredUser.getFirstName(),
                registeredUser.getLastName(),
                roles
        );

        patientService.findByUserId(registeredUser.getId()).ifPresent(p -> response.setPatientId(p.getId()));
        doctorService.findByUserId(registeredUser.getId()).ifPresent(d -> response.setDoctorId(d.getId()));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/otp/send")
    public ResponseEntity<?> sendOtp(@Valid @RequestBody OtpRequest request) {
        otpService.generateAndSendOtp(request.getEmail(), request.getMobileNumber());
        return ResponseEntity.ok(Map.of(
                "message", "OTP sent successfully to email",
                "email", request.getEmail()
        ));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<?> verifyOtp(@Valid @RequestBody OtpVerifyRequest request) {
        boolean valid = otpService.verifyOtp(request.getEmail(), request.getOtpCode());
        if (valid) {
            return ResponseEntity.ok(Map.of("message", "OTP verified successfully", "status", true));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "Invalid or expired OTP code", "status", false));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email != null && !email.isBlank()) {
            userService.findByEmail(email)
                .ifPresent(user -> otpService.generateAndSendOtp(email, user.getMobileNumber()));
        }
        return ResponseEntity.ok(Map.of(
                "message", "If the account exists, a password reset code has been sent."
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otpCode = request.get("otpCode");
        String newPassword = request.get("newPassword");

        if (email == null || otpCode == null || newPassword == null || newPassword.length() < 12) {
            return ResponseEntity.badRequest().body(Map.of("message", "Valid email, OTP, and a password of at least 12 characters are required."));
        }
        if (otpService.verifyOtp(email, otpCode)) {
            userService.resetPassword(email, newPassword);
            return ResponseEntity.ok(Map.of("message", "Password reset successfully. You can now login."));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "Invalid OTP for password reset"));
    }
}
