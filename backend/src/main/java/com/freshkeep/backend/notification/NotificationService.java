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

    public NotificationService(
            FoodRepository foodRepository,
            MemberRepository memberRepository
    ) {
        this.foodRepository = foodRepository;
        this.memberRepository = memberRepository;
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

            items.add(new NotificationItem(
                    food.getId(),
                    food.getName(),
                    food.getExpirationDate(),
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
                    : food.getName() + "의 유통기한이 " + dDay + "일 남았습니다.";

            items.add(new NotificationItem(
                    food.getId(),
                    food.getName(),
                    food.getExpirationDate(),
                    dDay,
                    "EXPIRING_SOON",
                    message
            ));
        }

        return new NotificationResponse(
                items.size(),
                expiredFoods.size(),
                expiringFoods.size(),
                items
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