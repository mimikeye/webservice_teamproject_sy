
import { useState } from 'react'

function Inventory({ foods, setFoods }) {
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('전체')
    const [sortOrder, setSortOrder] = useState('expiration')
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingFoodId, setEditingFoodId] = useState(null)

    const [formData, setFormData] = useState({
        name: '',
        category: '채소',
        quantity: '',
        expirationDate: '',
        purchaseDate: '',
        storageLocation: '냉장',
    })

    const categories = ['전체', ...new Set(foods.map((food) => food.category))]

    const filteredFoods = foods
        .filter((food) => food.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .filter(
            (food) =>
                selectedCategory === '전체' || food.category === selectedCategory
        )
        .sort((a, b) => {
            if (sortOrder === 'expiration') {
                return a.expirationDate.localeCompare(b.expirationDate)
            }

            if (sortOrder === 'name') {
                return a.name.localeCompare(b.name, 'ko')
            }

            return 0
        })

    const getDaysLeft = (date) => {
        const today = new Date('2026-11-30T00:00:00')
        const expirationDate = new Date(`${date}T00:00:00`)

        return Math.ceil(
            (expirationDate - today) / (1000 * 60 * 60 * 24)
        )
    }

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
        if (days <= 7) return 'warning'
        return 'fresh-label'
    }

    const getFoodIcon = (category) => {
        switch (category) {
            case '채소':
                return '🥬'
            case '과일':
                return '🍎'
            case '육류':
                return '🍗'
            case '유제품':
                return '🥛'
            case '곡류':
                return '🍚'
            default:
                return '🍽️'
        }
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }))
    }

    // 추가 모달 열기
    const handleOpenAddModal = () => {
        setEditingFoodId(null)

        setFormData({
            name: '',
            category: '채소',
            quantity: '',
            expirationDate: '',
            purchaseDate: '',
            storageLocation: '냉장',
        })

        setIsModalOpen(true)
    }

    // 수정 모달 열기
    const handleEditFood = (food) => {
        setEditingFoodId(food.id)

        setFormData({
            name: food.name,
            category: food.category,
            quantity: String(food.quantity),
            expirationDate: food.expirationDate,
            purchaseDate: food.purchaseDate || '',
            storageLocation: food.storageLocation,
        })

        setIsModalOpen(true)
    }

    // 추가 또는 수정
    const handleSubmitFood = (e) => {
        e.preventDefault()

        if (editingFoodId !== null) {
            // 기존 식재료 수정
            setFoods((prev) =>
                prev.map((food) =>
                    food.id === editingFoodId
                        ? {
                            ...food,
                            name: formData.name.trim(),
                            category: formData.category,
                            quantity: Number(formData.quantity),
                            expirationDate: formData.expirationDate,
                            purchaseDate: formData.purchaseDate,
                            storageLocation: formData.storageLocation,
                        }
                        : food
                )
            )
        } else {
            // 새 식재료 추가
            const newFood = {
                id: Date.now(),
                name: formData.name.trim(),
                category: formData.category,
                quantity: Number(formData.quantity),
                expirationDate: formData.expirationDate,
                purchaseDate: formData.purchaseDate,
                storageLocation: formData.storageLocation,
            }

            setFoods((prev) => [...prev, newFood])
        }

        closeModal()
    }

    // 식재료 삭제
    const handleDeleteFood = (food) => {
        const isConfirmed = window.confirm(
            `${food.name}을(를) 삭제하시겠습니까?`
        )

        if (!isConfirmed) return

        setFoods((prev) => prev.filter((item) => item.id !== food.id))
    }

    // 모달 닫기
    const closeModal = () => {
        setIsModalOpen(false)
        setEditingFoodId(null)

        setFormData({
            name: '',
            category: '채소',
            quantity: '',
            expirationDate: '',
            purchaseDate: '',
            storageLocation: '냉장',
        })
    }

    return (
        <div className="inventory">
            <div className="inventory-heading">
                <div>
                    <h1>식재료 관리</h1>
                    <p className="page-description">
                        보유하고 있는 식재료를 관리해보세요.
                    </p>
                </div>

                <button
                    className="add-food-button"
                    onClick={handleOpenAddModal}
                >
                    <span>＋</span>
                    식재료 추가
                </button>
            </div>

            <section className="inventory-panel">
                <div className="inventory-toolbar">
                    <div className="search-box">
                        <span>⌕</span>
                        <input
                            type="text"
                            placeholder="식재료 검색..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                    >
                        {categories.map((category) => (
                            <option key={category} value={category}>
                                {category === '전체' ? '전체 카테고리' : category}
                            </option>
                        ))}
                    </select>

                    <select
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value)}
                    >
                        <option value="expiration">유통기한순</option>
                        <option value="name">이름순</option>
                    </select>
                </div>

                <div className="inventory-table-wrapper">
                    <table className="inventory-table">
                        <thead>
                        <tr>
                            <th>식재료</th>
                            <th>카테고리</th>
                            <th>유통기한</th>
                            <th>수량</th>
                            <th>보관 위치</th>
                            <th>관리</th>
                        </tr>
                        </thead>

                        <tbody>
                        {filteredFoods.map((food) => (
                            <tr key={food.id}>
                                <td>
                                    <div className="table-food">
                                        <div className="table-food-icon">
                                            {getFoodIcon(food.category)}
                                        </div>
                                        <strong>{food.name}</strong>
                                    </div>
                                </td>

                                <td>
                                        <span
                                            className={`category-tag category-${food.category}`}
                                        >
                                            {food.category}
                                        </span>
                                </td>

                                <td>
                                    <div className="expiration-cell">
                                        <span>{food.expirationDate}</span>
                                        <span
                                            className={`expiration-badge ${getExpirationClass(
                                                food.expirationDate
                                            )}`}
                                        >
                                                {getExpirationLabel(
                                                    food.expirationDate
                                                )}
                                            </span>
                                    </div>
                                </td>

                                <td>{food.quantity}</td>

                                <td>{food.storageLocation}</td>

                                <td>
                                    <div className="table-actions">
                                        <button
                                            className="action-button"
                                            title="수정"
                                            onClick={() =>
                                                handleEditFood(food)
                                            }
                                        >
                                            ✎
                                        </button>

                                        <button
                                            className="action-button delete"
                                            title="삭제"
                                            onClick={() =>
                                                handleDeleteFood(food)
                                            }
                                        >
                                            ♲
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>

                    {filteredFoods.length === 0 && (
                        <div className="inventory-empty">
                            검색 결과가 없습니다.
                        </div>
                    )}
                </div>

                <div className="inventory-footer">
                    총 <strong>{filteredFoods.length}</strong>개의 식재료
                </div>
            </section>

            {isModalOpen && (
                <div
                    className="modal-overlay"
                    onClick={closeModal}
                >
                    <div
                        className="food-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <div>
                                <h2>
                                    {editingFoodId !== null
                                        ? '식재료 수정'
                                        : '식재료 추가'}
                                </h2>
                                <p>
                                    {editingFoodId !== null
                                        ? '식재료 정보를 수정해주세요.'
                                        : '새로운 식재료를 등록해주세요.'}
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={closeModal}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmitFood}>
                            <div className="form-group">
                                <label htmlFor="name">식재료명</label>
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    placeholder="식재료 이름을 입력하세요"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="category">카테고리</label>
                                <select
                                    id="category"
                                    name="category"
                                    value={formData.category}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="채소">채소</option>
                                    <option value="과일">과일</option>
                                    <option value="육류">육류</option>
                                    <option value="유제품">유제품</option>
                                    <option value="곡류">곡류</option>
                                    <option value="기타">기타</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="quantity">수량</label>
                                <input
                                    id="quantity"
                                    name="quantity"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    placeholder="수량을 입력하세요"
                                    value={formData.quantity}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="purchaseDate">구매일</label>
                                    <input
                                        id="purchaseDate"
                                        name="purchaseDate"
                                        type="date"
                                        value={formData.purchaseDate}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="expirationDate">
                                        유통기한
                                    </label>
                                    <input
                                        id="expirationDate"
                                        name="expirationDate"
                                        type="date"
                                        value={formData.expirationDate}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="storageLocation">
                                    보관 위치
                                </label>
                                <select
                                    id="storageLocation"
                                    name="storageLocation"
                                    value={formData.storageLocation}
                                    onChange={handleInputChange}
                                >
                                    <option value="냉장">냉장</option>
                                    <option value="냉동">냉동</option>
                                    <option value="실온">실온</option>
                                </select>
                            </div>

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={closeModal}
                                >
                                    취소
                                </button>

                                <button
                                    type="submit"
                                    className="submit-button"
                                >
                                    {editingFoodId !== null
                                        ? '수정 완료'
                                        : '식재료 등록'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Inventory
