package com.freshkeep.backend.notification;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import com.freshkeep.backend.member.Member;
import com.freshkeep.backend.member.MemberRepository;
import com.freshkeep.backend.notification.NotificationResponse.NotificationItem;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class NotificationService {

    private final FoodRepository foodRepository;
    private final MemberRepository memberRepository;
    private final NotificationReadRepository notificationReadRepository;

    public NotificationService(
            FoodRepository foodRepository,
            MemberRepository memberRepository,
            NotificationReadRepository notificationReadRepository
    ) {
        this.foodRepository = foodRepository;
        this.memberRepository = memberRepository;
        this.notificationReadRepository = notificationReadRepository;
    }

    public NotificationResponse getExpirationNotifications() {

        Long memberId = findCurrentMember().getId();

        LocalDate today = LocalDate.now();
        LocalDate threeDaysLater = today.plusDays(3);

        List<Food> expiredFoods =
                foodRepository.findByMemberIdAndExpirationDateBefore(
                        memberId, today
                );

        List<Food> expiringFoods =
                foodRepository.findByMemberIdAndExpirationDateBetween(
                        memberId, today, threeDaysLater
                );

        List<NotificationItem> items = new ArrayList<>();

        for (Food food : expiredFoods) {

            long daysPassed = ChronoUnit.DAYS.between(
                    food.getExpirationDate(), today
            );

            String message = food.getName()
                    + "의 유통기한이 "
                    + daysPassed
                    + "일 지났습니다.";

            items.add(createNotificationItem(
                    memberId,
                    food,
                    -daysPassed,
                    "EXPIRED",
                    message
            ));
        }

        for (Food food : expiringFoods) {

            long dDay = ChronoUnit.DAYS.between(
                    today, food.getExpirationDate()
            );

            String message = (dDay == 0)
                    ? food.getName() + "의 유통기한이 오늘까지입니다!"
                    : food.getName() + "의 유통기한이 "
                    + dDay + "일 남았습니다.";

            items.add(createNotificationItem(
                    memberId,
                    food,
                    dDay,
                    "EXPIRING_SOON",
                    message
            ));
        }

        int unreadCount = (int) items.stream()
                .filter(item -> !item.isRead())
                .count();

        return new NotificationResponse(
                items.size(),
                expiredFoods.size(),
                expiringFoods.size(),
                unreadCount,
                items
        );
    }

    private NotificationItem createNotificationItem(
            Long memberId,
            Food food,
            long dDay,
            String status,
            String message
    ) {

        boolean isRead = notificationReadRepository
                .findByMember_IdAndFood_IdAndExpirationDate(
                        memberId,
                        food.getId(),
                        food.getExpirationDate()
                )
                .map(NotificationRead::isRead)
                .orElse(false);

        return new NotificationItem(
                food.getId(),
                food.getName(),
                food.getExpirationDate(),
                dDay,
                status,
                message,
                isRead
        );
    }

    @Transactional
    public void markAsRead(Long foodId, LocalDate expirationDate) {

        Member member = findCurrentMember();
        Long memberId = member.getId();

        Food food = findFood(foodId, memberId);

        if (!food.getExpirationDate().equals(expirationDate)) {
            throw new IllegalArgumentException(
                    "유통기한 정보가 일치하지 않습니다."
            );
        }

        NotificationRead notificationRead =
                notificationReadRepository
                        .findByMember_IdAndFood_IdAndExpirationDate(
                                memberId,
                                foodId,
                                expirationDate
                        )
                        .orElseGet(() ->
                                new NotificationRead(
                                        member,
                                        food,
                                        expirationDate
                                )
                        );

        notificationRead.markAsRead();

        notificationReadRepository.save(notificationRead);
    }

    @Transactional
    public void markAllAsRead() {

        NotificationResponse response = getExpirationNotifications();

        for (NotificationItem item : response.getNotifications()) {

            if (!item.isRead()) {
                markAsRead(
                        item.getFoodId(),
                        item.getExpirationDate()
                );
            }
        }
    }

    private Food findFood(Long foodId, Long memberId) {

        return foodRepository.findByIdAndMemberId(foodId, memberId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Food not found: " + foodId
                        )
                );
    }

    private Member findCurrentMember() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String username = authentication.getName();

        return memberRepository.findByUsername(username)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Member not found: " + username
                        )
                );
    }
}
