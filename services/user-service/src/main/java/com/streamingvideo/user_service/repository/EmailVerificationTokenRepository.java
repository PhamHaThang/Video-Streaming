package com.streamingvideo.user_service.repository;

import com.streamingvideo.user_service.entity.EmailVerificationToken;
import com.streamingvideo.user_service.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, UUID> {
    Optional<EmailVerificationToken> findByToken(String token);

    Optional<EmailVerificationToken> findByUserIdAndVerifiedFalse(UUID userId);

    void deleteByUser(User user);
}
