package com.freshkeep.backend.shopping;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import com.freshkeep.backend.member.Member;
import com.freshkeep.backend.member.MemberRepository;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ShoppingItemService {

    private final ShoppingItemRepository shoppingItemRepository;
    private final FoodRepository foodRepository;
    private final MemberRepository memberRepository;

    public ShoppingItemService(
            ShoppingItemRepository shoppingItemRepository,
            FoodRepository foodRepository,
            MemberRepository memberRepository
    ) {
        this.shoppingItemRepository = shoppingItemRepository;
        this.foodRepository = foodRepository;
        this.memberRepository = memberRepository;
    }

    public List<ShoppingItemResponse> getAllItems() {
        Long memberId = findCurrentMember().getId();

        return shoppingItemRepository
                .findByMemberIdOrderByPurchasedAscIdDesc(memberId)
                .stream()
                .map(ShoppingItemResponse::from)
                .toList();
    }

    @Transactional
    public ShoppingItemResponse createItem(ShoppingItemRequest request) {
        Member member = findCurrentMember();

        String name = request.getName().trim();

        var existingItem = shoppingItemRepository
                .findFirstByMemberIdAndNameAndPurchasedFalseOrderByIdDesc(
                        member.getId(),
                        name
                );

        if (existingItem.isPresent()) {
            return ShoppingItemResponse.from(existingItem.get());
        }

        String reason = (request.getReason() == null
                || request.getReason().isBlank())
                ? "직접 추가"
                : request.getReason();

        ShoppingItem item = new ShoppingItem(
                name,
                reason,
                false,
                member
        );

        return ShoppingItemResponse.from(
                shoppingItemRepository.save(item)
        );
    }

    @Transactional
    public List<ShoppingItemResponse> addFromExpiringAndExpiredFoods() {
        Member member = findCurrentMember();
        Long memberId = member.getId();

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

        List<ShoppingItemResponse> addedItems = new ArrayList<>();

        for (Food food : expiredFoods) {
            addFoodIfNotExists(
                    food,
                    memberId,
                    member,
                    "유통기한 만료",
                    addedItems
            );
        }

        for (Food food : expiringFoods) {
            addFoodIfNotExists(
                    food,
                    memberId,
                    member,
                    "유통기한 임박 (D-3 이내)",
                    addedItems
            );
        }

        return addedItems;
    }

    private void addFoodIfNotExists(
            Food food,
            Long memberId,
            Member member,
            String reason,
            List<ShoppingItemResponse> addedItems
    ) {
        if (!shoppingItemRepository.existsByMemberIdAndNameAndPurchasedFalse(
                memberId,
                food.getName()
        )) {
            ShoppingItem saved = shoppingItemRepository.save(
                    new ShoppingItem(
                            food.getName(),
                            reason,
                            false,
                            member
                    )
            );

            addedItems.add(ShoppingItemResponse.from(saved));
        }
    }

    @Transactional
    public ShoppingItemResponse togglePurchased(Long id) {
        Long memberId = findCurrentMember().getId();

        ShoppingItem item = shoppingItemRepository
                .findByIdAndMemberId(id, memberId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Shopping item not found: " + id
                        )
                );

        item.togglePurchased();

        return ShoppingItemResponse.from(item);
    }

    @Transactional
    public void deleteItem(Long id) {
        Long memberId = findCurrentMember().getId();

        ShoppingItem item = shoppingItemRepository
                .findByIdAndMemberId(id, memberId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Shopping item not found: " + id
                        )
                );

        shoppingItemRepository.delete(item);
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
