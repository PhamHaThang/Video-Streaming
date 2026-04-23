package com.streamingvideo.user_service.mapper;

import com.streamingvideo.user_service.dto.response.UserResponse;
import com.streamingvideo.user_service.entity.User;
import com.streamingvideo.user_service.entity.enums.UserRole;

import java.util.Set;
import java.util.stream.Collectors;

public class UserMapper {
    public static UserResponse toUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .phone(user.getPhone())
                .country(user.getCountry())
                .roles(mapRoles(user.getRoles()))
                .status(user.getStatus().name())
                .emailVerified(user.getEmailVerified())
                .createdAt(user.getCreatedAt())
                .lastLoginAt(user.getLastLoginAt())
                .build();
    }

    private static Set<String> mapRoles(Set<UserRole> roles) {
        return roles.stream()
                .map(Enum::name)
                .collect(Collectors.toSet());
    }
}
