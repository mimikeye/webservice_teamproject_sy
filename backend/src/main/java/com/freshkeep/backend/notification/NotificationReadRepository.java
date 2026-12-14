package com.freshkeep.backend.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface NotificationReadRepository
        extends JpaRepository<NotificationRead, Long> {

    Optional<NotificationRead> findByMember_IdAndFood_IdAndExpirationDate(
            Long memberId,
            Long foodId,
            LocalDate expirationDate
    );

    void deleteByFood_Id(Long foodId);
}
