package com.freshkeep.backend.food;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface FoodRepository extends JpaRepository<Food, Long> {

    List<Food> findByMemberIdAndNameContaining(Long memberId, String name);

    List<Food> findByMemberIdAndCategoryId(Long memberId, Long categoryId);

    List<Food> findByMemberIdAndStorageLocation(
            Long memberId,
            StorageLocation storageLocation
    );

    List<Food> findByMemberIdAndExpirationDateBetween(
            Long memberId,
            LocalDate startDate,
            LocalDate endDate
    );

    List<Food> findByMemberIdAndExpirationDateBefore(
            Long memberId,
            LocalDate date
    );

    List<Food> findByMemberIdOrderByExpirationDateAsc(Long memberId);

    List<Food> findByMemberId(Long memberId);

    java.util.Optional<Food> findByIdAndMemberId(Long id, Long memberId);
}
