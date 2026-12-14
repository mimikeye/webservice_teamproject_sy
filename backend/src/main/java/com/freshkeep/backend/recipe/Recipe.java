package com.freshkeep.backend.recipe;

import jakarta.persistence.*;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "recipes")
public class Recipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;             // 요리명 (예: 크림 파스타, 김치볶음밥)

    @Column(nullable = false)
    private String description;      // 간단한 레시피 설명

    @Column(nullable = false)
    private int cookingTimeMinutes;  // 조리 시간 (분)

    @Column(nullable = false)
    private String ingredientsCsv;   // 필요 재료 쉼표 구분 문자열 (예: "우유,양파,삼겹살")

    protected Recipe() {
    }

    public Recipe(String name, String description, int cookingTimeMinutes, String ingredientsCsv) {
        this.name = name;
        this.description = description;
        this.cookingTimeMinutes = cookingTimeMinutes;
        this.ingredientsCsv = ingredientsCsv;
    }

    public List<String> getIngredientList() {
        return Arrays.stream(ingredientsCsv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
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

    public String getIngredientsCsv() {
        return ingredientsCsv;
    }
}