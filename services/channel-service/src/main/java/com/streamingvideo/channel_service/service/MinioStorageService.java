package com.streamingvideo.channel_service.service;

import com.streamingvideo.channel_service.config.ChannelProperties;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import io.minio.*;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;

@Slf4j
@Service
@RequiredArgsConstructor
public class MinioStorageService {
    private final MinioClient minioClient;
    private final ChannelProperties channelProperties;

    @PostConstruct
    public void initBucket() {
        String bucketName = channelProperties.getMinio().getBucketName();
        try {
            boolean exists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(bucketName).build());
            if (!exists) {
                minioClient.makeBucket(
                        MakeBucketArgs.builder().bucket(bucketName).build());
                log.info("Created MinIO bucket: {}", bucketName);
            }
            // Set public read policy cho bucket
            setBucketPublicReadPolicy(bucketName);
        } catch (Exception e) {
            log.error("Failed to create bucket: {}", bucketName, e);
        }
    }

    private void setBucketPublicReadPolicy(String bucketName) {
        try {
            String policy = """
                    {
                        "Version": "2012-10-17",
                        "Statement": [
                            {
                                "Effect": "Allow",
                                "Principal": {"AWS": ["*"]},
                                "Action": ["s3:GetObject"],
                                "Resource": ["arn:aws:s3:::%s/*"]
                            }
                        ]
                    }
                    """.formatted(bucketName);
            minioClient.setBucketPolicy(
                    SetBucketPolicyArgs.builder()
                            .bucket(bucketName)
                            .config(policy)
                            .build());
            log.info("Set public read policy for bucket: {}", bucketName);
        } catch (Exception e) {
            log.warn("Failed to set public read policy for bucket: {}", bucketName, e);
        }
    }

    /**
     * Upload file lên MinIO, trả về public URL.
     */
    public String uploadFile(String objectKey, MultipartFile file) {
        String bucketName = channelProperties.getMinio().getBucketName();
        try (InputStream inputStream = file.getInputStream()) {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectKey)
                    .stream(inputStream, file.getSize(), -1)
                    .contentType(file.getContentType())
                    .build());
            String publicBase = channelProperties.getMinio().getPublicEndpoint() != null
                    ? channelProperties.getMinio().getPublicEndpoint()
                    : channelProperties.getMinio().getEndpoint();
            String url = publicBase + "/" + bucketName + "/" + objectKey;
            log.info("Uploaded to MinIO: {}/{}", bucketName, objectKey);
            return url;
        } catch (Exception e) {
            log.error("MinIO upload failed: {}/{}", bucketName, objectKey, e);
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    /**
     * Xóa file từ MinIO (dùng khi thay thế ảnh cũ).
     */
    public void deleteFile(String objectKey) {
        String bucketName = channelProperties.getMinio().getBucketName();
        try {
            minioClient.removeObject(RemoveObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectKey)
                    .build());
            log.info("Deleted from MinIO: {}/{}", bucketName, objectKey);
        } catch (Exception e) {
            log.warn("Failed to delete from MinIO: {}/{}", bucketName, objectKey, e);
        }
    }
}
