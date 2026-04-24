package com.streamingvideo.transcoding_service.service;

import com.streamingvideo.transcoding_service.dto.TranscodingProfile;

import java.nio.file.Path;

public interface FFmpegService {
    /**
     * Transcode video sang HLS format cho 1 profile.
     * Profile là thông số của video (độ phân giải, bitrate, v.v.)
     */
    void transcodeToHls(Path inputFile, Path outputDir, TranscodingProfile profile);

    /**
     * Extract thumbnail frame từ video tại thời điểm chỉ định.
     *
     * @param inputFile   video source
     * @param outputFile  output .jpg file
     * @param timeSeconds thời điểm capture (giây)
     */
    void extractThumbnail(Path inputFile, Path outputFile, int timeSeconds);
}
