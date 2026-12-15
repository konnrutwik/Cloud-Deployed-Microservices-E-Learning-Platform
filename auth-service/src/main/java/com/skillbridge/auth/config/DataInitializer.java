package com.skillbridge.auth.config;

import com.skillbridge.auth.entity.Role;
import com.skillbridge.auth.entity.RoleName;
import com.skillbridge.auth.entity.User;
import com.skillbridge.auth.entity.UserProfile;
import com.skillbridge.auth.repository.RoleRepository;
import com.skillbridge.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String defaultAdminEmail;
    private final String defaultAdminPassword;

    public DataInitializer(
        RoleRepository roleRepository,
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.admin-email:admin@skillbridge.local}") String defaultAdminEmail,
        @Value("${app.seed.admin-password:Admin@12345}") String defaultAdminPassword
    ) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.defaultAdminEmail = defaultAdminEmail;
        this.defaultAdminPassword = defaultAdminPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Role adminRole = ensureRole(RoleName.ROLE_ADMIN);
        ensureRole(RoleName.ROLE_STUDENT);
        ensureRole(RoleName.ROLE_REVIEWER);

        String normalizedEmail = defaultAdminEmail.toLowerCase().trim();
        if (!userRepository.existsByEmail(normalizedEmail)) {
            User admin = new User();
            admin.setFullName("Academy Administrator");
            admin.setEmail(normalizedEmail);
            admin.setPasswordHash(passwordEncoder.encode(defaultAdminPassword));
            admin.setActive(true);
            admin.setRoles(Set.of(adminRole));

            UserProfile profile = new UserProfile();
            profile.setBio("Default SkillBridge Admin account");
            admin.attachProfile(profile);

            userRepository.save(admin);
        }
    }

    private Role ensureRole(RoleName name) {
        return roleRepository.findByName(name)
            .orElseGet(() -> roleRepository.save(new Role(name)));
    }
}
