package com.streamingvideo.common_lib.common;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSnapshot {
    private String userId;
    private String displayName;
    private String avatarUrl;
}