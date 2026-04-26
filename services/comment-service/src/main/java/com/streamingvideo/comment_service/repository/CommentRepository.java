package com.streamingvideo.comment_service.repository;

import com.streamingvideo.comment_service.document.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CommentRepository extends MongoRepository<Comment,String> {
    @Query("{ 'videoId': ?0, 'parentId': null, 'isDeleted': false }")
    Page<Comment> findTopLevelByVideoId(String videoId, Pageable pageable);

    @Query("{ 'parentId': ?0, 'isDeleted': false }")
    List<Comment> findRepliesByParentId(String parentId, Pageable pageable);

    Optional<Comment> findByVideoIdAndIsPinnedTrue(String videoId);
}
