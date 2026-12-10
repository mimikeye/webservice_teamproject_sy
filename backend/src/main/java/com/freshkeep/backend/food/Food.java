package com.freshkeep.backend.food;

import com.freshkeep.backend.category.Category;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import com.freshkeep.backend.member.Member;

@Entity
@Table(name = "foods")
public class Food {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal quantity;

    @Column(nullable = false)
    private LocalDate expirationDate;

    @Column(nullable = false)
    private LocalDate purchaseDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StorageLocation storageLocation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    protected Food() {
    }

    public Food(String name, BigDecimal quantity,
                LocalDate expirationDate, LocalDate purchaseDate,
                StorageLocation storageLocation, Category category,
                Member member) {
        this.name = name;
        this.quantity = quantity;
        this.expirationDate = expirationDate;
        this.purchaseDate = purchaseDate;
        this.storageLocation = storageLocation;
        this.category = category;
        this.member = member;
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

    public Category getCategory() {
        return category;
    }

    public Member getMember() {return member;}

    public void update(String name, BigDecimal quantity,
                       LocalDate expirationDate, LocalDate purchaseDate,
                       StorageLocation storageLocation, Category category) {
        this.name = name;
        this.quantity = quantity;
        this.expirationDate = expirationDate;
        this.purchaseDate = purchaseDate;
        this.storageLocation = storageLocation;
        this.category = category;
    }
}
