package com.aruclinic.config;

import com.aruclinic.dto.RegisterRequest;
import com.aruclinic.entity.Role;
import com.aruclinic.entity.RoleName;
import com.aruclinic.entity.User;
import com.aruclinic.repository.RoleRepository;
import com.aruclinic.repository.UserRepository;
import com.aruclinic.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);
    private static final String ADMIN_EMAIL = "theinvisiblemask800@gmail.com";
    private static final String ADMIN_PASSWORD = "David@1234";

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    public static String getAdminPassword() {
        return ADMIN_PASSWORD;
    }

    @Override
    public void run(String... args) throws Exception {
        // 1. Ensure all system Roles exist in database
        for (RoleName roleName : RoleName.values()) {
            if (roleRepository.findByName(roleName).isEmpty()) {
                Role role = new Role();
                role.setName(roleName);
                roleRepository.save(role);
            }
        }

        // 2. Ensure Admin user (theinvisiblemask800@gmail.com) exists with password David@1234
        Optional<User> existingAdmin = userRepository.findByEmail(ADMIN_EMAIL);
        if (existingAdmin.isEmpty()) {
            RegisterRequest req = new RegisterRequest();
            req.setEmail(ADMIN_EMAIL);
            req.setPassword(ADMIN_PASSWORD);
            req.setFirstName("System");
            req.setLastName("Administrator");
            req.setMobileNumber("9998887770");
            req.setRole("ROLE_ADMIN");

            userService.registerUser(req);

            log.info("==========================================================");
            log.info("[ARUCLINIC LIVE DATABASE INIT] ADMIN ACCOUNT INITIALIZED");
            log.info("Admin Email: {}", ADMIN_EMAIL);
            log.info("Admin Password: {}", ADMIN_PASSWORD);
            log.info("==========================================================");
        } else {
            // Update password to David@1234 to guarantee exact password
            userService.resetPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
            log.info("Admin account {} password synced to David@1234", ADMIN_EMAIL);
        }
    }
}
