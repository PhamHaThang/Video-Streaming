package com.streamingvideo.user_service.service.impl;

import com.streamingvideo.common_lib.dto.event.UserDeletedEvent;
import com.streamingvideo.common_lib.dto.event.UserProfileUpdatedEvent;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.user_service.config.AppProperties;
import com.streamingvideo.user_service.dto.request.ChangePasswordRequest;
import com.streamingvideo.user_service.dto.request.UpdateProfileRequest;
import com.streamingvideo.user_service.dto.response.UserResponse;
import com.streamingvideo.user_service.entity.User;
import com.streamingvideo.user_service.entity.enums.UserStatus;
import com.streamingvideo.user_service.event.UserEventPublisher;
import com.streamingvideo.user_service.mapper.UserMapper;
import com.streamingvideo.user_service.repository.UserRepository;
import com.streamingvideo.user_service.service.MinioStorageService;
import com.streamingvideo.user_service.service.UserService;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {
    private final UserRepository userRepository;
    private final AppProperties appProperties;
    private final PasswordEncoder passwordEncoder;
    private final UserEventPublisher eventPublisher;
    private final MinioStorageService minioStorageService;

    @Override
    public UserResponse getCurrentUser(UUID userId) {
        return UserMapper.toUserResponse(findUserOrThrow(userId));
    }

    @Override
    public UserResponse getUserById(UUID userId) {
        return UserMapper.toUserResponse(findUserOrThrow(userId));
    }

    @Override
    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = findUserOrThrow(userId);
        if (request.getDisplayName() != null) user.setDisplayName(request.getDisplayName());
        if (request.getBio() != null) user.setBio(request.getBio());
        if (request.getPhone() != null) user.setPhone(request.getPhone());
        if (request.getDateOfBirth() != null) user.setDateOfBirth(request.getDateOfBirth());
        if (request.getGender() != null) user.setGender(request.getGender());
        if (request.getCountry() != null) user.setCountry(request.getCountry());

        user = userRepository.save(user);

        eventPublisher.publishUserProfileUpdated(UserProfileUpdatedEvent.builder()
                .userId(user.getId())
                .displayName(user.getDisplayName())
                .avatarUrl(user.getAvatarUrl())
                .updatedAt(user.getUpdatedAt())
                .build());
        return UserMapper.toUserResponse(user);
    }

    @Override
    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = findUserOrThrow(userId);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new AppException(ErrorCode.INVALID_PASSWORD);
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public String uploadAvatar(UUID userId, MultipartFile file) {
        User user = findUserOrThrow(userId);
        // Xóa avatar cũ trong MinIO nếu có
        deleteOldAvatarFromMinio(user.getAvatarUrl());
        String objectName = "avatars/" + userId + "/" + UUID.randomUUID() + getExtension(file);
        minioStorageService.uploadFile(appProperties.getMinio().getBucketName(), objectName, file);
        String publicBase = appProperties.getMinio().getPublicEndpoint() != null
                ? appProperties.getMinio().getPublicEndpoint()
                : appProperties.getMinio().getEndpoint();
        String avatarUrl = publicBase + "/"
                + appProperties.getMinio().getBucketName() + "/" + objectName;
        user.setAvatarUrl(avatarUrl);
        userRepository.save(user);
        return avatarUrl;
    }

    @Override
    @Transactional
    public void deleteAvatar(UUID userId) {
        User user = findUserOrThrow(userId);
        // Xóa file trong MinIO
        deleteOldAvatarFromMinio(user.getAvatarUrl());
        user.setAvatarUrl(null);
        userRepository.save(user);
    }

    /**
     * Trích xuất objectKey từ avatarUrl và xóa file trong MinIO.
     */
    private void deleteOldAvatarFromMinio(String avatarUrl) {
        if (avatarUrl == null || avatarUrl.isBlank()) return;
        try {
            String bucketName = appProperties.getMinio().getBucketName();
            // URL format: http://host:port/bucket-name/objectKey
            // Tìm vị trí bucket name trong URL và lấy phần sau đó
            int bucketIndex = avatarUrl.indexOf("/" + bucketName + "/");
            if (bucketIndex != -1) {
                String objectKey = avatarUrl.substring(bucketIndex + bucketName.length() + 2);
                minioStorageService.deleteFile(bucketName, objectKey);
            }
        } catch (Exception e) {
            log.warn("Failed to delete old avatar from MinIO: {}", avatarUrl, e);
        }
    }

    @Override
    public PageResponse<UserResponse> getAllUsers(Pageable pageable, String search) {
        if (search != null && !search.trim().isEmpty()) {
            return PageResponse.of(userRepository.searchUsers(search.trim(), pageable), UserMapper::toUserResponse);
        }
        return PageResponse.of(userRepository.findAll(pageable), UserMapper::toUserResponse);
    }

    @Override
    public void updateUserStatus(UUID userId, String status) {
        User user = findUserOrThrow(userId);
        user.setStatus(UserStatus.valueOf(status.toUpperCase()));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void deleteUser(UUID userId) {
        User user = findUserOrThrow(userId);
        user.setStatus(UserStatus.DELETED);
        userRepository.save(user);
        eventPublisher.publishUserDeleted(UserDeletedEvent.builder()
                .userId(user.getId())
                .reason("Admin deleted")
                .deletedAt(LocalDateTime.now())
                .build()
        );
    }

    private User findUserOrThrow(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private String getExtension(MultipartFile file) {
        String originalFilename = file.getOriginalFilename();
        if (originalFilename != null && originalFilename.contains(".")) {
            return originalFilename.substring(originalFilename.lastIndexOf("."));
        }
        return ".jpg";
    }
}
