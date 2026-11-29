package com.freshkeep.backend.food.dto;

import com.freshkeep.backend.food.StorageLocation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public class FoodRequest {

    @NotBlank
    @Size(max = 100)
    private String name;

    @NotNull
    @Positive
    private BigDecimal quantity;

    @NotNull
    private LocalDate expirationDate;

    @NotNull
    private LocalDate purchaseDate;

    @NotNull
    private StorageLocation storageLocation;

    @NotNull
    private Long categoryId;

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
}