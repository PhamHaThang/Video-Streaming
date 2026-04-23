package com.streamingvideo.user_service.repository;

import com.streamingvideo.user_service.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {
    Optional<PasswordResetToken> findTopByUserIdAndUsedFalseOrderByCreatedAtDesc(UUID userId);

    @Query("SELECT prt FROM PasswordResetToken prt " +
            "WHERE prt.user.email = :email AND prt.otp = :otp AND prt.used = false " +
            "AND prt.expiresAt > CURRENT_TIMESTAMP "

    )
    Optional<PasswordResetToken> findValidToken(String email, String otp);
}
