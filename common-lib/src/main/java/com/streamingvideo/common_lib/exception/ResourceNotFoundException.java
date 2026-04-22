package com.streamingvideo.common_lib.exception;

import java.util.UUID;

/**
 * Exception khi không tìm thấy tài nguyên.
 * Có thể sử dụng trực tiếp hoặc dùng AppException(ErrorCode.NOT_FOUND).
 */
public class ResourceNotFoundException extends RuntimeException {

    private final ErrorCode errorCode;

    public ResourceNotFoundException(String message) {
        super(message);
        this.errorCode = ErrorCode.NOT_FOUND;
    }

    public ResourceNotFoundException(UUID id) {
        super("Không tìm thấy tài nguyên: " + id);
        this.errorCode = ErrorCode.NOT_FOUND;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}