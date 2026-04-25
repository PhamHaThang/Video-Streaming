package com.streamingvideo.channel_service.controller;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.dto.request.UpdateChannelRequest;
import com.streamingvideo.channel_service.dto.response.ChannelResponse;
import com.streamingvideo.channel_service.service.ChannelService;
import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/channels")
@RequiredArgsConstructor
public class ChannelController {
    private final ChannelService channelService;

    @PostMapping
    public ResponseEntity<ApiResponse<ChannelResponse>> createChannel(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @Valid @RequestBody CreateChannelRequest request) {
        ChannelResponse response = channelService.createChannel(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo kênh thành công", response));
    }

    @GetMapping("/{channelId}")
    public ResponseEntity<ApiResponse<ChannelResponse>> getChannel(
            @PathVariable UUID channelId) {
        return ResponseEntity
                .ok(ApiResponse.success("Lấy thông tin kênh thành công", channelService.getChannelById(channelId)));
    }

    @GetMapping("/handle/{handle}")
    public ResponseEntity<ApiResponse<ChannelResponse>> getChannelByHandle(
            @PathVariable String handle) {
        return ResponseEntity
                .ok(ApiResponse.success("Lấy thông tin kênh thành công", channelService.getChannelByHandle(handle)));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<ChannelResponse>> getChannelByUserId(
            @PathVariable UUID userId) {
        return ResponseEntity
                .ok(ApiResponse.success("Lấy thông tin kênh thành công", channelService.getChannelByUserId(userId)));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<ChannelResponse>> getMyChannel(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId) {
        return ResponseEntity
                .ok(ApiResponse.success("Lấy thông tin kênh thành công", channelService.getChannelByUserId(userId)));
    }

    @PutMapping("/{channelId}")
    public ResponseEntity<ApiResponse<ChannelResponse>> updateChannel(
            @PathVariable UUID channelId,
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @Valid @RequestBody UpdateChannelRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success("Cập nhật thông tin kênh thành công",
                        channelService.updateChannel(channelId, userId, request)));
    }

    @DeleteMapping("/{channelId}")
    public ResponseEntity<ApiResponse<Void>> deleteChannel(
            @PathVariable UUID channelId,
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId) {
        channelService.deleteChannel(channelId, userId);
        return ResponseEntity.ok(ApiResponse.success("Xóa kênh thành công", null));
    }

    @PostMapping(value = "/{channelId}/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ChannelResponse>> uploadAvatar(
            @PathVariable UUID channelId,
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(
                ApiResponse.success("Upload avatar thành công", channelService.uploadAvatar(channelId, userId, file)));
    }

    @PostMapping(value = "/{channelId}/banner", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ChannelResponse>> uploadBanner(
            @PathVariable UUID channelId,
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(
                ApiResponse.success("Upload banner thành công", channelService.uploadBanner(channelId, userId, file)));
    }
}
