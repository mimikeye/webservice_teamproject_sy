
function Dashboard({ foods }) {
    const today = '2026-11-30'

    const getDaysLeft = (date) => {
        const todayDate = new Date(`${today}T00:00:00`)
        const expirationDate = new Date(`${date}T00:00:00`)

        return Math.ceil(
            (expirationDate - todayDate) / (1000 * 60 * 60 * 24)
        )
    }

    const expiredFoods = foods.filter(
        (food) => getDaysLeft(food.expirationDate) < 0
    )

    const expiringFoods = foods.filter((food) => {
        const days = getDaysLeft(food.expirationDate)
        return days >= 0 && days <= 7
    })

    const freshFoods = foods.filter(
        (food) => getDaysLeft(food.expirationDate) > 7
    )

    const categories = [...new Set(foods.map((food) => food.category))]

    const categoryData = categories.map((category) => ({
        name: category,
        count: foods.filter((food) => food.category === category).length,
    }))

    const getExpirationLabel = (date) => {
        const days = getDaysLeft(date)

        if (days < 0) return `D+${Math.abs(days)}`
        if (days === 0) return 'D-day'
        return `D-${days}`
    }

    const getExpirationClass = (date) => {
        const days = getDaysLeft(date)

        if (days < 0) return 'expired'
        if (days <= 3) return 'urgent'
        return 'warning'
    }

    const sortedExpiringFoods = [...foods]
        .filter((food) => getDaysLeft(food.expirationDate) <= 7)
        .sort(
            (a, b) =>
                new Date(a.expirationDate) - new Date(b.expirationDate)
        )

    return (
        <div className="dashboard">
            <div className="dashboard-heading">
                <div>
                    <h1>안녕하세요!</h1>
                    <p>우리 집 식재료를 확인해볼까요?</p>
                </div>
                <span className="today-date">2026. 11. 30.</span>
            </div>

            <div className="stats-grid">
                <div className="stat-card total">
                    <div className="stat-icon">▣</div>
                    <div className="stat-info">
                        <span>전체 식재료</span>
                        <strong>{foods.length}개</strong>
                    </div>
                </div>

                <div className="stat-card expired">
                    <div className="stat-icon">◷</div>
                    <div className="stat-info">
                        <span>만료된 식재료</span>
                        <strong>{expiredFoods.length}개</strong>
                    </div>
                </div>

                <div className="stat-card expiring">
                    <div className="stat-icon">△</div>
                    <div className="stat-info">
                        <span>만료 임박 (7일 이내)</span>
                        <strong>{expiringFoods.length}개</strong>
                    </div>
                </div>

                <div className="stat-card fresh">
                    <div className="stat-icon">♧</div>
                    <div className="stat-info">
                        <span>신선한 식재료</span>
                        <strong>{freshFoods.length}개</strong>
                    </div>
                </div>
            </div>

            <div className="dashboard-grid">
                <section className="dashboard-panel expiring-panel">
                    <div className="panel-header">
                        <h2>유통기한 관리</h2>
                        <span className="panel-subtitle">7일 이내</span>
                    </div>

                    <div className="food-list">
                        {sortedExpiringFoods.map((food) => (
                            <div className="dashboard-food-item" key={food.id}>
                                <div className="food-item-info">
                                    <div className="food-item-icon">
                                        {food.category === '채소'
                                            ? '🥬'
                                            : food.category === '과일'
                                                ? '🍎'
                                                : food.category === '육류'
                                                    ? '🍗'
                                                    : food.category === '유제품'
                                                        ? '🥛'
                                                        : '🍚'}
                                    </div>

                                    <div className="food-item-name">
                                        <strong>{food.name}</strong>
                                        <span>
                      {food.quantity}{food.unit}
                    </span>
                                    </div>
                                </div>

                                <span
                                    className={`expiration-badge ${getExpirationClass(
                                        food.expirationDate
                                    )}`}
                                >
                  {getExpirationLabel(food.expirationDate)}
                </span>
                            </div>
                        ))}

                        {sortedExpiringFoods.length === 0 && (
                            <p className="empty-message">
                                유통기한이 임박한 식재료가 없습니다.
                            </p>
                        )}
                    </div>
                </section>

                <section className="dashboard-panel category-panel">
                    <div className="panel-header">
                        <h2>카테고리별 보유 현황</h2>
                    </div>

                    <div className="category-list">
                        {categoryData.map((category, index) => (
                            <div className="category-item" key={category.name}>
                                <div className="category-item-left">
                                    <span className={`category-dot dot-${index % 6}`} />
                                    <span>{category.name}</span>
                                </div>
                                <strong>{category.count}개</strong>
                            </div>
                        ))}
                    </div>

                    <div className="category-total">
                        <span>전체 보유 식재료</span>
                        <strong>{foods.length}개</strong>
                    </div>
                </section>
            </div>
        </div>
    )
}

export default Dashboard
