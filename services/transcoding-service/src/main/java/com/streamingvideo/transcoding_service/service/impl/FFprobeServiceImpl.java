package com.streamingvideo.transcoding_service.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.transcoding_service.config.TranscodingProperties;
import com.streamingvideo.transcoding_service.dto.VideoProbeResult;
import com.streamingvideo.transcoding_service.service.FFprobeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Service sử dụng FFprobe để extract metadata từ video file.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class FFprobeServiceImpl implements FFprobeService {

    private final TranscodingProperties properties;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public VideoProbeResult probe(Path videoFile) {
        List<String> command = List.of(
                properties.getFfprobePath(),
                "-v", "quiet",
                "-print_format", "json",
                "-show_streams",
                "-show_format",
                videoFile.toString());

        try {
            ProcessBuilder pb = new ProcessBuilder(command);
            Process process = pb.start();

            String jsonOutput = new String(process.getInputStream().readAllBytes());
            boolean finished = process.waitFor(30, TimeUnit.SECONDS);

            if (!finished) {
                process.destroyForcibly();
                throw new AppException(ErrorCode.FFPROBE_TIMEOUT);
            }

            if (process.exitValue() != 0) {
                String errorOutput = new String(process.getErrorStream().readAllBytes());
                throw new AppException(ErrorCode.FFPROBE_ERROR, errorOutput);
            }

            JsonNode root = objectMapper.readTree(jsonOutput);
            JsonNode videoStream = findVideoStream(root.get("streams"));
            JsonNode format = root.get("format");

            return VideoProbeResult.builder()
                    .width(videoStream.get("width").asInt())
                    .height(videoStream.get("height").asInt())
                    .duration((int) Double.parseDouble(format.get("duration").asText()))
                    .codec(videoStream.get("codec_name").asText())
                    .bitrate(format.has("bit_rate") ? Long.parseLong(format.get("bit_rate").asText()) : 0L)
                    .fps(parseFps(videoStream.has("r_frame_rate") ? videoStream.get("r_frame_rate").asText() : "30/1"))
                    .build();

        } catch (Exception e) {
            throw new AppException(ErrorCode.FFPROBE_EXECUTION_ERROR, e.getMessage());
        }
    }

    private JsonNode findVideoStream(JsonNode streams) {
        if (streams != null && streams.isArray()) {
            for (JsonNode stream : streams) {
                if ("video".equals(stream.get("codec_type").asText())) {
                    return stream;
                }
            }
        }
        throw new AppException(ErrorCode.VIDEO_STREAM_NOT_FOUND);
    }

    private double parseFps(String fpsStr) {
        try {
            if (fpsStr.contains("/")) {
                String[] parts = fpsStr.split("/");
                return Double.parseDouble(parts[0]) / Double.parseDouble(parts[1]);
            }
            return Double.parseDouble(fpsStr);
        } catch (Exception e) {
            return 30.0;
        }
    }
}
