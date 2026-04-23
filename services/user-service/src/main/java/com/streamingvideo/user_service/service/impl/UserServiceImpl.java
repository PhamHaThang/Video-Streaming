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
    private final MinioClient minioClient;
    private final AppProperties appProperties;
    private final PasswordEncoder passwordEncoder;
    private final UserEventPublisher eventPublisher;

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
        String objectName = "avatars/" + userId + "/" + UUID.randomUUID() + getExtension(file);
        try {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(appProperties.getMinio().getBucketName())
                    .object(objectName)
                    .stream(file.getInputStream(), file.getSize(), -1)
                    .contentType(file.getContentType())
                    .build());
            String avatarUrl = appProperties.getMinio().getEndpoint() + "/"
                    + appProperties.getMinio().getBucketName() + "/" + objectName;

            user.setAvatarUrl(avatarUrl);
            userRepository.save(user);
            return avatarUrl;
        } catch (Exception e) {
            throw new RuntimeException("Upload avatar thất bại: " + e.getMessage(), e);
        }
    }

    @Override
    @Transactional
    public void deleteAvatar(UUID userId) {
        User user = findUserOrThrow(userId);
        user.setAvatarUrl(null);
        userRepository.save(user);
    }

    @Override
    public PageResponse<UserResponse> getAllUsers(Pageable pageable) {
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
