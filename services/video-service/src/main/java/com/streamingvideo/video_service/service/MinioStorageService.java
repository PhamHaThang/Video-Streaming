package com.streamingvideo.video_service.service;

import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.video_service.config.VideoProperties;
import io.minio.*;
import io.minio.http.Method;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

/**
 * Service interact with MinIO Object Storage.
 * <p>
 * MinIO use concepts:
 * - Bucket: similar to the root folder
 * - Object: the file being stored
 * <p>
 * Bucket structure:
 * - video-raw/ -> Unprocessed original video
 * - videos-hls/ → Video converted to HLS (.m3u8 + .ts)
 * - thumbnails/ → Thumbnail images
 */
@Slf4j
@Service
public class MinioStorageService {
    private final MinioClient minioClient;
    private final MinioClient publicMinioClient;
    private final VideoProperties videoProperties;

    public MinioStorageService(
            MinioClient minioClient,
            @Qualifier("publicMinioClient") MinioClient publicMinioClient,
            VideoProperties videoProperties) {
        this.minioClient = minioClient;
        this.publicMinioClient = publicMinioClient;
        this.videoProperties = videoProperties;
    }

    @PostConstruct
    public void initBuckets() {
        createBucketIfNotExists(minioClient, videoProperties.getMinio().getRawBucket());
        createBucketIfNotExists(minioClient, videoProperties.getMinio().getHlsBucket());
        createBucketIfNotExists(minioClient, videoProperties.getMinio().getThumbnailBucket());

    }

    /**
     * Upload file lên MinIO.
     */
    public void uploadFile(String bucketName, String objectKey, MultipartFile file) {
        try (InputStream inputStream = file.getInputStream()) {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectKey)
                    .stream(inputStream, file.getSize(), -1)
                    .contentType(file.getContentType())
                    .build());
            log.info("Uploaded to MinIO: {}/{}", bucketName, objectKey);
        } catch (Exception e) {
            log.error("MinIO upload failed: {}/{}", bucketName, objectKey, e);
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    /**
     * Upload InputStream lên MinIO.
     */
    public void uploadStream(String bucketName, String objectKey, InputStream inputStream, long size, String contentType) {
        try {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectKey)
                    .stream(inputStream, size, -1)
                    .contentType(contentType)
                    .build());
        } catch (Exception e) {
            throw new AppException(ErrorCode.MINIO_UPLOAD_ERROR);
        }
    }

    /**
     * Generate presigned URL cho phép đọc object (expire sau duration).
     * Uses publicMinioClient so the signature's Host header matches the browser endpoint.
     */
    public String getPresignedUrl(String bucketName, String objectKey, Duration expiration) {
        try {
            return publicMinioClient.getPresignedObjectUrl(GetPresignedObjectUrlArgs.builder()
                    .method(Method.GET)
                    .bucket(bucketName)
                    .object(objectKey)
                    .expiry((int) expiration.getSeconds(), TimeUnit.SECONDS)
                    .build());
        } catch (Exception e) {
            log.error("Failed to generate presigned URL: {}/{}", bucketName, objectKey, e);
            throw new AppException(ErrorCode.MINIO_GENERATE_URL_ERROR);
        }
    }

    /**
     * Xóa object khỏi MinIO.
     */
    public void deleteObject(String bucketName, String objectKey) {
        try {
            minioClient.removeObject(RemoveObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectKey)
                    .build());
            log.info("Deleted from MinIO: {}/{}", bucketName, objectKey);
        } catch (Exception e) {
            log.error("Failed to delete from MinIO: {}/{}", bucketName, objectKey, e);
        }
    }

    private void createBucketIfNotExists(MinioClient minioClient, String bucketName) {
        try {
            boolean exists = minioClient.bucketExists(
                    BucketExistsArgs.builder()
                            .bucket(bucketName)
                            .build());
            if (!exists) {
                minioClient.makeBucket(
                        MakeBucketArgs.builder()
                                .bucket(bucketName)
                                .build());
                log.info("Created MinIO bucket: {}", bucketName);
            }
        } catch (Exception e) {
            log.error("Failed to create bucket: {}", bucketName, e);
        }
    }
}
