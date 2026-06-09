package com.streamingvideo.transcoding_service.service.impl;

import com.streamingvideo.common_lib.dto.event.TranscodeCompletedEvent;
import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.transcoding_service.config.TranscodingProperties;
import com.streamingvideo.transcoding_service.dto.TranscodingProfile;
import com.streamingvideo.transcoding_service.dto.VideoProbeResult;
import com.streamingvideo.transcoding_service.event.TranscodeEventPublisher;
import com.streamingvideo.transcoding_service.service.FFmpegService;
import com.streamingvideo.transcoding_service.service.FFprobeService;
import com.streamingvideo.transcoding_service.service.MinioStorageService;
import com.streamingvideo.transcoding_service.service.TranscodingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/**
 * Main transcoding service — orchestrator cho toàn bộ transcoding pipeline.
 * Pipeline: Download → Probe → Transcode → Generate Master → Upload → Publish
 * Event
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TranscodingServiceImpl implements TranscodingService {

    private final MinioStorageService minioStorage;
    private final FFmpegService ffmpegService;
    private final FFprobeService ffprobeService;
    private final TranscodeEventPublisher eventPublisher;
    private final TranscodingProperties properties;

    @Override
    public void transcodeVideo(VideoUploadedEvent event) {
        UUID videoId = event.getVideoId();
        Path workDir = Path.of(properties.getTempDir(), videoId.toString());

        try {
            // 1. Tạo working directory
            Files.createDirectories(workDir);
            log.info("[{}] Step 1: Created work directory: {}", videoId, workDir);

            // 2. Download video gốc từ MinIO
            Path rawFile = workDir.resolve("raw_video" + getExtension(event.getRawFileKey()));
            minioStorage.downloadFile(
                    properties.getMinio().getRawBucket(),
                    event.getRawFileKey(),
                    rawFile);
            log.info("[{}] Step 2: Downloaded raw video ({} bytes)", videoId, Files.size(rawFile));

            // 3. Probe video metadata
            VideoProbeResult probe = ffprobeService.probe(rawFile);
            log.info("[{}] Step 3: Probed - duration={}s, resolution={}x{}, codec={}",
                    videoId, probe.getDuration(), probe.getWidth(), probe.getHeight(), probe.getCodec());

            // 4. Determine output profiles
            List<TranscodingProfile> profiles = determineProfiles(probe.getHeight());
            log.info("[{}] Step 4: Profiles to transcode: {}",
                    videoId, profiles.stream().map(TranscodingProfile::getName).toList());

            if (profiles.isEmpty()) {
                log.warn("[{}] No suitable profiles for resolution {}x{}",
                        videoId, probe.getWidth(), probe.getHeight());
                throw new AppException(ErrorCode.VIDEO_RESOLUTION_NOT_SUPPORTED);
            }

            // 5. Transcode từng profile
            for (TranscodingProfile profile : profiles) {
                Path profileDir = workDir.resolve(profile.getName());
                Files.createDirectories(profileDir);
                ffmpegService.transcodeToHls(rawFile, profileDir, profile);
                log.info("[{}] Step 5: Transcoded {} profile", videoId, profile.getName());
            }

            // 6.1 Generate master.m3u8
            generateMasterPlaylist(profiles, workDir);
            log.info("[{}] Step 6.1: Generated master.m3u8", videoId);

            // 6.2 Extract thumbnail (skip if a custom one was already uploaded)
            String thumbnailKey = "thumbnails/" + videoId + "/thumbnail.jpg";
            if (minioStorage.fileExists(properties.getMinio().getThumbnailBucket(), thumbnailKey)) {
                log.info("[{}] Step 6.2: Custom thumbnail detected in MinIO — skipping FFmpeg extraction", videoId);
            } else {
                int thumbnailTime = Math.max(1, (int) (probe.getDuration() * 0.25));
                Path thumbnailFile = workDir.resolve("thumbnail.jpg");
                ffmpegService.extractThumbnail(rawFile, thumbnailFile, thumbnailTime);
                log.info("[{}] Step 6.2: Extracted thumbnail at {}s", videoId, thumbnailTime);

                // 6.3 Upload thumbnail lên MinIO
                minioStorage.uploadFile(
                        properties.getMinio().getThumbnailBucket(),
                        thumbnailKey,
                        thumbnailFile);
                log.info("[{}] Step 6.3: Uploaded thumbnail to MinIO", videoId);
            }

            // 7. Upload HLS files lên MinIO
            String hlsKey = "hls/" + videoId;
            minioStorage.uploadDirectory(
                    properties.getMinio().getHlsBucket(),
                    hlsKey,
                    workDir);
            log.info("[{}] Step 7: Uploaded HLS files to MinIO", videoId);

            // 8. Publish success event
            TranscodeCompletedEvent completedEvent = TranscodeCompletedEvent.builder()
                    .videoId(videoId)
                    .hlsKey(hlsKey)
                    .thumbnailKey(thumbnailKey)
                    .duration(probe.getDuration())
                    .resolution(getMaxResolution(profiles))
                    .profiles(profiles.stream().map(TranscodingProfile::getName).toList())
                    .build();

            eventPublisher.publishCompleted(completedEvent);
            log.info("[{}] Step 8: Published transcode.completed event", videoId);

        } catch (Exception e) {
            log.error("[{}] Transcoding pipeline failed: {}", videoId, e.getMessage(), e);
            throw new AppException(ErrorCode.TRANSCODE_FAILED);

        } finally {
            // 9. Cleanup temp files
            cleanupWorkDir(workDir);
            log.info("[{}] Step 9: Cleaned up temp directory", videoId);
        }
    }

    @Override
    public void publishFailure(UUID videoId, String errorMessage) {
        eventPublisher.publishFailed(videoId, errorMessage);
    }

    /**
     * Xác định output profiles dựa trên resolution của video gốc.
     * Quy tắc: KHÔNG upscale — chỉ tạo profiles nhỏ hơn hoặc bằng video gốc.
     */
    private List<TranscodingProfile> determineProfiles(int sourceHeight) {
        List<TranscodingProfile> allProfiles = properties.getProfiles();
        if (allProfiles == null || allProfiles.isEmpty()) {
            return getDefaultProfiles(sourceHeight);
        }

        List<TranscodingProfile> result = new ArrayList<>();
        for (TranscodingProfile profile : allProfiles) {
            if (sourceHeight >= profile.getHeight()) {
                result.add(profile);
            }
        }
        return result;
    }

    private List<TranscodingProfile> getDefaultProfiles(int sourceHeight) {
        List<TranscodingProfile> profiles = new ArrayList<>();

        if (sourceHeight >= 360) {
            profiles.add(TranscodingProfile.builder()
                    .name("360p").width(640).height(360)
                    .bitrate("800k").maxRate("960k").bufSize("1600k")
                    .audioBitrate("96k").crf(28).build());
        }
        if (sourceHeight >= 480) {
            profiles.add(TranscodingProfile.builder()
                    .name("480p").width(854).height(480)
                    .bitrate("1400k").maxRate("1680k").bufSize("2800k")
                    .audioBitrate("128k").crf(26).build());
        }
        if (sourceHeight >= 720) {
            profiles.add(TranscodingProfile.builder()
                    .name("720p").width(1280).height(720)
                    .bitrate("2800k").maxRate("3360k").bufSize("5600k")
                    .audioBitrate("128k").crf(24).build());
        }
        if (sourceHeight >= 1080) {
            profiles.add(TranscodingProfile.builder()
                    .name("1080p").width(1920).height(1080)
                    .bitrate("5000k").maxRate("6000k").bufSize("10000k")
                    .audioBitrate("192k").crf(22).build());
        }
        return profiles;
    }

    /**
     * Tạo master.m3u8 file cho HLS Adaptive Bitrate Streaming.
     */
    private void generateMasterPlaylist(List<TranscodingProfile> profiles, Path outputDir) throws IOException {
        StringBuilder m3u8 = new StringBuilder();
        m3u8.append("#EXTM3U\n");
        m3u8.append("#EXT-X-VERSION:3\n\n");

        for (TranscodingProfile profile : profiles) {
            m3u8.append(String.format(
                    "#EXT-X-STREAM-INF:BANDWIDTH=%d,RESOLUTION=%dx%d,NAME=\"%s\"\n",
                    parseBitrate(profile.getBitrate()),
                    profile.getWidth(),
                    profile.getHeight(),
                    profile.getName()));
            m3u8.append(String.format("%s/index.m3u8\n\n", profile.getName()));
        }

        Path masterPlaylist = outputDir.resolve("master.m3u8");
        Files.writeString(masterPlaylist, m3u8.toString());
    }

    private long parseBitrate(String bitrate) {
        if (bitrate == null)
            return 0;
        String cleaned = bitrate.toLowerCase().replace("k", "000").replace("m", "000000");
        try {
            return Long.parseLong(cleaned);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private String getMaxResolution(List<TranscodingProfile> profiles) {
        return profiles.stream()
                .max(Comparator.comparingInt(TranscodingProfile::getHeight))
                .map(TranscodingProfile::getName)
                .orElse("unknown");
    }

    private String getExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        return dot >= 0 ? filename.substring(dot) : ".mp4";
    }

    private void cleanupWorkDir(Path workDir) {
        try {
            if (Files.exists(workDir)) {
                Files.walk(workDir)
                        .sorted(Comparator.reverseOrder())
                        .forEach(path -> {
                            try {
                                Files.deleteIfExists(path);
                            } catch (IOException ignored) {
                            }
                        });
            }
        } catch (IOException e) {
            log.warn("Failed to cleanup work dir: {}", workDir, e);
        }
    }
}
