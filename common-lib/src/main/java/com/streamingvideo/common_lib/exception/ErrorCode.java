package com.streamingvideo.common_lib.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Enum - All error code in system.
 *
 * Convention error code:
 * - 4xxx: Client errors
 * - 40xx: Validation / Bad Request
 * - 401x: Authentication
 * - 403x: Authorization / Forbidden
 * - 404x: Not Found
 * - 409x: Conflict (duplicate)
 * - 5xxx: Server errors
 * - 50xx: Internal / Infrastructure
 */
@Getter
public enum ErrorCode {

    // ═══════════════════════════════════════
    // General
    // ═══════════════════════════════════════
    UNCATEGORIZED_EXCEPTION(5000, "Lỗi không xác định", HttpStatus.INTERNAL_SERVER_ERROR),
    VALIDATION_ERROR(4000, "Xác thực dữ liệu thất bại", HttpStatus.BAD_REQUEST),
    INVALID_KEY(4001, "Khóa tin nhắn không hợp lệ", HttpStatus.BAD_REQUEST),
    INVALID_REQUEST(4002, "Yêu cầu không hợp lệ", HttpStatus.BAD_REQUEST),
    NOT_FOUND(4040, "Không tìm thấy tài nguyên", HttpStatus.NOT_FOUND),
    DUPLICATE_RESOURCE(4090, "Tài nguyên đã tồn tại", HttpStatus.CONFLICT),
    RATE_LIMITED(4290, "Quá nhiều yêu cầu. Vui lòng thử lại sau", HttpStatus.TOO_MANY_REQUESTS),
    BAD_REQUEST(4000, "Yêu cầu không hợp lệ", HttpStatus.BAD_REQUEST),
    INTERNAL_SERVER_ERROR(5000, "Lỗi hệ thống", HttpStatus.INTERNAL_SERVER_ERROR),

    // ═══════════════════════════════════════
    // AUTHENTICATION (401x)
    // ═══════════════════════════════════════
    UNAUTHENTICATED(4010, "Chưa xác thực", HttpStatus.UNAUTHORIZED),
    INVALID_TOKEN(4011, "Token không hợp lệ", HttpStatus.UNAUTHORIZED),
    EXPIRED_TOKEN(4012, "Token đã hết hạn", HttpStatus.UNAUTHORIZED),
    INVALID_REFRESH_TOKEN(4013, "Refresh token không hợp lệ", HttpStatus.UNAUTHORIZED),
    EXPIRED_REFRESH_TOKEN(4014, "Refresh token đã hết hạn. Vui lòng đăng nhập lại", HttpStatus.UNAUTHORIZED),
    FORBIDDEN(4030, "Không có quyền truy cập", HttpStatus.FORBIDDEN),

    // ═══════════════════════════════════════
    // AUTHORIZATION (403x)
    // ═══════════════════════════════════════
    UNAUTHORIZED(4030, "Không có quyền truy cập", HttpStatus.FORBIDDEN),
    ACCOUNT_DISABLED(4031, "Tài khoản đã bị vô hiệu hóa", HttpStatus.FORBIDDEN),
    ACCESS_DENIED(4032, "Bạn không có quyền thực hiện hành động này", HttpStatus.FORBIDDEN),

    // ═══════════════════════════════════════
    // USER SERVICE (404x, 409x)
    // ═══════════════════════════════════════
    USER_NOT_FOUND(4040, "Người dùng không tồn tại", HttpStatus.NOT_FOUND),
    USER_EXISTED(4090, "Tên người dùng đã tồn tại", HttpStatus.CONFLICT),
    EMAIL_EXISTED(4091, "Email đã được sử dụng", HttpStatus.CONFLICT),
    INVALID_PASSWORD(4003, "Mật khẩu hiện tại không đúng", HttpStatus.BAD_REQUEST),
    INVALID_CREDENTIALS(4004, "Email/Username hoặc mật khẩu không đúng", HttpStatus.BAD_REQUEST),
    INVALID_OTP(4005, "OTP không hợp lệ hoặc đã hết hạn", HttpStatus.BAD_REQUEST),
    INVALID_EMAIL_TOKEN(4006, "Token xác thực Email không hơp lệ", HttpStatus.BAD_REQUEST),
    EMAIL_ALREADY_VERIFIED(4007, "Email đã được xác thực trước đó", HttpStatus.BAD_REQUEST),

