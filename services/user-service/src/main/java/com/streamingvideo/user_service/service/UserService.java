package com.streamingvideo.user_service.service;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.user_service.dto.request.ChangePasswordRequest;
import com.streamingvideo.user_service.dto.request.UpdateProfileRequest;
import com.streamingvideo.user_service.dto.response.UserResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

public interface UserService {
    UserResponse getCurrentUser(UUID userId);

    UserResponse getUserById(UUID userId);

    UserResponse updateProfile(UUID userId, UpdateProfileRequest request);

    void changePassword(UUID userId, ChangePasswordRequest request);

    String uploadAvatar(UUID userId, MultipartFile file);

    void deleteAvatar(UUID userId);

    PageResponse<UserResponse> getAllUsers(Pageable pageable, String search);

    void updateUserStatus(UUID userId, String status);

    void deleteUser(UUID userId);

}
