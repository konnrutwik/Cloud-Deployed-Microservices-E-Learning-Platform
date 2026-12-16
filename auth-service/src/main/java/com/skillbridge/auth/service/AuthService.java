package com.skillbridge.auth.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.skillbridge.auth.dto.AuthResponse;
import com.skillbridge.auth.dto.LoginRequest;
import com.skillbridge.auth.dto.RegisterRequest;
import com.skillbridge.auth.dto.UserResponse;
import com.skillbridge.auth.entity.Role;
import com.skillbridge.auth.entity.RoleName;
import com.skillbridge.auth.entity.User;
import com.skillbridge.auth.entity.UserProfile;
import com.skillbridge.auth.exception.DuplicateResourceException;
import com.skillbridge.auth.exception.ResourceNotFoundException;
import com.skillbridge.auth.exception.UnauthorizedException;
import com.skillbridge.auth.repository.RoleRepository;
import com.skillbridge.auth.repository.UserRepository;
import com.skillbridge.auth.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
        UserRepository userRepository,
        RoleRepository roleRepository,
        PasswordEncoder passwordEncoder,
        AuthenticationManager authenticationManager,
        JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserResponse registerStudent(RegisterRequest request) {
        return createUserWithRole(request, RoleName.ROLE_STUDENT);
    }

    @Transactional
    public UserResponse createReviewer(RegisterRequest request) {
        return createUserWithRole(request, RoleName.ROLE_REVIEWER);
    }

    private UserResponse createUserWithRole(RegisterRequest request, RoleName roleName) {
        String normalizedEmail = request.email().toLowerCase().trim();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        Role role = roleRepository.findByName(roleName)
            .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setActive(true);
        user.setRoles(new HashSet<>(Set.of(role)));

        UserProfile profile = new UserProfile();
        profile.setPhone(request.phone());
        profile.setBio(request.bio());
        user.attachProfile(profile);

        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().toLowerCase().trim();
        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
            );
        } catch (AuthenticationException ex) {
            throw new UnauthorizedException("Invalid email or password");
        }

        User user = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!user.isActive()) {
            throw new UnauthorizedException("User account is inactive");
        }

        List<String> roleNames = user.getRoles().stream()
            .map(r -> r.getName().name())
            .toList();

        String token = jwtService.generateToken(user.getId(), user.getEmail(), roleNames);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toUserResponse(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email.toLowerCase().trim())
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateCurrentUserProfile(String email, String fullName, String phone, String bio) {
        User user = userRepository.findByEmail(email.toLowerCase().trim())
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (fullName != null && !fullName.trim().isEmpty()) {
            user.setFullName(fullName.trim());
        }

        UserProfile profile = user.getProfile();
        if (profile == null) {
            profile = new UserProfile();
            user.attachProfile(profile);
        }
        profile.setPhone(phone != null ? phone.trim() : null);
        profile.setBio(bio != null ? bio.trim() : null);

        return toUserResponse(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
            .map(this::toUserResponse)
            .toList();
    }

    @Transactional
    public UserResponse updateUserRole(Long userId, String roleInput) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        String enumName = roleInput.startsWith("ROLE_") ? roleInput.toUpperCase() : "ROLE_" + roleInput.toUpperCase();
        RoleName targetRole = RoleName.valueOf(enumName);
        Role role = roleRepository.findByName(targetRole)
            .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + targetRole));
        user.setRoles(new HashSet<>(Set.of(role)));
        return toUserResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse toggleUserActive(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        user.setActive(!user.isActive());
        return toUserResponse(userRepository.save(user));
    }

    private UserResponse toUserResponse(User user) {
        List<String> roleNames = user.getRoles().stream()
            .map(r -> r.getName().name())
            .toList();

        String phone = user.getProfile() != null ? user.getProfile().getPhone() : null;
        String bio = user.getProfile() != null ? user.getProfile().getBio() : null;

        return new UserResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.isActive(),
            roleNames,
            phone,
            bio,
            user.getCreatedAt()
        );
    }
}
