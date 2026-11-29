package com.freshkeep.backend.food;

import com.freshkeep.backend.food.dto.FoodRequest;
import com.freshkeep.backend.food.dto.FoodResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/foods")
public class FoodController {

    private final FoodService foodService;

    public FoodController(FoodService foodService) {
        this.foodService = foodService;
    }

    @PostMapping
    public ResponseEntity<FoodResponse> createFood(
            @Valid @RequestBody FoodRequest request) {
        FoodResponse response = foodService.createFood(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<FoodResponse>> getAllFoods() {
        return ResponseEntity.ok(foodService.getAllFoods());
    }

    @GetMapping("/{foodId}")
    public ResponseEntity<FoodResponse> getFood(
            @PathVariable Long foodId) {
        return ResponseEntity.ok(foodService.getFood(foodId));
    }

    @PutMapping("/{foodId}")
    public ResponseEntity<FoodResponse> updateFood(
            @PathVariable Long foodId,
            @Valid @RequestBody FoodRequest request) {
        return ResponseEntity.ok(foodService.updateFood(foodId, request));
    }

    @DeleteMapping("/{foodId}")
    public ResponseEntity<Void> deleteFood(
            @PathVariable Long foodId) {
        foodService.deleteFood(foodId);

        return ResponseEntity.noContent().build();
    }
}