
package com.freshkeep.backend.shopping;

import jakarta.validation.constraints.NotBlank;

public class ShoppingItemRequest {

    @NotBlank(message = "품목명은 필수입니다.")
    private String name;

    private String reason;

    public ShoppingItemRequest() {
    }

    public String getName() {
        return name;
    }

    public String getReason() {
        return reason;
    }
}
