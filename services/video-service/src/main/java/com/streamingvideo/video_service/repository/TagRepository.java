package com.streamingvideo.video_service.repository;

import com.streamingvideo.video_service.entity.Tag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TagRepository extends JpaRepository<Tag, UUID> {
    Optional<Tag> findBySlug(String slug);

    Optional<Tag> findByNameIgnoreCase(String name);
}
