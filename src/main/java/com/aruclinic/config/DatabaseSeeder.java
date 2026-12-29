package com.aruclinic.config;

import com.aruclinic.dto.RegisterRequest;
import com.aruclinic.entity.Role;
import com.aruclinic.entity.RoleName;
import com.aruclinic.repository.RoleRepository;
import com.aruclinic.repository.UserRepository;
import com.aruclinic.service.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DatabaseSeeder implements CommandLineRunner {
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final UserService userService;

    @Value("${ARUCLINIC_BOOTSTRAP_ADMIN_EMAIL:}")
    private String bootstrapEmail;

    @Value("${ARUCLINIC_BOOTSTRAP_ADMIN_PASSWORD:}")
    private String bootstrapPassword;

    public DatabaseSeeder(RoleRepository roleRepository, UserRepository userRepository, UserService userService) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @Override
    public void run(String... args) {
        for (RoleName name : RoleName.values()) {
            roleRepository.findByName(name).orElseGet(() -> {
                Role role = new Role();
                role.setName(name);
                return roleRepository.save(role);
            });
        }
        // Optional first-run provisioning only. Never reset an existing account's password.
        if (!bootstrapEmail.isBlank() && !bootstrapPassword.isBlank()
                && bootstrapPassword.length() >= 16 && userRepository.findByEmail(bootstrapEmail).isEmpty()) {
            RegisterRequest request = new RegisterRequest();
            request.setEmail(bootstrapEmail);
            request.setPassword(bootstrapPassword);
            request.setFirstName("System");
            request.setLastName("Administrator");
            request.setMobileNumber("9998887770");
            request.setRole("ROLE_ADMIN");
            userService.registerUser(request);
        }
    }
}
