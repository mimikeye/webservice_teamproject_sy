package com.freshkeep.backend.shopping;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShoppingItemRepository
        extends JpaRepository<ShoppingItem, Long> {

    List<ShoppingItem> findByMemberIdOrderByPurchasedAscIdDesc(Long memberId);

    boolean existsByMemberIdAndNameAndPurchasedFalse(
            Long memberId,
            String name
    );

    Optional<ShoppingItem> findFirstByMemberIdAndNameAndPurchasedFalseOrderByIdDesc(
            Long memberId,
            String name
    );

    Optional<ShoppingItem> findByIdAndMemberId(
            Long id,
            Long memberId
    );
}
