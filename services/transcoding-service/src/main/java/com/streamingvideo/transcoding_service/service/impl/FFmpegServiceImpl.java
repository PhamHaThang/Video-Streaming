package com.streamingvideo.transcoding_service.service.impl;

import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.transcoding_service.config.TranscodingProperties;
import com.streamingvideo.transcoding_service.dto.TranscodingProfile;
import com.streamingvideo.transcoding_service.service.FFmpegService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Service thực thi FFmpeg commands cho video transcoding.
 * Sử dụng ProcessBuilder để chạy FFmpeg process.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class FFmpegServiceImpl implements FFmpegService {

    private final TranscodingProperties properties;

    @Override
    public void transcodeToHls(Path inputFile, Path outputDir, TranscodingProfile profile) {
        List<String> command = buildHlsCommand(inputFile, outputDir, profile);
        executeCommand(command, "transcode-" + profile.getName(),
                properties.getMaxTranscodeTimeMinutes(), TimeUnit.MINUTES);
        log.info("FFmpeg completed for profile: {}", profile.getName());
    }

    @Override
    public void extractThumbnail(Path inputFile, Path outputFile, int timeSeconds) {
        List<String> command = List.of(
                properties.getFfmpegPath(),
                "-ss", String.valueOf(timeSeconds),
                "-i", inputFile.toString(),
                "-frames:v", "1",
                "-q:v", "2",
                "-vf", "scale=1280:-1",
                "-y",
                outputFile.toString());
        executeCommand(command, "thumbnail", 2, TimeUnit.MINUTES);
        log.info("Thumbnail extracted: {}", outputFile);
    }

    /**
     * Thực thi FFmpeg/FFprobe command chung.
     * Drain stdout, chờ process kết thúc trong timeout, xử lý lỗi.
     *
     * @param command  command line args
     * @param label    tên hiển thị trong log
     * @param timeout  thời gian chờ tối đa
     * @param timeUnit đơn vị thời gian
     */
    private void executeCommand(List<String> command, String label, long timeout, TimeUnit timeUnit) {
        log.debug("FFmpeg command [{}]: {}", label, String.join(" ", command));

        try {
            ProcessBuilder pb = new ProcessBuilder(command);
            pb.redirectErrorStream(true);
            Process process = pb.start();

            // Drain output
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.contains("frame=") || line.contains("time=")) {
                        log.debug("FFmpeg progress [{}]: {}", label, line.trim());
                    }
                }
            }

            boolean finished = process.waitFor(timeout, timeUnit);

            if (!finished) {
                process.destroyForcibly();
                throw new AppException(ErrorCode.FFMPEG_TIMEOUT);
            }

            if (process.exitValue() != 0) {
                throw new AppException(ErrorCode.FFMPEG_ERROR);
            }

        } catch (AppException e) {
            throw e;
        } catch (IOException | InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AppException(ErrorCode.FFPROBE_EXECUTION_ERROR);
        }
    }

    private List<String> buildHlsCommand(Path inputFile, Path outputDir, TranscodingProfile profile) {
        List<String> command = new ArrayList<>();
        command.add(properties.getFfmpegPath());
        command.add("-i");
        command.add(inputFile.toString());

        // Video settings
        command.addAll(List.of(
                "-vf", String.format("scale=%d:%d", profile.getWidth(), profile.getHeight()),
                "-c:v", "libx264",
                "-preset", "medium",
                "-crf", String.valueOf(profile.getCrf()),
                "-b:v", profile.getBitrate(),
                "-maxrate", profile.getMaxRate(),
                "-bufsize", profile.getBufSize()));

        // Audio settings
        command.addAll(List.of(
                "-c:a", "aac",
                "-b:a", profile.getAudioBitrate(),
                "-ac", "2"));

        // HLS settings
        command.addAll(List.of(
                "-hls_time", String.valueOf(properties.getSegmentDuration()),
                "-hls_list_size", "0",
                "-hls_segment_filename", outputDir.resolve("seg_%03d.ts").toString(),
                "-f", "hls",
                outputDir.resolve("index.m3u8").toString()));

        // Overwrite output
        command.add("-y");

        return command;
    }
}
