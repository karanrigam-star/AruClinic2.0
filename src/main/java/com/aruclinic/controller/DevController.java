package com.aruclinic.controller;

import com.aruclinic.dto.RegisterRequest;
import com.aruclinic.entity.Role;
import com.aruclinic.entity.RoleName;
import com.aruclinic.entity.User;
import com.aruclinic.repository.RoleRepository;
import com.aruclinic.repository.UserRepository;
import com.aruclinic.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/dev")
public class DevController {

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    @PostMapping("/seed")
    public ResponseEntity<?> seedDatabase() {
        for (RoleName roleName : RoleName.values()) {
            if (roleRepository.findByName(roleName).isEmpty()) {
                Role role = new Role();
                role.setName(roleName);
                roleRepository.save(role);
            }
        }

        String adminEmail = "theinvisiblemask800@gmail.com";
        String adminPassword = "David@1234";

        Optional<User> existingAdmin = userRepository.findByEmail(adminEmail);
        if (existingAdmin.isEmpty()) {
            RegisterRequest req = new RegisterRequest();
            req.setEmail(adminEmail);
            req.setPassword(adminPassword);
            req.setFirstName("System");
            req.setLastName("Administrator");
            req.setMobileNumber("9998887770");
            req.setRole("ROLE_ADMIN");
            userService.registerUser(req);
        } else {
            userService.resetPassword(adminEmail, adminPassword);
        }

        return ResponseEntity.ok(Map.of(
                "message", "Database successfully initialized!",
                "adminEmail", adminEmail,
                "adminPassword", adminPassword
        ));
    }

    @Autowired
    private com.aruclinic.service.OtpService otpService;

    @GetMapping("/admin-info")
    public ResponseEntity<?> getAdminInfo() {
        String adminEmail = "theinvisiblemask800@gmail.com";
        Optional<User> adminOpt = userRepository.findByEmail(adminEmail);

        return ResponseEntity.ok(Map.of(
                "adminEmail", adminEmail,
                "exists", adminOpt.isPresent(),
                "adminPassword", "David@1234",
                "canResetPassword", true
        ));
    }

    @GetMapping("/otp/latest")
    public ResponseEntity<?> getLatestOtp(@RequestParam String email) {
        String code = otpService.getLatestOtpForDev(email);
        return ResponseEntity.ok(Map.of("email", email, "otpCode", code));
    }
}
