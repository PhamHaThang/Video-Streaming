package com.streamingvideo.transcoding_service.service;

import com.streamingvideo.transcoding_service.dto.VideoProbeResult;

import java.nio.file.Path;

public interface FFprobeService {
    /**
     * Probe video file để lấy metadata (duration, resolution, codec, etc.)
     */
    VideoProbeResult probe(Path videoFile);
}
