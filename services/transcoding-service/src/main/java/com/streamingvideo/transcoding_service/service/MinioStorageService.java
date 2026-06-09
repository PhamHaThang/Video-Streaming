package com.streamingvideo.transcoding_service.service;

import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.transcoding_service.config.TranscodingProperties;
import io.minio.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;

/**
 * MinIO storage service — download raw video, upload HLS output.
 * Có @Retryable cho resilience.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MinioStorageService {

    private final MinioClient minioClient;

    /**
     * Download file từ MinIO bucket về local path.
     */
    @Retryable(retryFor = { Exception.class }, maxAttempts = 3, backoff = @Backoff(delay = 1000, multiplier = 2))
    public void downloadFile(String bucket, String objectKey, Path destination) {
        log.info("Downloading s3://{}/{} → {}", bucket, objectKey, destination);
        try {
            Files.createDirectories(destination.getParent());
            try (InputStream stream = minioClient.getObject(
                    GetObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectKey)
                            .build())) {
                Files.copy(stream, destination, StandardCopyOption.REPLACE_EXISTING);
            }
            log.info("Downloaded {} bytes", Files.size(destination));
        } catch (Exception e) {
            throw new AppException(ErrorCode.MINIO_DOWNLOAD_FAILED);
        }
    }

    /**
     * Upload toàn bộ thư mục lên MinIO (recursive).
     * Chỉ upload files thực (bỏ qua raw video source).
     */
    @Retryable(retryFor = { Exception.class }, maxAttempts = 3, backoff = @Backoff(delay = 1000, multiplier = 2))
    public void uploadDirectory(String bucket, String keyPrefix, Path localDir) {
        log.info("Uploading directory {} → s3://{}/{}", localDir, bucket, keyPrefix);
        try {
            // Ensure bucket exists
            boolean exists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
                log.info("Created bucket: {}", bucket);
            }

            // Walk and upload each file
            Files.walkFileTree(localDir, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    // Skip raw video files
                    String fileName = file.getFileName().toString();
                    if (fileName.startsWith("raw_video")) {
                        return FileVisitResult.CONTINUE;
                    }

                    String relativePath = localDir.relativize(file).toString().replace("\\", "/");
                    String objectKey = keyPrefix + "/" + relativePath;
                    String contentType = determineContentType(fileName);

                    try {
                        minioClient.uploadObject(
                                UploadObjectArgs.builder()
                                        .bucket(bucket)
                                        .object(objectKey)
                                        .filename(file.toString())
                                        .contentType(contentType)
                                        .build());
                    } catch (Exception e) {
                        throw new IOException("Failed to upload: " + objectKey, e);
                    }
                    return FileVisitResult.CONTINUE;
                }
            });
            log.info("Upload completed for prefix: {}", keyPrefix);
        } catch (Exception e) {
            throw new AppException(ErrorCode.MINIO_UPLOAD_DIRECTORY_FAILED);
        }
    }

    /**
     * Upload single file lên MinIO.
     */
    @Retryable(retryFor = { Exception.class }, maxAttempts = 3, backoff = @Backoff(delay = 1000, multiplier = 2))
    public void uploadFile(String bucket, String objectKey, Path localFile) {
        log.info("Uploading file {} → s3://{}/{}", localFile, bucket, objectKey);
        try {
            boolean exists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
                log.info("Created bucket: {}", bucket);
            }

            String contentType = determineContentType(localFile.getFileName().toString());
            minioClient.uploadObject(
                    UploadObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectKey)
                            .filename(localFile.toString())
                            .contentType(contentType)
                            .build());
            log.info("Uploaded file: {}", objectKey);
        } catch (Exception e) {
            throw new AppException(ErrorCode.MINIO_UPLOAD_DIRECTORY_FAILED);
        }
    }

    /**
     * Check whether a specific object already exists in a MinIO bucket.
     * Returns true if found, false if it does not exist.
     */
    public boolean fileExists(String bucket, String objectKey) {
        log.info("Checking if object exists: s3://{}/{}", bucket, objectKey);
        try {
            // Ensure bucket exists before querying
            boolean bucketExists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(bucket).build());
            if (!bucketExists) {
                log.info("Bucket {} does not exist yet — no custom thumbnail", bucket);
                return false;
            }

            minioClient.statObject(StatObjectArgs.builder()
                    .bucket(bucket)
                    .object(objectKey)
                    .build());
            log.info("Object found: s3://{}/{} — will use custom thumbnail", bucket, objectKey);
            return true;
        } catch (io.minio.errors.ErrorResponseException e) {
            String code = e.errorResponse().code();
            if ("NoSuchKey".equals(code) || "NoSuchObject".equals(code)) {
                log.info("Object not found ({}): s3://{}/{} — will generate thumbnail via FFmpeg", code, bucket, objectKey);
                return false;
            }
            log.error("Unexpected MinIO error checking existence of s3://{}/{}: code={}, msg={}", bucket, objectKey, code, e.getMessage());
            return false;
        } catch (Exception e) {
            log.error("Could not check existence of s3://{}/{}: {}", bucket, objectKey, e.getMessage(), e);
            return false;
        }
    }

    private String determineContentType(String fileName) {
        if (fileName.endsWith(".m3u8"))
            return "application/vnd.apple.mpegurl";
        if (fileName.endsWith(".ts"))
            return "video/MP2T";
        if (fileName.endsWith(".mp4"))
            return "video/mp4";
        if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg"))
            return "image/jpeg";
        if (fileName.endsWith(".png"))
            return "image/png";
        return "application/octet-stream";
    }
}
