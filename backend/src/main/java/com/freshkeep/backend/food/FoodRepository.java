package com.freshkeep.backend.food;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface FoodRepository extends JpaRepository<Food, Long> {

    // 1. 이름 부분 검색
    List<Food> findByNameContaining(String name);

    // 2. 카테고리별 검색
    List<Food> findByCategoryId(Long categoryId);

    // 3. 보관 위치별 검색
    List<Food> findByStorageLocation(StorageLocation storageLocation);

    // 4. 유통기한 임박 검색 (오늘 ~ 3일 뒤 사이)
    List<Food> findByExpirationDateBetween(LocalDate startDate, LocalDate endDate);

    // 5. 유통기한 만료 검색 (오늘 이전)
    List<Food> findByExpirationDateBefore(LocalDate date);

    // 6. 유통기한순 오름차순 정렬 조회
    List<Food> findAllByOrderByExpirationDateAsc();
}