package com.freshkeep.backend.food.dto;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.StorageLocation;

import java.math.BigDecimal;
import java.time.LocalDate;

public class FoodResponse {

    private Long id;
    private String name;
    private BigDecimal quantity;
    private LocalDate expirationDate;
    private LocalDate purchaseDate;
    private StorageLocation storageLocation;
    private Long categoryId;
    private String categoryName;
    private String expirationStatus;

    public FoodResponse(Food food) {
        this.id = food.getId();
        this.name = food.getName();
        this.quantity = food.getQuantity();
        this.expirationDate = food.getExpirationDate();
        this.purchaseDate = food.getPurchaseDate();
        this.storageLocation = food.getStorageLocation();
        this.categoryId = food.getCategory().getId();
        this.categoryName = food.getCategory().getName();
        this.expirationStatus = calculateExpirationStatus(food.getExpirationDate());
    }

    private String calculateExpirationStatus(LocalDate expirationDate) {
        LocalDate today = LocalDate.now();

        if (expirationDate.isBefore(today)) {
            return "EXPIRED";
        }

        if (!expirationDate.isAfter(today.plusDays(3))) {
            return "EXPIRING_SOON";
        }

        return "NORMAL";
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public LocalDate getExpirationDate() {
        return expirationDate;
    }

    public LocalDate getPurchaseDate() {
        return purchaseDate;
    }

    public StorageLocation getStorageLocation() {
        return storageLocation;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public String getExpirationStatus() {
        return expirationStatus;
    }
}