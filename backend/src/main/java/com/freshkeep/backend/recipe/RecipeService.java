package com.freshkeep.backend.recipe;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import com.freshkeep.backend.member.Member;
import com.freshkeep.backend.member.MemberRepository;

import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class RecipeService {

    private final RecipeRepository recipeRepository;
    private final FoodRepository foodRepository;
    private final MemberRepository memberRepository;

    public RecipeService(
            RecipeRepository recipeRepository,
            FoodRepository foodRepository,
            MemberRepository memberRepository
    ) {
        this.recipeRepository = recipeRepository;
        this.foodRepository = foodRepository;
        this.memberRepository = memberRepository;
    }

    @PostConstruct
    @Transactional
    public void initDefaultRecipes() {
        if (recipeRepository.count() == 0) {
            recipeRepository.saveAll(List.of(
                    new Recipe("초간단 우유 계란찜", "유통기한 임박한 우유와 계란으로 5분 만에 만드는 부드러운 자취 반찬", 10, "우유,계란,대파"),
                    new Recipe("삼겹살 김치볶음밥", "남은 삼겹살과 김치를 한 팬에 볶아내는 자취생 1순위 한 그릇 요리", 15, "삼겹살,김치,계란,양파"),
                    new Recipe("양파 달걀 덮밥", "냉장고 기본 재료인 양파와 계란만으로 만드는 초간단 덮밥", 10, "양파,계란,간장"),
                    new Recipe("두부 김치 제육볶음", "단백질 가득한 두부와 삼겹살, 김치를 곁들인 든든한 자취 저녁", 20, "두부,삼겹살,김치,양파"),
                    new Recipe("크림 리조또", "남은 우유와 양파, 버섯을 활용한 고소한 원팬 리조또", 15, "우유,양파,버섯,치즈")
            ));
        }
    }

    public List<RecipeResponse> getRecommendedRecipes() {
        Long memberId = findCurrentMember().getId();

        LocalDate today = LocalDate.now();
        LocalDate threeDaysLater = today.plusDays(3);

        List<Food> allFoods = foodRepository.findByMemberId(memberId);

        List<Food> expiringFoods =
                foodRepository.findByMemberIdAndExpirationDateBetween(
                        memberId, today, threeDaysLater
                );

        return recipeRepository.findAll().stream()
                .map(recipe -> matchRecipeWithFoods(recipe, allFoods, expiringFoods))
                .sorted(Comparator
                        .comparing(RecipeResponse::isUsesExpiringFood).reversed()
                        .thenComparing(RecipeResponse::getMatchPercentage, Comparator.reverseOrder()))
                .toList();
    }

    private RecipeResponse matchRecipeWithFoods(
            Recipe recipe,
            List<Food> allFoods,
            List<Food> expiringFoods
    ) {
        List<String> required = recipe.getIngredientList();
        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        for (String ingredient : required) {
            boolean hasIngredient = allFoods.stream()
                    .anyMatch(food ->
                            food.getName().contains(ingredient)
                                    || ingredient.contains(food.getName())
                    );

            if (hasIngredient) {
                matched.add(ingredient);
            } else {
                missing.add(ingredient);
            }
        }

        int matchPercentage = required.isEmpty()
                ? 0
                : (int) Math.round((matched.size() * 100.0) / required.size());

        boolean usesExpiring = required.stream().anyMatch(ingredient ->
                expiringFoods.stream().anyMatch(food ->
                        food.getName().contains(ingredient)
                                || ingredient.contains(food.getName())
                )
        );

        return new RecipeResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getDescription(),
                recipe.getCookingTimeMinutes(),
                required,
                matched,
                missing,
                matchPercentage,
                usesExpiring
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