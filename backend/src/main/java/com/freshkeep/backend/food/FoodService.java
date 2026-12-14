package com.freshkeep.backend.food;

import com.freshkeep.backend.category.Category;
import com.freshkeep.backend.category.CategoryRepository;
import com.freshkeep.backend.food.dto.FoodRequest;
import com.freshkeep.backend.food.dto.FoodResponse;
import com.freshkeep.backend.member.Member;
import com.freshkeep.backend.member.MemberRepository;
import com.freshkeep.backend.attachment.AttachmentService;
import com.freshkeep.backend.notification.NotificationReadRepository;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.time.LocalDate;

@Service
@Transactional
public class FoodService {

    private final FoodRepository foodRepository;
    private final CategoryRepository categoryRepository;
    private final MemberRepository memberRepository;
    private final AttachmentService attachmentService;
    private final NotificationReadRepository notificationReadRepository;

    public FoodService(
            FoodRepository foodRepository,
            CategoryRepository categoryRepository,
            MemberRepository memberRepository,
            AttachmentService attachmentService,
            NotificationReadRepository notificationReadRepository
    ) {
        this.foodRepository = foodRepository;
        this.categoryRepository = categoryRepository;
        this.memberRepository = memberRepository;
        this.attachmentService = attachmentService;
        this.notificationReadRepository = notificationReadRepository;
    }

    public FoodResponse createFood(FoodRequest request) {
        Category category = findCategory(request.getCategoryId());
        Member member = findCurrentMember();

        Food food = new Food(
                request.getName(),
                request.getQuantity(),
                request.getExpirationDate(),
                request.getPurchaseDate(),
                request.getStorageLocation(),
                category,
                member
        );

        Food savedFood = foodRepository.save(food);

        return new FoodResponse(savedFood);
    }

    @Transactional(readOnly = true)
    public List<FoodResponse> getAllFoods(
            Long categoryId,
            StorageLocation storageLocation,
            String sort
    ) {
        Long memberId = findCurrentMember().getId();

        List<Food> foods;

        if (categoryId != null) {
            foods = foodRepository.findByMemberIdAndCategoryId(
                    memberId, categoryId
            );
        } else if (storageLocation != null) {
            foods = foodRepository.findByMemberIdAndStorageLocation(
                    memberId, storageLocation
            );
        } else if ("expirationDate".equals(sort)) {
            foods = foodRepository.findByMemberIdOrderByExpirationDateAsc(
                    memberId
            );
        } else {
            foods = foodRepository.findByMemberId(memberId);
        }

        return foods.stream()
                .map(FoodResponse::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public FoodResponse getFood(Long foodId) {
        Food food = findFood(foodId);

        return new FoodResponse(food);
    }

    public FoodResponse updateFood(Long foodId, FoodRequest request) {
        Food food = findFood(foodId);
        Category category = findCategory(request.getCategoryId());

        food.update(
                request.getName(),
                request.getQuantity(),
                request.getExpirationDate(),
                request.getPurchaseDate(),
                request.getStorageLocation(),
                category
        );

        return new FoodResponse(food);
    }

    public void deleteFood(Long foodId) {

        Food food = findFood(foodId);

        notificationReadRepository.deleteByFood_Id(foodId);

        attachmentService.deleteAttachmentsByFoodId(foodId);

        foodRepository.delete(food);
    }

    @Transactional(readOnly = true)
    public List<FoodResponse> searchFoods(String name) {
        Long memberId = findCurrentMember().getId();

        return foodRepository.findByMemberIdAndNameContaining(memberId, name)
                .stream()
                .map(FoodResponse::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FoodResponse> getExpiringFoods() {
        Long memberId = findCurrentMember().getId();
        LocalDate today = LocalDate.now();

        return foodRepository.findByMemberIdAndExpirationDateBetween(
                        memberId, today, today.plusDays(3))
                .stream()
                .map(FoodResponse::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FoodResponse> getExpiredFoods() {
        Long memberId = findCurrentMember().getId();
        LocalDate today = LocalDate.now();

        return foodRepository.findByMemberIdAndExpirationDateBefore(
                        memberId, today)
                .stream()
                .map(FoodResponse::new)
                .toList();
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

    private Food findFood(Long foodId) {
        Long memberId = findCurrentMember().getId();

        return foodRepository.findByIdAndMemberId(foodId, memberId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Food not found: " + foodId
                        )
                );
    }

    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Category not found: " + categoryId
                        )
                );
    }
}
