package com.elearning.auth.service;

import com.elearning.auth.dto.UpdateProfileRequest;
import com.elearning.auth.dto.UserResponse;

import java.util.List;

public interface UserService {
    UserResponse getProfile(String email);
    UserResponse updateProfile(String email, UpdateProfileRequest request);
    UserResponse getUserById(Long id);
    List<UserResponse> getAllUsers();
}
