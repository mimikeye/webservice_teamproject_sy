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
    public ResponseEntity<FoodResponse> createFood(@Valid @RequestBody FoodRequest request) {
        FoodResponse response = foodService.createFood(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // 카테고리별, 보관위치별, 유통기한순 정렬
    @GetMapping
    public ResponseEntity<List<FoodResponse>> getAllFoods(@RequestParam(required = false) Long categoryId, @RequestParam(required = false) StorageLocation storageLocation, @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(foodService.getAllFoods(categoryId, storageLocation, sort));
    }

    // 이름 부분 검색: GET /api/foods/search?name=우유
    @GetMapping("/search")
    public ResponseEntity<List<FoodResponse>> searchFoods(@RequestParam String name) {
        return ResponseEntity.ok(foodService.searchFoods(name));
    }

    // 유통기한 임박 조회 (3일 이내): GET /api/foods/expiring
    @GetMapping("/expiring")
    public ResponseEntity<List<FoodResponse>> getExpiringFoods() {
        return ResponseEntity.ok(foodService.getExpiringFoods());
    }

    // 유통기한 만료 조회: GET /api/foods/expired
    @GetMapping("/expired")
    public ResponseEntity<List<FoodResponse>> getExpiredFoods() {
        return ResponseEntity.ok(foodService.getExpiredFoods());
    }

    @GetMapping("/{foodId}")
    public ResponseEntity<FoodResponse> getFood(@PathVariable Long foodId) {
        return ResponseEntity.ok(foodService.getFood(foodId));
    }

    @PutMapping("/{foodId}")
    public ResponseEntity<FoodResponse> updateFood(@PathVariable Long foodId, @Valid @RequestBody FoodRequest request) {
        return ResponseEntity.ok(foodService.updateFood(foodId, request));
    }

    @DeleteMapping("/{foodId}")
    public ResponseEntity<Void> deleteFood(@PathVariable Long foodId) {
        foodService.deleteFood(foodId);

        return ResponseEntity.noContent().build();
    }
}