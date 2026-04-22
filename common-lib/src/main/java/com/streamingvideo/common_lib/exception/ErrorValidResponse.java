package com.streamingvideo.common_lib.exception;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ErrorValidResponse {
    private String field;
    private String message;
    private Object rejectedValue;
}