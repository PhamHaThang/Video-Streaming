package com.streamingvideo.video_service.client;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChannelSnapshotResponse {
    private UUID channelId;
    private String channelName;
    private String avatarUrl;
}
