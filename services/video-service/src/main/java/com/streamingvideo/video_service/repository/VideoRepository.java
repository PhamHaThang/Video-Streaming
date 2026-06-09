package com.streamingvideo.video_service.repository;

import com.streamingvideo.video_service.entity.Video;
import com.streamingvideo.video_service.entity.enums.VideoStatus;
import com.streamingvideo.video_service.entity.enums.VideoVisibility;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VideoRepository extends JpaRepository<Video, UUID> {
  Optional<Video> findBySlug(String slug);

  Page<Video> findByStatusAndVisibility(VideoStatus status, VideoVisibility videoVisibility, Pageable pageable);

  // ── Videos theo channel ──
  Page<Video> findByChannelIdAndStatusAndVisibility(UUID channelId, VideoStatus status,
      VideoVisibility videoVisibility, Pageable pageable);

  Page<Video> findByChannelIdInAndStatusAndVisibility(List<UUID> channelIds, VideoStatus status,
      VideoVisibility videoVisibility, Pageable pageable);

  // ── Videos theo user (bao gồm PRIVATE) ──
  Page<Video> findByUserId(UUID userId, Pageable pageable);

  Page<Video> findByUserIdAndStatusNot(UUID userId, VideoStatus status, Pageable pageable);

  List<Video> findAllByUserId(UUID userId);

  List<Video> findAllByStatus(VideoStatus status);

  // ── Videos theo category ──
  @Query("""
      SELECT v FROM Video v
      WHERE v.category.slug = :categorySlug
      AND v.status = 'READY' AND v.visibility = 'PUBLIC'
      """)
  Page<Video> findByCategorySlug(@Param("categorySlug") String categorySlug, Pageable pageable);

  // ── Trending: top videos by view count trong 7 ngày ──
  @Query("""
          SELECT v FROM Video v
          WHERE v.status = 'READY'
            AND v.visibility = 'PUBLIC'
            AND v.publishedAt >= :since
          ORDER BY v.viewCount DESC
      """)
  List<Video> findTrendingVideos(@Param("since") LocalDateTime since, Pageable pageable);

  // ── Update counters ──
  @Modifying
  @Query("UPDATE Video v SET v.viewCount = COALESCE(v.viewCount, 0L) + 1L WHERE v.id = :videoId")
  void incrementViewCount(@Param("videoId") UUID videoId);

  @Modifying
  @Query("UPDATE Video v SET v.likeCount = COALESCE(v.likeCount, 0) + :delta WHERE v.id = :videoId")
  void updateLikeCount(@Param("videoId") UUID videoId, @Param("delta") int delta);

  @Modifying
  @Query("UPDATE Video v SET v.commentCount = COALESCE(v.commentCount, 0) + :delta WHERE v.id = :videoId")
  void updateCommentCount(@Param("videoId") UUID videoId, @Param("delta") int delta);

  @Modifying
  @Query("UPDATE Video v SET v.dislikeCount = COALESCE(v.dislikeCount, 0) + :delta WHERE v.id = :videoId")
  void updateDislikeCount(@Param("videoId") UUID videoId, @Param("delta") int delta);

  boolean existsBySlug(String slug);
}
