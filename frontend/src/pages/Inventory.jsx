
import { useMemo, useState } from 'react';
import {
    Plus,
    Search,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    X,
    ImagePlus,
    Camera,
    FileDown,
} from 'lucide-react';
import './Inventory.css';
import { createPortal } from 'react-dom';

const ITEMS_PER_PAGE = 5;

function Inventory({ foods, setFoods }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('전체');
    const [selectedCategory, setSelectedCategory] = useState('전체');
    const [selectedStorage, setSelectedStorage] = useState('전체');
    const [currentPage, setCurrentPage] = useState(1);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedFood, setSelectedFood] = useState(null);
    const [editingFoodId, setEditingFoodId] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        category: '채소',
        quantity: '',
        expirationDate: '',
        purchaseDate: '',
        storageLocation: '냉장',
    });

    const categories = [
        '전체',
        ...new Set(foods.map((food) => food.category)),
    ];

    const getDaysLeft = (date) => {
        if (!date) return Infinity;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const expirationDate = new Date(`${date}T00:00:00`);

        return Math.ceil(
            (expirationDate - today) / (1000 * 60 * 60 * 24)
        );
    };

    const getStatus = (date) => {
        const days = getDaysLeft(date);

        if (days < 0) {
            return {
                label: `D+${Math.abs(days)}`,
                className: 'expired',
            };
        }

        if (days <= 3) {
            return {
                label: days === 0 ? 'D-Day' : `D-${days}`,
                className: 'urgent',
            };
        }

        if (days <= 7) {
            return {
                label: `D-${days}`,
                className: 'warning',
            };
        }

        return {
            label: '신선',
            className: 'fresh-label',
        };
    };

    const filteredFoods = useMemo(() => {
        return foods
            .filter((food) =>
                food.name.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .filter((food) => {
                if (selectedCategory === '전체') return true;
                return food.category === selectedCategory;
            })
            .filter((food) => {
                if (selectedStorage === '전체') return true;
                return food.storageLocation === selectedStorage;
            })
            .filter((food) => {
                const days = getDaysLeft(food.expirationDate);

                if (selectedStatus === '신선') return days > 7;
                if (selectedStatus === '유통기한 임박') {
                    return days >= 0 && days <= 7;
                }
                if (selectedStatus === '만료') return days < 0;

                return true;
            })
            .sort(
                (a, b) =>
                    new Date(a.expirationDate) - new Date(b.expirationDate)
            );
    }, [
        foods,
        searchTerm,
        selectedCategory,
        selectedStorage,
        selectedStatus,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredFoods.length / ITEMS_PER_PAGE)
    );

    const currentFoods = filteredFoods.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const resetPage = () => setCurrentPage(1);

    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleOpenAddModal = () => {
        setEditingFoodId(null);

        setFormData({
            name: '',
            category: '채소',
            quantity: '',
            expirationDate: '',
            purchaseDate: '',
            storageLocation: '냉장',
        });

        setIsModalOpen(true);
    };

    // 식재료 이름 클릭 시 상세 팝업
    const handleOpenDetail = (food) => {
        setSelectedFood(food);
        setIsDetailOpen(true);
        setOpenMenuId(null);
    };

    // 상세 팝업에서 수정 버튼 클릭 시
    const handleEditFood = (food) => {
        setEditingFoodId(food.id);

        setFormData({
            name: food.name,
            category: food.category,
            quantity: String(food.quantity),
            expirationDate: food.expirationDate,
            purchaseDate: food.purchaseDate || '',
            storageLocation: food.storageLocation || '냉장',
        });

        setIsDetailOpen(false);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingFoodId(null);
    };

    const closeDetail = () => {
        setIsDetailOpen(false);
        setSelectedFood(null);
    };

    const handleSubmitFood = (e) => {
        e.preventDefault();

        const foodData = {
            name: formData.name.trim(),
            category: formData.category,
            quantity: Number(formData.quantity),
            expirationDate: formData.expirationDate,
            purchaseDate: formData.purchaseDate,
            storageLocation: formData.storageLocation,
        };

        if (editingFoodId !== null) {
            setFoods((prev) =>
                prev.map((food) =>
                    food.id === editingFoodId
                        ? { ...food, ...foodData }
                        : food
                )
            );
        } else {
            setFoods((prev) => [
                ...prev,
                {
                    id: Date.now(),
                    ...foodData,
                    unit: '개',
                },
            ]);
        }

        closeModal();
        resetPage();
    };

    const handleDeleteFood = (food) => {
        const confirmed = window.confirm(
            `${food.name}을(를) 삭제하시겠습니까?`
        );

        if (!confirmed) return;

        setFoods((prev) =>
            prev.filter((item) => item.id !== food.id)
        );

        if (selectedFood?.id === food.id) {
            closeDetail();
        }

        setOpenMenuId(null);
    };

    const handleExport = () => {
        setOpenMenuId(null);
        alert('PDF 내보내기 기능은 추후 연결 예정입니다.');
    };

    const formatDate = (date) => {
        if (!date) return '-';
        return date;
    };

    const renderExpirationBadge = (date) => {
        const status = getStatus(date);

        return (
            <span className={`expiration-badge ${status.className}`}>
                {status.label}
            </span>
        );
    };

    return (
        <div className="inventory">

            {/* 페이지 제목 */}
            <div className="inventory-heading">
                <h1>식재료 관리</h1>

                <button
                    className="add-food-button"
                    onClick={handleOpenAddModal}
                >
                    <Plus size={19} />
                    식재료 추가
                </button>
            </div>

            <section className="inventory-content">

                {/* 필터 및 검색 */}
                <div className="inventory-toolbar">
                    <div className="inventory-filters">
                        {['전체', '신선', '유통기한 임박', '만료'].map(
                            (status) => (
                                <button
                                    key={status}
                                    className={`status-filter ${
                                        selectedStatus === status ? 'active' : ''
                                    }`}
                                    onClick={() => {
                                        setSelectedStatus(status);
                                        resetPage();
                                    }}
                                >
                                    {status}
                                </button>
                            )
                        )}
                    </div>

                    <div className="filter-selects">
                        <label className="filter-select">
                            <select
                                value={selectedCategory}
                                onChange={(e) => {
                                    setSelectedCategory(e.target.value);
                                    resetPage();
                                }}
                            >
                                <option value="전체">카테고리 전체</option>
                                {categories
                                    .filter((category) => category !== '전체')
                                    .map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                            </select>
                            <ChevronDown size={17} />
                        </label>

                        <label className="filter-select">
                            <select
                                value={selectedStorage}
                                onChange={(e) => {
                                    setSelectedStorage(e.target.value);
                                    resetPage();
                                }}
                            >
                                <option value="전체">보관 장소 전체</option>
                                <option value="냉장">냉장</option>
                                <option value="냉동">냉동</option>
                                <option value="실온">실온</option>
                            </select>
                            <ChevronDown size={17} />
                        </label>

                        <div className="inventory-search">
                            <Search size={20} />
                            <input
                                type="text"
                                placeholder="식재료 검색"
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    resetPage();
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* 식재료 테이블 */}
                <div className="inventory-table-wrapper">
                    <table className="inventory-table">
                        <thead>
                        <tr>
                            <th>식재료</th>
                            <th>카테고리</th>
                            <th>유통기한</th>
                            <th>수량</th>
                            <th>보관 위치</th>
                            <th aria-label="관리"></th>
                        </tr>
                        </thead>

                        <tbody>
                        {currentFoods.map((food) => (
                            <tr key={food.id}>
                                <td>
                                    <div className="table-food">
                                        <div className="table-food-placeholder" />

                                        <button
                                            className="food-name-button"
                                            onClick={() => handleOpenDetail(food)}
                                        >
                                            {food.name}
                                        </button>
                                    </div>
                                </td>

                                <td>
                                        <span className="category-tag">
                                            {food.category}
                                        </span>
                                </td>

                                <td>
                                    <div className="expiration-cell">
                                            <span>
                                                {formatDate(food.expirationDate)}
                                            </span>
                                        {renderExpirationBadge(food.expirationDate)}
                                    </div>
                                </td>

                                <td>
                                    {food.quantity}
                                    {food.unit ? ` ${food.unit}` : ''}
                                </td>

                                <td>
                                    {food.storageLocation || '-'}
                                </td>

                                <td>
                                    <div className="table-menu">
                                        <button
                                            className="table-menu-button"
                                            aria-label={`${food.name} 관리 메뉴`}
                                            onClick={() =>
                                                setOpenMenuId(
                                                    openMenuId === food.id
                                                        ? null
                                                        : food.id
                                                )
                                            }
                                        >
                                            <MoreVertical size={20} />
                                        </button>

                                        {openMenuId === food.id && (
                                            <div className="table-menu-dropdown">
                                                <button onClick={handleExport}>
                                                    <FileDown size={15} />
                                                    내보내기
                                                </button>

                                                <button
                                                    className="delete-option"
                                                    onClick={() => handleDeleteFood(food)}
                                                >
                                                    삭제하기
                                                </button>
                                            </div>
                                        )}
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

                {/* 페이지네이션 */}
                <div className="inventory-pagination">
                    <button
                        aria-label="이전 페이지"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((page) => page - 1)}
                    >
                        <ChevronLeft size={20} />
                    </button>

                    {Array.from(
                        { length: totalPages },
                        (_, index) => index + 1
                    ).map((page) => (
                        <button
                            key={page}
                            className={currentPage === page ? 'active' : ''}
                            onClick={() => setCurrentPage(page)}
                        >
                            {page}
                        </button>
                    ))}

                    <button
                        aria-label="다음 페이지"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((page) => page + 1)}
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </section>

            {/* ==================================
                식재료 등록 / 수정 팝업
            ================================== */}
            {isModalOpen && createPortal(
                <div className="modal-overlay"
                    onClick={closeModal}
                >
                    <div
                        className="food-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-header">
                            <h2>
                                {editingFoodId !== null
                                    ? '식재료 수정'
                                    : '식재료 등록'}
                            </h2>

                            <button
                                className="modal-close"
                                onClick={closeModal}
                                aria-label="닫기"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitFood}>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="food-name">
                                        이름 *
                                    </label>
                                    <input
                                        id="food-name"
                                        name="name"
                                        type="text"
                                        placeholder="식재료 이름을 입력하세요"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="food-quantity">
                                        수량 *
                                    </label>
                                    <input
                                        id="food-quantity"
                                        name="quantity"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        placeholder="수량"
                                        value={formData.quantity}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="food-purchase-date">
                                        구매 날짜 *
                                    </label>
                                    <input
                                        id="food-purchase-date"
                                        name="purchaseDate"
                                        type="date"
                                        value={formData.purchaseDate}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="food-expiration-date">
                                        유통기한 *
                                    </label>
                                    <input
                                        id="food-expiration-date"
                                        name="expirationDate"
                                        type="date"
                                        value={formData.expirationDate}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="food-category">
                                        카테고리 *
                                    </label>
                                    <select
                                        id="food-category"
                                        name="category"
                                        value={formData.category}
                                        onChange={handleInputChange}
                                    >
                                        <option value="채소">채소</option>
                                        <option value="과일">과일</option>
                                        <option value="육류">육류</option>
                                        <option value="유제품">유제품</option>
                                        <option value="곡류">곡류</option>
                                        <option value="가공식품">가공식품</option>
                                        <option value="냉동식품">냉동식품</option>
                                        <option value="기타">기타</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="food-storage">
                                        보관 장소 *
                                    </label>
                                    <select
                                        id="food-storage"
                                        name="storageLocation"
                                        value={formData.storageLocation}
                                        onChange={handleInputChange}
                                    >
                                        <option value="냉장">냉장</option>
                                        <option value="냉동">냉동</option>
                                        <option value="실온">실온</option>
                                    </select>
                                </div>
                            </div>

                            {/* 사진 첨부 UI - 추후 기능 연결 */}
                            <div className="form-group photo-form-group">
                                <label>
                                    사진 (대표 · 성분표 · 라벨, 여러 장)
                                </label>

                                <div className="photo-upload-preview">
                                    <div className="photo-preview-placeholder">
                                        <ImagePlus size={34} />
                                        <span>사진 미리보기</span>
                                    </div>

                                    <button
                                        type="button"
                                        className="photo-upload-button"
                                        onClick={() =>
                                            alert('사진 첨부 기능은 추후 연결 예정입니다.')
                                        }
                                    >
                                        <Plus size={17} />
                                        사진 추가
                                    </button>
                                </div>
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
                                        : '저장'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* ==================================
                식재료 상세 팝업
            ================================== */}
            {isDetailOpen && selectedFood && createPortal(
                <div className="modal-overlay"
                    onClick={closeDetail}
                >
                    <div
                        className="food-detail-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="detail-close"
                            onClick={closeDetail}
                            aria-label="닫기"
                        >
                            <X size={21} />
                        </button>

                        {/* 대표 사진 미리보기 */}
                        <div className="detail-image-preview">
                            <div className="detail-image-placeholder">
                                <ImagePlus size={55} />
                            </div>

                            <button
                                className="detail-camera-button"
                                onClick={() =>
                                    alert('사진 첨부 기능은 추후 연결 예정입니다.')
                                }
                                aria-label="사진 추가"
                            >
                                <Camera size={22} />
                            </button>
                        </div>

                        {/* 식재료 이름 및 유통기한 */}
                        <div className="detail-title-row">
                            <h2>{selectedFood.name}</h2>
                            {renderExpirationBadge(selectedFood.expirationDate)}
                        </div>

                        {/* 상세 정보 */}
                        <div className="detail-info-list">
                            <div className="detail-info-row">
                                <span>카테고리</span>
                                <strong>{selectedFood.category}</strong>
                            </div>

                            <div className="detail-info-row">
                                <span>유통기한</span>
                                <strong>
                                    {formatDate(selectedFood.expirationDate)}
                                </strong>
                            </div>

                            <div className="detail-info-row">
                                <span>구매날짜</span>
                                <strong>
                                    {formatDate(selectedFood.purchaseDate)}
                                </strong>
                            </div>

                            <div className="detail-info-row">
                                <span>수량</span>
                                <strong>
                                    {selectedFood.quantity}
                                    {selectedFood.unit || '개'}
                                </strong>
                            </div>

                            <div className="detail-info-row">
                                <span>보관 위치</span>
                                <strong>
                                    {selectedFood.storageLocation || '-'}
                                </strong>
                            </div>
                        </div>

                        {/* 수정 버튼 */}
                        <div className="detail-actions">
                            <button
                                className="detail-edit-button"
                                onClick={() => handleEditFood(selectedFood)}
                            >
                                수정하기
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export default Inventory;
