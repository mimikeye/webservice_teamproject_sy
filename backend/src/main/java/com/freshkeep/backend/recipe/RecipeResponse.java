package com.freshkeep.backend.recipe;

import java.util.List;

public class RecipeResponse {

    private Long id;
    private String name;
    private String description;
    private int cookingTimeMinutes;
    private List<String> requiredIngredients;
    private List<String> matchedIngredients;
    private List<String> missingIngredients;
    private int matchPercentage;
    private boolean usesExpiringFood;

    public RecipeResponse(
            Long id,
            String name,
            String description,
            int cookingTimeMinutes,
            List<String> requiredIngredients,
            List<String> matchedIngredients,
            List<String> missingIngredients,
            int matchPercentage,
            boolean usesExpiringFood
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.cookingTimeMinutes = cookingTimeMinutes;
        this.requiredIngredients = requiredIngredients;
        this.matchedIngredients = matchedIngredients;
        this.missingIngredients = missingIngredients;
        this.matchPercentage = matchPercentage;
        this.usesExpiringFood = usesExpiringFood;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public int getCookingTimeMinutes() {
        return cookingTimeMinutes;
    }

    public List<String> getRequiredIngredients() {
        return requiredIngredients;
    }

    public List<String> getMatchedIngredients() {
        return matchedIngredients;
    }

    public List<String> getMissingIngredients() {
        return missingIngredients;
    }

    public int getMatchPercentage() {
        return matchPercentage;
    }

    public boolean isUsesExpiringFood() {
        return usesExpiringFood;
    }
}