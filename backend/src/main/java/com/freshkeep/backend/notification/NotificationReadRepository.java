package com.freshkeep.backend.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface NotificationReadRepository
        extends JpaRepository<NotificationRead, Long> {

    Optional<NotificationRead> findByMemberIdAndFoodIdAndExpirationDate(
            Long memberId,
            Long foodId,
            LocalDate expirationDate
    );
}