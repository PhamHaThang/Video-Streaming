package com.streamingvideo.common_lib.exception;

import java.util.UUID;

/**
 * Exception khi tài nguyên đã tồn tại.
 * Có thể sử dụng trực tiếp hoặc dùng
 * AppException(ErrorCode.DUPLICATE_RESOURCE).
 */
public class DuplicateResourceException extends RuntimeException {

    private final ErrorCode errorCode;

    public DuplicateResourceException(String message) {
        super(message);
        this.errorCode = ErrorCode.DUPLICATE_RESOURCE;
    }

    public DuplicateResourceException(UUID id) {
        super("Tài nguyên đã tồn tại: " + id);
        this.errorCode = ErrorCode.DUPLICATE_RESOURCE;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}