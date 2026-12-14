package com.freshkeep.backend.notification;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(
        name = "notification_reads",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"member_id", "food_id", "expiration_date"}
                )
        }
)
public class NotificationRead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "food_id", nullable = false)
    private Long foodId;

    @Column(name = "expiration_date", nullable = false)
    private LocalDate expirationDate;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    protected NotificationRead() {
    }

    public NotificationRead(
            Long memberId,
            Long foodId,
            LocalDate expirationDate
    ) {
        this.memberId = memberId;
        this.foodId = foodId;
        this.expirationDate = expirationDate;
        this.read = false;
    }

    public void markAsRead() {
        this.read = true;
    }

    public boolean isRead() {
        return read;
    }

    public Long getFoodId() {
        return foodId;
    }

    public LocalDate getExpirationDate() {
        return expirationDate;
    }
}