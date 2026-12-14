package com.freshkeep.backend.notification;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.member.Member;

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

    // 회원과의 관계 (N:1)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    // 식재료와의 관계 (N:1)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "food_id", nullable = false)
    private Food food;

    @Column(name = "expiration_date", nullable = false)
    private LocalDate expirationDate;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    protected NotificationRead() {
    }

    public NotificationRead(
            Member member,
            Food food,
            LocalDate expirationDate
    ) {
        this.member = member;
        this.food = food;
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
        return food.getId();
    }

    public LocalDate getExpirationDate() {
        return expirationDate;
    }
}
