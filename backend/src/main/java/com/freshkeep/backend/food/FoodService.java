package com.freshkeep.backend.food;

import com.freshkeep.backend.category.Category;
import com.freshkeep.backend.category.CategoryRepository;
import com.freshkeep.backend.food.dto.FoodRequest;
import com.freshkeep.backend.food.dto.FoodResponse;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class FoodService {

    private final FoodRepository foodRepository;
    private final CategoryRepository categoryRepository;

    public FoodService(FoodRepository foodRepository,
                       CategoryRepository categoryRepository) {
        this.foodRepository = foodRepository;
        this.categoryRepository = categoryRepository;
    }

    public FoodResponse createFood(FoodRequest request) {
        Category category = findCategory(request.getCategoryId());

        Food food = new Food(
                request.getName(),
                request.getQuantity(),
                request.getExpirationDate(),
                request.getPurchaseDate(),
                request.getStorageLocation(),
                category
        );

        Food savedFood = foodRepository.save(food);

        return new FoodResponse(savedFood);
    }

    @Transactional(readOnly = true)
    public List<FoodResponse> getAllFoods() {
        return foodRepository.findAll()
                .stream()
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

        foodRepository.delete(food);
    }

    private Food findFood(Long foodId) {
        return foodRepository.findById(foodId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Food not found: " + foodId));
    }

    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Category not found: " + categoryId));
    }
}