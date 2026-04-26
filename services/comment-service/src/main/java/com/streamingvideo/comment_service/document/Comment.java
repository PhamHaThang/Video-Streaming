package com.streamingvideo.comment_service.document;

import com.streamingvideo.common_lib.common.UserSnapshot;
import lombok.*;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.annotation.Id;

import java.time.Instant;
import java.util.List;

@Document(collection = "comments")
@CompoundIndexes({
        @CompoundIndex(name = "idx_video_parent_created",
                def = "{'videoId': 1, 'parentId': 1, 'createdAt': -1}"),
        @CompoundIndex(name = "idx_video_parent_likes",
                def = "{'videoId': 1, 'parentId': 1, 'likeCount': -1}"),
        @CompoundIndex(name = "idx_video_pinned",
                def = "{'videoId': 1, 'isPinned': -1, 'createdAt': -1}")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Comment {
    @Id
    private String id;

    private String videoId;
    private String content;
    private UserSnapshot user;

    /**
     * null = top-level comment; otherwise parentId is ID of parent comment
     */
    private String parentId;

    @Builder.Default
    private Integer likeCount = 0;
    @Builder.Default
    private Integer replyCount = 0;

    @Builder.Default
    private Boolean isPinned = false;
    @Builder.Default
    private Boolean isHearted = false;
    @Builder.Default
    private Boolean isEdited = false;
    @Builder.Default
    private Boolean isDeleted = false;

    private List<String> mentions;

    @Builder.Default
    private Instant createdAt = Instant.now();
    @Builder.Default
    private Instant updatedAt = Instant.now();
    private Instant deletedAt;
}
