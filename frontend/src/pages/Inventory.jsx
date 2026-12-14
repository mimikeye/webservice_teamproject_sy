import { useEffect, useMemo, useState } from 'react';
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
import { createPortal } from 'react-dom';
import './Inventory.css';

const API_BASE_URL = 'http://localhost:8080';
const ITEMS_PER_PAGE = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

const STORAGE_LABELS = {
    REFRIGERATED: '냉장',
    FROZEN: '냉동',
    ROOM_TEMPERATURE: '실온',
};

function Inventory({ foods, setFoods, categories = [] }) {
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
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [foodPhotos, setFoodPhotos] = useState({});
    const [selectedPhoto, setSelectedPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [existingPhoto, setExistingPhoto] = useState(null);
    const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        categoryId: categories[0]?.id ? String(categories[0].id) : '',
        quantity: '',
        expirationDate: '',
        purchaseDate: '',
        storageLocation: 'REFRIGERATED',
    });

    // 사진 파일 URL 정리
    useEffect(() => {
        return () => {
            Object.values(foodPhotos).forEach((photo) => {
                if (photo?.objectUrl) {
                    URL.revokeObjectURL(photo.objectUrl);
                }
            });
        };
    }, [foodPhotos]);

    // 식재료별 첨부파일 조회
    useEffect(() => {
        let cancelled = false;

        const loadPhotos = async () => {
            const results = await Promise.all(
                foods.map(async (food) => {
                    try {
                        const response = await fetch(
                            `${API_BASE_URL}/api/foods/${food.id}/attachments`,
                            { credentials: 'include' }
                        );

                        if (!response.ok) return [food.id, null];

                        const attachments = await response.json();
                        const image = attachments.find((item) =>
                            item.contentType?.startsWith('image/')
                        );

                        if (!image) return [food.id, null];

                        const imageResponse = await fetch(
                            `${API_BASE_URL}${image.imageUrl}`,
                            { credentials: 'include' }
                        );

                        if (!imageResponse.ok) return [food.id, null];

                        const blob = await imageResponse.blob();
                        const objectUrl = URL.createObjectURL(blob);

                        return [
                            food.id,
                            { ...image, objectUrl },
                        ];
                    } catch (error) {
                        console.error(
                            `${food.name} 사진 조회 오류:`,
                            error
                        );
                        return [food.id, null];
                    }
                })
            );

            if (cancelled) {
                results.forEach(([, photo]) => {
                    if (photo?.objectUrl) {
                        URL.revokeObjectURL(photo.objectUrl);
                    }
                });
                return;
            }

            setFoodPhotos((previous) => {
                Object.values(previous).forEach((photo) => {
                    if (photo?.objectUrl) {
                        URL.revokeObjectURL(photo.objectUrl);
                    }
                });

                return Object.fromEntries(results);
            });
        };

        if (foods.length > 0) {
            loadPhotos();
        } else {
            setFoodPhotos((previous) => {
                Object.values(previous).forEach((photo) => {
                    if (photo?.objectUrl) {
                        URL.revokeObjectURL(photo.objectUrl);
                    }
                });
                return {};
            });
        }

        return () => {
            cancelled = true;
        };
    }, [foods]);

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
                (food.name || '')
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase())
            )
            .filter((food) => {
                if (selectedCategory === '전체') return true;
                return String(food.categoryId) === selectedCategory;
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
                    new Date(a.expirationDate) -
                    new Date(b.expirationDate)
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

    const clearPhotoSelection = () => {
        if (photoPreview) {
            URL.revokeObjectURL(photoPreview);
        }

        setSelectedPhoto(null);
        setPhotoPreview('');
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!ALLOWED_TYPES.includes(file.type)) {
            alert('JPG 또는 PNG 파일만 첨부할 수 있습니다.');
            e.target.value = '';
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            alert('사진 크기는 10MB 이하만 가능합니다.');
            e.target.value = '';
            return;
        }

        clearPhotoSelection();

        const previewUrl = URL.createObjectURL(file);

        setSelectedPhoto(file);
        setPhotoPreview(previewUrl);
        setRemoveExistingPhoto(false);

        e.target.value = '';
    };

    const handleRemovePhoto = () => {
        clearPhotoSelection();

        if (existingPhoto) {
            setRemoveExistingPhoto(true);
        }
    };

    const handleOpenAddModal = () => {
        clearPhotoSelection();

        setEditingFoodId(null);
        setExistingPhoto(null);
        setRemoveExistingPhoto(false);

        setFormData({
            name: '',
            categoryId: categories[0]?.id
                ? String(categories[0].id)
                : '',
            quantity: '',
            expirationDate: '',
            purchaseDate: '',
            storageLocation: 'REFRIGERATED',
        });

        setIsModalOpen(true);
    };

    const handleOpenDetail = (food) => {
        setSelectedFood(food);
        setIsDetailOpen(true);
        setOpenMenuId(null);
    };

    const handleEditFood = (food) => {
        clearPhotoSelection();

        setEditingFoodId(food.id);
        setExistingPhoto(foodPhotos[food.id] || null);
        setRemoveExistingPhoto(false);

        setFormData({
            name: food.name || '',
            categoryId: String(food.categoryId ?? ''),
            quantity: String(food.quantity ?? ''),
            expirationDate: food.expirationDate || '',
            purchaseDate: food.purchaseDate || '',
            storageLocation:
                food.storageLocation || 'REFRIGERATED',
        });

        setIsDetailOpen(false);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        if (isSubmitting) return;

        clearPhotoSelection();

        setIsModalOpen(false);
        setEditingFoodId(null);
        setExistingPhoto(null);
        setRemoveExistingPhoto(false);
    };

    const closeDetail = () => {
        setIsDetailOpen(false);
        setSelectedFood(null);
    };

    // 사진 업로드
    const uploadFoodPhoto = async (foodId, file) => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(
            `${API_BASE_URL}/api/foods/${foodId}/attachments`,
            {
                method: 'POST',
                credentials: 'include',
                body: formData,
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                errorText || '사진 업로드에 실패했습니다.'
            );
        }

        return response.text();
    };

    // 사진 삭제
    const deleteFoodPhoto = async (foodId, attachmentId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/foods/${foodId}/attachments/${attachmentId}`,
            {
                method: 'DELETE',
                credentials: 'include',
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                errorText || '사진 삭제에 실패했습니다.'
            );
        }
    };

    const refreshFoodPhoto = async (foodId) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/foods/${foodId}/attachments`,
                { credentials: 'include' }
            );

            if (!response.ok) {
                throw new Error('사진 정보를 불러오지 못했습니다.');
            }

            const attachments = await response.json();
            const image = attachments.find((item) =>
                item.contentType?.startsWith('image/')
            );

            if (!image) {
                setFoodPhotos((previous) => {
                    const next = { ...previous };

                    if (next[foodId]?.objectUrl) {
                        URL.revokeObjectURL(next[foodId].objectUrl);
                    }

                    delete next[foodId];
                    return next;
                });

                return;
            }

            const imageResponse = await fetch(
                `${API_BASE_URL}${image.imageUrl}`,
                { credentials: 'include' }
            );

            if (!imageResponse.ok) {
                throw new Error('사진 파일을 불러오지 못했습니다.');
            }

            const blob = await imageResponse.blob();
            const objectUrl = URL.createObjectURL(blob);

            setFoodPhotos((previous) => {
                if (previous[foodId]?.objectUrl) {
                    URL.revokeObjectURL(previous[foodId].objectUrl);
                }

                return {
                    ...previous,
                    [foodId]: {
                        ...image,
                        objectUrl,
                    },
                };
            });
        } catch (error) {
            console.error('사진 갱신 오류:', error);
        }
    };

    const handleSubmitFood = async (e) => {
        e.preventDefault();

        if (!formData.categoryId) {
            alert('카테고리를 선택해 주세요.');
            return;
        }

        const requestData = {
            name: formData.name.trim(),
            quantity: Number(formData.quantity),
            expirationDate: formData.expirationDate,
            purchaseDate: formData.purchaseDate,
            storageLocation: formData.storageLocation,
            categoryId: Number(formData.categoryId),
        };

        setIsSubmitting(true);

        try {
            const isEditing = editingFoodId !== null;

            const response = await fetch(
                isEditing
                    ? `${API_BASE_URL}/api/foods/${editingFoodId}`
                    : `${API_BASE_URL}/api/foods`,
                {
                    method: isEditing ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify(requestData),
                }
            );

            if (!response.ok) {
                const errorText = await response.text();

                throw new Error(
                    errorText ||
                    `식재료 ${isEditing ? '수정' : '등록'}에 실패했습니다.`
                );
            }

            const savedFood = await response.json();

            if (isEditing) {
                setFoods((prev) =>
                    prev.map((food) =>
                        food.id === editingFoodId
                            ? savedFood
                            : food
                    )
                );

                if (selectedFood?.id === editingFoodId) {
                    setSelectedFood(savedFood);
                }
            } else {
                setFoods((prev) => [...prev, savedFood]);
            }

            // 새 사진 업로드
            if (selectedPhoto) {
                await uploadFoodPhoto(
                    savedFood.id,
                    selectedPhoto
                );
            } else if (
                removeExistingPhoto &&
                existingPhoto?.id
            ) {
                // 새 사진을 선택하지 않고 기존 사진만 삭제한 경우
                await deleteFoodPhoto(
                    savedFood.id,
                    existingPhoto.id
                );
            }

            await refreshFoodPhoto(savedFood.id);

            clearPhotoSelection();

            setIsModalOpen(false);
            setEditingFoodId(null);
            setExistingPhoto(null);
            setRemoveExistingPhoto(false);

            resetPage();
        } catch (error) {
            console.error('식재료 저장 오류:', error);
            alert(error.message || '식재료 저장 중 오류가 발생했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteFood = async (food) => {
        const confirmed = window.confirm(
            `${food.name}을(를) 삭제하시겠습니까?`
        );

        if (!confirmed) return;

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/foods/${food.id}`,
                {
                    method: 'DELETE',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(
                    errorText || '식재료 삭제에 실패했습니다.'
                );
            }

            setFoods((prev) =>
                prev.filter((item) => item.id !== food.id)
            );

            if (foodPhotos[food.id]?.objectUrl) {
                URL.revokeObjectURL(
                    foodPhotos[food.id].objectUrl
                );
            }

            setFoodPhotos((prev) => {
                const next = { ...prev };
                delete next[food.id];
                return next;
            });

            if (selectedFood?.id === food.id) {
                closeDetail();
            }

            setOpenMenuId(null);
        } catch (error) {
            console.error('식재료 삭제 오류:', error);
            alert(error.message || '식재료 삭제 중 오류가 발생했습니다.');
        }
    };

    // PDF 내보내기
    const handleExport = async (food) => {
        setOpenMenuId(null);

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/foods/${food.id}/report`,
                {
                    method: 'GET',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('PDF 다운로드에 실패했습니다.');
            }

            // PDF 응답인지 확인
            const contentType = response.headers.get('Content-Type');

            if (!contentType?.includes('application/pdf')) {
                throw new Error('PDF 파일을 정상적으로 받지 못했습니다. 로그인을 확인해 주세요.');
            }

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = downloadUrl;

            const safeFileName = food.name.replace(/[\\/:*?"<>|]/g, '_');
            link.download = `${safeFileName}_리포트.pdf`;

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            window.URL.revokeObjectURL(downloadUrl);

        } catch (error) {
            console.error('PDF 다운로드 오류:', error);
            alert(error.message || 'PDF 다운로드 중 오류가 발생했습니다.');
        }
    };

    const formatDate = (date) => {
        if (!date) return '-';
        return date;
    };

    const getCategoryName = (food) => {
        return (
            food.categoryName ||
            categories.find(
                (category) => category.id === food.categoryId
            )?.name ||
            '-'
        );
    };

    const getStorageLabel = (storageLocation) => {
        return (
            STORAGE_LABELS[storageLocation] ||
            storageLocation ||
            '-'
        );
    };

    const renderExpirationBadge = (date) => {
        const status = getStatus(date);

        return (
            <span className={`expiration-badge ${status.className}`}>
                {status.label}
            </span>
        );
    };

    const currentExistingPhoto =
        existingPhoto && !removeExistingPhoto
            ? existingPhoto.objectUrl
            : '';

    const displayedPreview =
        photoPreview || currentExistingPhoto;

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
                                        selectedStatus === status
                                            ? 'active'
                                            : ''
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
                                <option value="전체">
                                    카테고리 전체
                                </option>

                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={String(category.id)}
                                    >
                                        {category.name}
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
                                <option value="전체">
                                    보관 장소 전체
                                </option>
                                <option value="REFRIGERATED">냉장</option>
                                <option value="FROZEN">냉동</option>
                                <option value="ROOM_TEMPERATURE">
                                    실온
                                </option>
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
                                        {foodPhotos[food.id]?.objectUrl ? (
                                            <img
                                                src={
                                                    foodPhotos[food.id]
                                                        .objectUrl
                                                }
                                                alt={food.name}
                                                className="table-food-placeholder"
                                                style={{
                                                    objectFit: 'cover',
                                                }}
                                            />
                                        ) : (
                                            <div className="table-food-placeholder">
                                                <ImagePlus
                                                    size={22}
                                                    color="#A5AA9F"
                                                />
                                            </div>
                                        )}

                                        <button
                                            className="food-name-button"
                                            onClick={() =>
                                                handleOpenDetail(food)
                                            }
                                        >
                                            {food.name}
                                        </button>
                                    </div>
                                </td>

                                <td>
                                        <span className="category-tag">
                                            {getCategoryName(food)}
                                        </span>
                                </td>

                                <td>
                                    <div className="expiration-cell">
                                            <span>
                                                {formatDate(
                                                    food.expirationDate
                                                )}
                                            </span>

                                        {renderExpirationBadge(
                                            food.expirationDate
                                        )}
                                    </div>
                                </td>

                                <td>{food.quantity}</td>

                                <td>
                                    {getStorageLabel(
                                        food.storageLocation
                                    )}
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
                                                <button onClick={() => handleExport(food)}>
                                                    <FileDown size={15} />
                                                    내보내기
                                                </button>

                                                <button
                                                    className="delete-option"
                                                    onClick={() =>
                                                        handleDeleteFood(food)
                                                    }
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
                        onClick={() =>
                            setCurrentPage((page) => page - 1)
                        }
                    >
                        <ChevronLeft size={20} />
                    </button>

                    {Array.from(
                        { length: totalPages },
                        (_, index) => index + 1
                    ).map((page) => (
                        <button
                            key={page}
                            className={
                                currentPage === page ? 'active' : ''
                            }
                            onClick={() => setCurrentPage(page)}
                        >
                            {page}
                        </button>
                    ))}

                    <button
                        aria-label="다음 페이지"
                        disabled={currentPage === totalPages}
                        onClick={() =>
                            setCurrentPage((page) => page + 1)
                        }
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </section>

            {/* 식재료 등록 / 수정 팝업 */}
            {isModalOpen &&
                createPortal(
                    <div
                        className="modal-overlay"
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
                                            required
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
                                            name="categoryId"
                                            value={formData.categoryId}
                                            onChange={handleInputChange}
                                            required
                                        >
                                            <option value="">
                                                카테고리 선택
                                            </option>

                                            {categories.map((category) => (
                                                <option
                                                    key={category.id}
                                                    value={String(category.id)}
                                                >
                                                    {category.name}
                                                </option>
                                            ))}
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
                                            required
                                        >
                                            <option value="REFRIGERATED">
                                                냉장
                                            </option>
                                            <option value="FROZEN">
                                                냉동
                                            </option>
                                            <option value="ROOM_TEMPERATURE">
                                                실온
                                            </option>
                                        </select>
                                    </div>
                                </div>

                                {/* 사진 첨부 */}
                                <div className="form-group photo-form-group">
                                    <label>대표 사진</label>

                                    <div className="photo-upload-preview">
                                        {displayedPreview ? (
                                            <div
                                                style={{
                                                    position: 'relative',
                                                    width: '105px',
                                                    height: '100px',
                                                }}
                                            >
                                                <img
                                                    src={displayedPreview}
                                                    alt="사진 미리보기"
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover',
                                                        borderRadius: '12px',
                                                    }}
                                                />

                                                <button
                                                    type="button"
                                                    onClick={handleRemovePhoto}
                                                    aria-label="사진 삭제"
                                                    style={{
                                                        position: 'absolute',
                                                        top: '-8px',
                                                        right: '-8px',
                                                        width: '25px',
                                                        height: '25px',
                                                        border: 'none',
                                                        borderRadius: '50%',
                                                        background: '#fff',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="photo-preview-placeholder">
                                                <ImagePlus size={34} />
                                                <span>사진 미리보기</span>
                                            </div>
                                        )}

                                        <label
                                            className="photo-upload-button"
                                            htmlFor="food-photo-input"
                                        >
                                            <Plus size={17} />
                                            사진 선택
                                        </label>

                                        <input
                                            id="food-photo-input"
                                            type="file"
                                            accept="image/jpeg,image/png"
                                            onChange={handlePhotoChange}
                                            style={{ display: 'none' }}
                                        />
                                    </div>

                                    <span
                                        style={{
                                            color: '#999',
                                            fontSize: '12px',
                                            marginTop: '6px',
                                        }}
                                    >
                                        JPG, PNG / 최대 10MB
                                    </span>
                                </div>

                                <div className="modal-actions">
                                    <button
                                        type="button"
                                        className="cancel-button"
                                        onClick={closeModal}
                                        disabled={isSubmitting}
                                    >
                                        취소
                                    </button>

                                    <button
                                        type="submit"
                                        className="submit-button"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting
                                            ? '저장 중...'
                                            : editingFoodId !== null
                                                ? '수정 완료'
                                                : '저장'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

            {/* 식재료 상세 팝업 */}
            {isDetailOpen &&
                selectedFood &&
                createPortal(
                    <div
                        className="modal-overlay"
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

                            {/* 대표 사진 */}
                            <div className="detail-image-preview">
                                {foodPhotos[selectedFood.id]?.objectUrl ? (
                                    <img
                                        src={
                                            foodPhotos[selectedFood.id]
                                                .objectUrl
                                        }
                                        alt={selectedFood.name}
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                        }}
                                    />
                                ) : (
                                    <div className="detail-image-placeholder">
                                        <ImagePlus size={55} />
                                    </div>
                                )}

                                <button
                                    className="detail-camera-button"
                                    onClick={() => {
                                        closeDetail();
                                        handleEditFood(selectedFood);
                                    }}
                                    aria-label="사진 수정"
                                >
                                    <Camera size={22} />
                                </button>
                            </div>

                            {/* 식재료 이름 및 유통기한 */}
                            <div className="detail-title-row">
                                <h2>{selectedFood.name}</h2>

                                {renderExpirationBadge(
                                    selectedFood.expirationDate
                                )}
                            </div>

                            {/* 상세 정보 */}
                            <div className="detail-info-list">
                                <div className="detail-info-row">
                                    <span>카테고리</span>
                                    <strong>
                                        {getCategoryName(selectedFood)}
                                    </strong>
                                </div>

                                <div className="detail-info-row">
                                    <span>유통기한</span>
                                    <strong>
                                        {formatDate(
                                            selectedFood.expirationDate
                                        )}
                                    </strong>
                                </div>

                                <div className="detail-info-row">
                                    <span>구매날짜</span>
                                    <strong>
                                        {formatDate(
                                            selectedFood.purchaseDate
                                        )}
                                    </strong>
                                </div>

                                <div className="detail-info-row">
                                    <span>수량</span>
                                    <strong>{selectedFood.quantity}</strong>
                                </div>

                                <div className="detail-info-row">
                                    <span>보관 위치</span>
                                    <strong>
                                        {getStorageLabel(
                                            selectedFood.storageLocation
                                        )}
                                    </strong>
                                </div>
                            </div>

                            {/* 수정 버튼 */}
                            <div className="detail-actions">
                                <button
                                    className="detail-edit-button"
                                    onClick={() =>
                                        handleEditFood(selectedFood)
                                    }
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