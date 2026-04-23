package com.streamingvideo.user_service.dto.request;

import com.streamingvideo.user_service.entity.enums.Gender;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProfileRequest {
    @Size(max = 100, message = "Tên hiển thị tối đa 100 ký tự")
    private String displayName;

    @Size(max = 500, message = "Bio tối đa 500 ký tự")
    private String bio;

    @Size(max = 20)
    private String phone;

    private LocalDate dateOfBirth;

    private Gender gender;

    @Size(max = 50)
    private String country;
}
