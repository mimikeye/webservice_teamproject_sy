package com.freshkeep.backend.shopping;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/shopping-items")
public class ShoppingItemController {

    private final ShoppingItemService shoppingItemService;

    public ShoppingItemController(ShoppingItemService shoppingItemService) {
        this.shoppingItemService = shoppingItemService;
    }

    @GetMapping
    public ResponseEntity<List<ShoppingItemResponse>> getAllItems() {
        return ResponseEntity.ok(shoppingItemService.getAllItems());
    }

    @PostMapping
    public ResponseEntity<ShoppingItemResponse> createItem(@Valid @RequestBody ShoppingItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(shoppingItemService.createItem(request));
    }

    @PostMapping("/from-expiring")
    public ResponseEntity<List<ShoppingItemResponse>> addFromExpiringFoods() {
        return ResponseEntity.status(HttpStatus.CREATED).body(shoppingItemService.addFromExpiringAndExpiredFoods());
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ShoppingItemResponse> togglePurchased(@PathVariable Long id) {
        return ResponseEntity.ok(shoppingItemService.togglePurchased(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        shoppingItemService.deleteItem(id);
        return ResponseEntity.noContent().build();
    }
}