    // ═══════════════════════════════════════
    // VIDEO SERVICE
    // ═══════════════════════════════════════
    VIDEO_NOT_FOUND(4041, "Không tìm thấy video", HttpStatus.NOT_FOUND),
    VIDEO_NOT_READY(4005, "Video chưa sẵn sàng để phát", HttpStatus.BAD_REQUEST),
    VIDEO_OWNERSHIP_REQUIRED(4033, "Bạn không phải chủ sở hữu video này", HttpStatus.FORBIDDEN),
    // ═══════════════════════════════════════
    // CHANNEL SERVICE
    // ═══════════════════════════════════════
    CHANNEL_NOT_FOUND(4042, "Không tìm thấy kênh", HttpStatus.NOT_FOUND),
    CHANNEL_OWNERSHIP_REQUIRED(4034, "Bạn không phải chủ sở hữu kênh này", HttpStatus.FORBIDDEN),
    CHANNEL_HANDLE_EXISTED(4093, "Handle kênh đã tồn tại", HttpStatus.CONFLICT),
    // ═══════════════════════════════════════
    // COMMENT SERVICE
    // ═══════════════════════════════════════
    COMMENT_NOT_FOUND(4043, "Không tìm thấy bình luận", HttpStatus.NOT_FOUND),
    // ═══════════════════════════════════════
    // SUBSCRIPTION SERVICE
    // ═══════════════════════════════════════
    ALREADY_SUBSCRIBED(4092, "Bạn đã đăng ký kênh này", HttpStatus.CONFLICT),
    NOT_SUBSCRIBED(4006, "Bạn chưa đăng ký kênh này", HttpStatus.BAD_REQUEST),
    // ═══════════════════════════════════════
    // REACTION SERVICE
    // ═══════════════════════════════════════
    VIDEO_ALREADY_IN_WATCH_LATER(4094, "Video đã có trong danh sách xem sau", HttpStatus.CONFLICT),
    VIDEO_NOT_IN_WATCH_LATER(4044, "Video không có trong danh sách xem sau", HttpStatus.NOT_FOUND),
    // ═══════════════════════════════════════
    // FILE / MINIO / UPLOAD
    // ═══════════════════════════════════════
    FILE_UPLOAD_FAILED(5001, "Tải file lên thất bại", HttpStatus.INTERNAL_SERVER_ERROR),
    FILE_TOO_LARGE(4007, "File vượt quá kích thước cho phép", HttpStatus.BAD_REQUEST),
    INVALID_FILE_TYPE(4008, "Định dạng file không được hỗ trợ", HttpStatus.BAD_REQUEST),
    MINIO_INIT_ERROR(5002, "MinIO khởi tạo lỗi", HttpStatus.INTERNAL_SERVER_ERROR),
    MINIO_OPERATION_ERROR(5003, "Lỗi thao tác MinIO", HttpStatus.INTERNAL_SERVER_ERROR),
    MINIO_UPLOAD_ERROR(5004, "Lỗi khi tải file lên MinIO", HttpStatus.INTERNAL_SERVER_ERROR),
    MINIO_GENERATE_URL_ERROR(5005, "Lỗi khi tạo URL truy cập file trên MinIO", HttpStatus.INTERNAL_SERVER_ERROR),
    MINIO_DOWNLOAD_FAILED(5006, "Lỗi khi tải file từ MinIO", HttpStatus.INTERNAL_SERVER_ERROR),
    MINIO_UPLOAD_DIRECTORY_FAILED(5007, "Lỗi khi upload thư mục trên MinIO", HttpStatus.INTERNAL_SERVER_ERROR),

    // ═══════════════════════════════════════
    // TRANSCODING SERVICE
    // ═══════════════════════════════════════
    TRANSCODE_FAILED(5020, "Chuyển đổi video thất bại", HttpStatus.INTERNAL_SERVER_ERROR),
    VIDEO_RESOLUTION_NOT_SUPPORTED(5023, "Độ phân giải video không được hỗ trợ", HttpStatus.BAD_REQUEST),
    FFMPEG_ERROR(5021, "Lỗi FFmpeg khi xử lý video", HttpStatus.INTERNAL_SERVER_ERROR),
    TRANSCODE_TIMEOUT(5022, "Chuyển đổi video vượt quá thời gian cho phép", HttpStatus.INTERNAL_SERVER_ERROR),
    FFPROBE_TIMEOUT(5008, "Lỗi FFprobe: quá thời gian xử lý", HttpStatus.INTERNAL_SERVER_ERROR),
    FFPROBE_ERROR(5009, "Lỗi FFprobe khi phân tích video", HttpStatus.INTERNAL_SERVER_ERROR),
    FFPROBE_EXECUTION_ERROR(5011, "Lỗi khi thực thi FFprobe", HttpStatus.INTERNAL_SERVER_ERROR),
    VIDEO_STREAM_NOT_FOUND(5010, "Không tìm thấy luồng video trong file", HttpStatus.BAD_REQUEST),
    FFMPEG_TIMEOUT(5012, "Lỗi FFmpeg: quá thời gian xử lý", HttpStatus.INTERNAL_SERVER_ERROR),
    FFMPEG_EXECUTION_ERROR(5013, "Lỗi khi thực thi FFmpeg", HttpStatus.INTERNAL_SERVER_ERROR),

    // ═══════════════════════════════════════
    // KAFKA / MESSAGING
    // ═══════════════════════════════════════
    KAFKA_PUBLISH_ERROR(5010, "Lỗi khi gửi message tới Kafka", HttpStatus.INTERNAL_SERVER_ERROR),
    KAFKA_CONSUME_ERROR(5011, "Lỗi khi đọc message từ Kafka", HttpStatus.INTERNAL_SERVER_ERROR),
    SERIALIZATION_ERROR(5012, "Lỗi khi serialize/deserialize message", HttpStatus.INTERNAL_SERVER_ERROR);

    private final int code;
    private final String message;
    private final HttpStatus statusCode;

    ErrorCode(int code, String message, HttpStatus statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }
}