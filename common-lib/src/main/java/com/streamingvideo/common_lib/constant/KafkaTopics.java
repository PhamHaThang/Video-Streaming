package com.streamingvideo.common_lib.constant;

public class KafkaTopics {
    public KafkaTopics() {
    }

    // User
    public static final String USER_REGISTERED = "user.registered";
    public static final String USER_PROFILE_UPDATED = "user.profile.updated";
    public static final String USER_DELETED = "user.deleted";

    // Video
    public static final String VIDEO_UPLOADED = "video.uploaded";
    public static final String VIDEO_METADATA_UPDATED = "video.metadata.updated";
    public static final String VIDEO_DELETED = "video.deleted";

    // Transcoding
    public static final String TRANSCODE_COMPLETED = "transcode.completed";
    public static final String TRANSCODE_FAILED = "transcode.failed";

    // Channel
    public static final String CHANNEL_CREATED = "channel.created";
    public static final String CHANNEL_UPDATED = "channel.updated";
    public static final String CHANNEL_SUBSCRIBED = "channel.subscribed";
    public static final String CHANNEL_UNSUBSCRIBED = "channel.unsubscribed";

    // Comment
    public static final String COMMENT_CREATED = "comment.created";
    public static final String COMMENT_REPLIED = "comment.replied";
    public static final String COMMENT_MENTION = "comment.mention";
    public static final String COMMENT_DELETED = "comment.deleted";
    public static final String VIDEO_COMMENTED = "video.commented";

    // Reaction & Analytics
    public static final String REACTION_CHANGED = "reaction.changed";
    public static final String VIEW_RECORDED = "view.recorded";
    public static final String WATCH_PROGRESS = "watch.progress";

    // Notification / Email
    public static final String EMAIL_VERIFICATION_REQUESTED = "email.verification.requested";
    public static final String PASSWORD_RESET_REQUESTED = "password.reset.requested";

}
