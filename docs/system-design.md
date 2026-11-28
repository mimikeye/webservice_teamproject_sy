# FreshKeep — 시스템 설계서

## 1. 프로젝트 개요
- **프로젝트명:** FreshKeep
- **서비스 목적:** 냉장고 식재료 및 유통기한 관리
- **핵심 사용자:** 냉장고 식재료를 체계적으로 관리하려는 사용자
- **MVP 기능:** 식재료 CRUD, 카테고리별 관리, 유통기한 임박·만료 확인
- **확장 기능:** 유통기한 임박 알림, 보유 식재료 기반 레시피 추천

## 2. System Architecture (전체 시스템 구성도)
```mermaid
flowchart LR
    User([사용자 브라우저]) <-->|HTTP / JSON| Frontend[Frontend: React + Vercel]
    Frontend <-->|REST API /api/*| Backend[Backend: Spring Boot + Render]
    Backend <-->|Spring Data JPA| DB[(Database: MariaDB)]
```

## 3. Database Design (ERD)
```mermaid
erDiagram
    CATEGORIES ||--o{ FOODS : "1:N 포함"
    CATEGORIES {
        bigint id PK "분류 ID"
        varchar(50) name "분류명"
    }
    FOODS {
        bigint id PK "식재료 ID"
        varchar(100) name "식재료 이름"
        decimal(10,2) quantity "수량"
        varchar(20) unit "단위 (개, g, ml 등)"
        date expiration_date "유통기한"
        date purchase_date "구매일"
        varchar(30) storage_location "보관 위치 (REFRIGERATED, FROZEN, ROOM_TEMPERATURE)"
        varchar(500) memo "메모"
        bigint category_id FK "카테고리 ID"
    }
```

## 4. User Flow (사용자 동작 흐름)

### ① 식재료 등록 흐름
```mermaid
sequenceDiagram
    actor User as 사용자
    participant UI as React 등록 화면
    participant API as Spring Boot API
    participant DB as MariaDB

    User->>UI: 식재료 정보 입력 후 [등록] 클릭
    UI->>API: POST /api/foods (FoodCreateRequest JSON)
    API->>API: 입력값 검증(@Valid) 및 categoryId 확인
    API->>DB: INSERT INTO foods (...)
    DB-->>API: 저장된 Food 반환
    API->>API: 오늘 날짜 기준 expirationStatus 계산
    API-->>UI: 201 Created (FoodResponse JSON)
    UI-->>User: 식재료 목록에 새 항목 표시
```

### ② 유통기한 임박 식재료 조회 흐름
```mermaid
sequenceDiagram
    actor User as 사용자
    participant UI as React 대시보드
    participant API as Spring Boot API
    participant DB as MariaDB

    User->>UI: 대시보드 접속 또는 [임박 식재료] 클릭
    UI->>API: GET /api/foods/expiring
    API->>DB: SELECT * FROM foods WHERE expiration_date BETWEEN 오늘 AND 오늘+3일
    DB-->>API: 임박 식재료 목록 반환
    API-->>UI: 200 OK (List<FoodResponse> JSON)
    UI-->>User: 임박 식재료 카드 강조 표시
```

