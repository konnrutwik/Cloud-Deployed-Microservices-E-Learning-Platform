package com.elearning.auth;

import com.elearning.auth.dto.AuthResponse;
import com.elearning.auth.dto.LoginRequest;
import com.elearning.auth.dto.RegisterRequest;
import com.elearning.auth.entity.Role;
import com.elearning.auth.entity.User;
import com.elearning.auth.exception.DuplicateResourceException;
import com.elearning.auth.exception.InvalidCredentialsException;
import com.elearning.auth.repository.RefreshTokenRepository;
import com.elearning.auth.repository.UserRepository;
import com.elearning.auth.service.impl.AuthServiceImpl;
import com.elearning.auth.util.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private JwtUtil jwtUtil;

    @InjectMocks
    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "TestOnlySecretKeyForJwtHS256SigningUsedDuringUnitTests1234567890");
        ReflectionTestUtils.setField(jwtUtil, "accessTokenExpirationMs", 3600000L);

        authService = new AuthServiceImpl(userRepository, refreshTokenRepository, passwordEncoder, jwtUtil);
        ReflectionTestUtils.setField(authService, "refreshTokenExpirationMs", 604800000L);
    }

    @Test
    void register_shouldCreateUserAndReturnTokens_whenEmailIsNew() {
        RegisterRequest request = new RegisterRequest("Sam", "Student", "sam@test.com", "Password1", Role.STUDENT);
        when(userRepository.existsByEmail(request.getEmail())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        AuthResponse response = authService.register(request);

        assertNotNull(response.getAccessToken());
        assertNotNull(response.getRefreshToken());
        assertEquals("sam@test.com", response.getUser().getEmail());
        assertEquals(Role.STUDENT, response.getUser().getRole());
        verify(refreshTokenRepository, times(1)).save(any());
    }

    @Test
    void register_shouldThrow_whenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest("Sam", "Student", "sam@test.com", "Password1", Role.STUDENT);
        when(userRepository.existsByEmail(request.getEmail())).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> authService.register(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    void login_shouldSucceed_withCorrectCredentials() {
        User user = User.builder()
                .id(1L)
                .firstName("Sam")
                .lastName("Student")
                .email("sam@test.com")
                .password(passwordEncoder.encode("Password1"))
                .role(Role.STUDENT)
                .enabled(true)
                .build();

        when(userRepository.findByEmail("sam@test.com")).thenReturn(Optional.of(user));

        AuthResponse response = authService.login(new LoginRequest("sam@test.com", "Password1"));

        assertNotNull(response.getAccessToken());
        assertEquals("sam@test.com", response.getUser().getEmail());
    }

    @Test
    void login_shouldThrow_withWrongPassword() {
        User user = User.builder()
                .id(1L)
                .email("sam@test.com")
                .password(passwordEncoder.encode("Password1"))
                .role(Role.STUDENT)
                .enabled(true)
                .build();

        when(userRepository.findByEmail("sam@test.com")).thenReturn(Optional.of(user));

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("sam@test.com", "WrongPassword")));
    }
}
