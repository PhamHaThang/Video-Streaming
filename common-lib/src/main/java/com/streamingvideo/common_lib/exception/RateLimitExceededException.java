package com.streamingvideo.common_lib.exception;

import java.util.UUID;

/**
 * Exception khi vượt quá giới hạn tốc độ yêu cầu.
 * Có thể sử dụng trực tiếp hoặc dùng AppException(ErrorCode.RATE_LIMITED).
 */
public class RateLimitExceededException extends RuntimeException {

    private final ErrorCode errorCode;

    public RateLimitExceededException(String message) {
        super(message);
        this.errorCode = ErrorCode.RATE_LIMITED;
    }

    public RateLimitExceededException() {
        super("Vượt quá giới hạn tốc độ yêu cầu");
        this.errorCode = ErrorCode.RATE_LIMITED;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}