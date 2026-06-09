package com.streamingvideo.channel_service.controller;

import com.streamingvideo.channel_service.dto.request.CreatePlaylistRequest;
import com.streamingvideo.channel_service.dto.response.PlaylistResponse;
import com.streamingvideo.channel_service.dto.response.PlaylistVideoResponse;
import com.streamingvideo.channel_service.service.PlaylistService;
import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/playlists")
@RequiredArgsConstructor
public class PlaylistController {
        private final PlaylistService playlistService;

        @PostMapping("/channel/{channelId}")
        public ResponseEntity<ApiResponse<PlaylistResponse>> createPlaylist(
                        @PathVariable UUID channelId,
                        @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
                        @Valid @RequestBody CreatePlaylistRequest request) {
                PlaylistResponse response = playlistService.createPlaylist(userId, channelId, request);
                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(ApiResponse.success("Tạo playlist thành công", response));
        }

        @GetMapping("/{playlistId}")
        public ResponseEntity<ApiResponse<PlaylistResponse>> getPlaylist(
                        @PathVariable UUID playlistId,
                        @RequestHeader(value = AppHeaders.X_USER_ID, required = false) UUID userId) {
                return ResponseEntity.ok(ApiResponse.success("Lấy thông tin playlist thành công",
                                playlistService.getPlaylistById(playlistId, userId)));
        }

        @GetMapping("/{playlistId}/videos")
        public ResponseEntity<ApiResponse<PageResponse<PlaylistVideoResponse>>> getPlaylistVideos(
                        @PathVariable UUID playlistId,
                        @RequestHeader(value = AppHeaders.X_USER_ID, required = false) UUID userId,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "12") int size,
                        @RequestParam(defaultValue = "newest") String sort) {
                return ResponseEntity.ok(ApiResponse.success("Lấy danh sách video trong playlist thành công",
                                playlistService.getPlaylistVideos(playlistId, userId, page, size, sort)));
        }

        @GetMapping("/channel/{channelId}")
        public ResponseEntity<ApiResponse<PageResponse<PlaylistResponse>>> getPlaylistsByChannel(
                        @PathVariable UUID channelId,
                        @RequestHeader(value = AppHeaders.X_USER_ID, required = false) UUID userId,
                        @RequestParam(value = "visibility", required = false) String visibility,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "12") int size,
                        @RequestParam(defaultValue = "newest") String sort) {
                return ResponseEntity.ok(ApiResponse.success("Lấy danh sách playlist thành công",
                                playlistService.getPlaylistsByChannel(channelId, userId, visibility, page, size,
                                                sort)));
        }

        @PutMapping("/{playlistId}")
        public ResponseEntity<ApiResponse<PlaylistResponse>> updatePlaylist(
                        @PathVariable UUID playlistId,
                        @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
                        @Valid @RequestBody CreatePlaylistRequest request) {
                return ResponseEntity.ok(ApiResponse.success("Cập nhật playlist thành công",
                                playlistService.updatePlaylist(playlistId, userId, request)));
        }

        @DeleteMapping("/{playlistId}")
        public ResponseEntity<ApiResponse<Void>> deletePlaylist(
                        @PathVariable UUID playlistId,
                        @RequestHeader(AppHeaders.X_USER_ID) UUID userId) {
                playlistService.deletePlaylist(playlistId, userId);
                return ResponseEntity.ok(ApiResponse.success("Xóa playlist thành công", null));
        }

        @PostMapping("/{playlistId}/videos/{videoId}")
        public ResponseEntity<ApiResponse<Void>> addVideoToPlaylist(
                        @PathVariable UUID playlistId,
                        @PathVariable UUID videoId,
                        @RequestHeader(AppHeaders.X_USER_ID) UUID userId) {
                playlistService.addVideoToPlaylist(playlistId, videoId, userId);
                return ResponseEntity.status(HttpStatus.CREATED)
                                .body(ApiResponse.success("Thêm video vào playlist thành công", null));
        }

        @DeleteMapping("/{playlistId}/videos/{videoId}")
        public ResponseEntity<ApiResponse<Void>> removeVideoFromPlaylist(
                        @PathVariable UUID playlistId,
                        @PathVariable UUID videoId,
                        @RequestHeader(AppHeaders.X_USER_ID) UUID userId) {
                playlistService.removeVideoFromPlaylist(playlistId, videoId, userId);
                return ResponseEntity.ok(ApiResponse.success("Xóa video khỏi playlist thành công", null));
        }

        @PostMapping(value = "/{playlistId}/thumbnail", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        public ResponseEntity<ApiResponse<PlaylistResponse>> uploadThumbnail(
                        @PathVariable UUID playlistId,
                        @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
                        @RequestParam("file") MultipartFile file) {
                return ResponseEntity.ok(
                                ApiResponse.success("Upload thumbnail thành công",
                                                playlistService.uploadThumbnail(playlistId, userId, file)));
        }
}
