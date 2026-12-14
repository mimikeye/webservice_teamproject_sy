package com.freshkeep.backend.recipe;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {

    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @GetMapping("/recommendations")
    public ResponseEntity<List<RecipeResponse>> getRecommendedRecipes() {
        return ResponseEntity.ok(recipeService.getRecommendedRecipes());
    }
}