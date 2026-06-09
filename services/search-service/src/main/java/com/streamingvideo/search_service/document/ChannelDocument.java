package com.streamingvideo.search_service.document;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.*;

@Document(indexName = "channels")
@Setting(settingPath = "/elasticsearch/video-settings.json")
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ChannelDocument {
    @Id
    private String channelId;

    @MultiField(
            mainField = @Field(type = FieldType.Text, analyzer = "vietnamese_analyzer"),
            otherFields = @InnerField(suffix = "keyword", type = FieldType.Keyword)
    )
    private String channelName;

    @Field(type = FieldType.Keyword)
    private String handle;

    @Field(type = FieldType.Text, analyzer = "vietnamese_analyzer")
    private String description;

    @Field(type = FieldType.Long)
    private Long subscriberCount;

    @Field(type = FieldType.Long)
    private Long totalViews;

    @Field(type = FieldType.Keyword, index = false)
    private String avatarUrl;

    @Field(type = FieldType.Boolean)
    private Boolean isVerified;
}
