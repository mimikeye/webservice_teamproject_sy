
package com.freshkeep.backend.shopping;

import com.freshkeep.backend.member.Member;
import jakarta.persistence.*;

@Entity
@Table(name = "shopping_items")
public class ShoppingItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String reason;

    @Column(nullable = false)
    private boolean purchased;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    protected ShoppingItem() {
    }

    public ShoppingItem(
            String name,
            String reason,
            boolean purchased,
            Member member
    ) {
        this.name = name;
        this.reason = reason;
        this.purchased = purchased;
        this.member = member;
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

    public Member getMember() {
        return member;
    }

    public void togglePurchased() {
        this.purchased = !this.purchased;
    }

    public void update(String name, String reason) {
        this.name = name;
        this.reason = reason;
    }
}
