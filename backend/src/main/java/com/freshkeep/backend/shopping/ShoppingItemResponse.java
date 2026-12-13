
package com.freshkeep.backend.shopping;

public class ShoppingItemResponse {

    private Long id;
    private String name;
    private String reason;
    private boolean purchased;

    public ShoppingItemResponse(
            Long id,
            String name,
            String reason,
            boolean purchased
    ) {
        this.id = id;
        this.name = name;
        this.reason = reason;
        this.purchased = purchased;
    }

    public static ShoppingItemResponse from(ShoppingItem item) {
        return new ShoppingItemResponse(
                item.getId(),
                item.getName(),
                item.getReason(),
                item.isPurchased()
        );
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getReason() {
        return reason;
    }

    public boolean isPurchased() {
        return purchased;
    }
}
