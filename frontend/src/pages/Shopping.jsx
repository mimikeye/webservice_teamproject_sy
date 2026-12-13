
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Plus,
    ShoppingBasket,
    Check,
    Trash2,
} from 'lucide-react';
import './Shopping.css';

const API_BASE_URL = 'http://localhost:8080';

// 유통기한까지 남은 날짜 계산
function getDateInfo(expirationDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [year, month, day] = expirationDate.split('-').map(Number);
    const expiration = new Date(year, month - 1, day);

    const diff = Math.ceil(
        (expiration - today) / (1000 * 60 * 60 * 24)
    );

    if (diff < 0) {
        return { label: '만료', type: 'expired', days: diff };
    }

    if (diff === 0) {
        return { label: 'D-Day', type: 'today', days: diff };
    }

    return { label: `D-${diff}`, type: 'soon', days: diff };
}

// 백엔드 응답을 프론트엔드 형식으로 변환
function convertShoppingItem(item) {
    return {
        id: item.id,
        name: item.name,
        category: item.reason || '직접 추가',
        completed: item.purchased,
    };
}

function Shopping({ foods = [] }) {
    const [cartItems, setCartItems] = useState([]);
    const [newItem, setNewItem] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    // 중복 추가 요청 방지용 잠금
    const isAddingRef = useRef(false);

    // 한글 입력 조합 상태 확인
    const isComposingRef = useRef(false);

    // 백엔드에서 장보기 목록 조회
    const fetchCartItems = async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/shopping-items`,
                {
                    method: 'GET',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('장보기 목록을 불러오지 못했습니다.');
            }

            const data = await response.json();

            setCartItems(data.map(convertShoppingItem));
        } catch (error) {
            console.error('장보기 목록 조회 오류:', error);
            alert(error.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCartItems();
    }, []);

    // 유통기한이 지났거나 3일 이내로 임박한 식재료 추천
    const recommendedFoods = useMemo(() => {
        return foods
            .filter((food) => food.expirationDate)
            .map((food) => ({
                ...food,
                dateInfo: getDateInfo(food.expirationDate),
            }))
            .filter((food) => food.dateInfo.days <= 3)
            .sort((a, b) => a.dateInfo.days - b.dateInfo.days);
    }, [foods]);

    const completedCount = cartItems.filter(
        (item) => item.completed
    ).length;

    // 이름 중복 검사
    const isDuplicateItem = (name) => {
        const normalizedName = name.trim().toLowerCase();

        return cartItems.some(
            (item) =>
                item.name?.trim().toLowerCase() === normalizedName &&
                !item.completed
        );
    };

    // 장보기 항목 추가
    const addToCart = async (food) => {
        const name = food.name?.trim();

        if (!name || isAddingRef.current) return;

        if (isDuplicateItem(name)) {
            alert('이미 장보기 목록에 추가된 항목입니다.');
            return;
        }

        // 요청이 끝날 때까지 다른 추가 요청 차단
        isAddingRef.current = true;

        const reason =
            food.reason ||
            food.categoryName ||
            food.category ||
            '직접 추가';

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/shopping-items`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        name,
                        reason,
                    }),
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(
                    errorText || '장보기 항목 추가에 실패했습니다.'
                );
            }

            const savedItem = await response.json();

            setCartItems((prev) => {
                // 서버에서 기존 항목을 반환했을 때도 화면 중복 방지
                const alreadyAdded = prev.some(
                    (item) => item.id === savedItem.id
                );

                if (alreadyAdded) return prev;

                return [
                    ...prev,
                    convertShoppingItem(savedItem),
                ];
            });

        } catch (error) {
            console.error('장보기 항목 추가 오류:', error);
            alert(error.message);
        } finally {
            // 성공 또는 실패 후 잠금 해제
            isAddingRef.current = false;
        }
    };

    // 직접 입력한 항목 추가
    const addManualItem = async () => {
        // 한글 입력 조합 중이거나 다른 요청이 진행 중이면 중단
        if (isComposingRef.current || isAddingRef.current) return;

        const name = newItem.trim();

        if (!name) return;

        // 중복 여부 먼저 확인
        if (isDuplicateItem(name)) {
            setNewItem('');
            alert('이미 장보기 목록에 추가된 항목입니다.');
            return;
        }

        // 입력창 초기화
        setNewItem('');

        await addToCart({
            name,
            categoryName: '직접 추가',
        });
    };

    // 구매 완료 상태 변경
    const toggleComplete = async (id) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/shopping-items/${id}/toggle`,
                {
                    method: 'PATCH',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('구매 상태 변경에 실패했습니다.');
            }

            const updatedItem = await response.json();

            setCartItems((prev) =>
                prev.map((item) =>
                    item.id === id
                        ? convertShoppingItem(updatedItem)
                        : item
                )
            );
        } catch (error) {
            console.error('구매 상태 변경 오류:', error);
            alert(error.message);
        }
    };

    // 장보기 항목 삭제
    const removeItem = async (id) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/shopping-items/${id}`,
                {
                    method: 'DELETE',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('장보기 항목 삭제에 실패했습니다.');
            }

            setCartItems((prev) =>
                prev.filter((item) => item.id !== id)
            );
        } catch (error) {
            console.error('장보기 항목 삭제 오류:', error);
            alert(error.message);
        }
    };

    const today = new Date();

    const formattedDate = new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
    }).format(today);

    return (
        <div className="shopping-page">
            <div className="shopping-heading">
                <div>
                    <h1>장보기 리스트</h1>
                    <p>
                        전체 {cartItems.length}개
                        <span className="shopping-count-divider">·</span>
                        완료 {completedCount}개
                    </p>
                </div>

                <div className="shopping-add-form">
                    <input
                        type="text"
                        value={newItem}
                        onChange={(e) => setNewItem(e.target.value)}
                        onCompositionStart={() => {
                            isComposingRef.current = true;
                        }}
                        onCompositionEnd={(e) => {
                            isComposingRef.current = false;
                            setNewItem(e.currentTarget.value);
                        }}
                        onKeyDown={(e) => {
                            if (
                                e.nativeEvent.isComposing ||
                                e.nativeEvent.keyCode === 229
                            ) {
                                return;
                            }

                            if (e.key === 'Enter') {
                                e.preventDefault();
                                addManualItem();
                            }
                        }}
                        placeholder="직접 추가"
                        aria-label="장보기 항목 입력"
                    />

                    <button
                        type="button"
                        onClick={addManualItem}
                        disabled={isAddingRef.current}
                    >
                        <Plus size={17} />
                        추가
                    </button>
                </div>
            </div>

            <div className="shopping-layout">
                {/* 자동 추천 */}
                <section className="shopping-recommend-card">
                    <div className="shopping-card-heading">
                        <h2>자동 추천</h2>
                        <p>
                            보유 식재료를 바탕으로, 지금 구매하면 좋을 식재료를 추천해요.
                        </p>
                    </div>

                    {recommendedFoods.length > 0 ? (
                        <div className="recommend-list">
                            {recommendedFoods.map((food) => (
                                <div
                                    className="recommend-item"
                                    key={food.id}
                                >
                                    <div className="recommend-item-info">
                                        <div className="recommend-item-icon">
                                            <span>
                                                {food.name.slice(0, 1)}
                                            </span>
                                        </div>

                                        <div className="recommend-item-text">
                                            <strong>{food.name}</strong>

                                            <span
                                                className={`expiry-tag ${food.dateInfo.type}`}
                                            >
                                                {food.dateInfo.label}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="add-to-cart-button"
                                        onClick={() =>
                                            addToCart({
                                                ...food,
                                                reason: food.dateInfo.days < 0
                                                    ? '유통기한 만료'
                                                    : '유통기한 임박',
                                            })
                                        }
                                    >
                                        담기
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="shopping-empty-recommend">
                            <p>현재 추천할 식재료가 없어요.</p>
                        </div>
                    )}
                </section>

                {/* 장바구니 영수증 */}
                <section className="shopping-receipt">
                    <div className="receipt-header">
                        <h2>FreshKeep</h2>
                        <p>
                            SHOPPING RECEIPT · {formattedDate}
                        </p>
                    </div>

                    <div className="receipt-divider" />

                    {isLoading ? (
                        <div className="shopping-empty-cart">
                            <p>장보기 목록을 불러오는 중입니다.</p>
                        </div>
                    ) : cartItems.length > 0 ? (
                        <>
                            <div className="receipt-list">
                                {cartItems.map((item) => (
                                    <div
                                        className={`receipt-item ${
                                            item.completed ? 'completed' : ''
                                        }`}
                                        key={item.id}
                                    >
                                        <button
                                            type="button"
                                            className={`receipt-check ${
                                                item.completed ? 'checked' : ''
                                            }`}
                                            onClick={() =>
                                                toggleComplete(item.id)
                                            }
                                            aria-label={
                                                item.completed
                                                    ? '완료 취소'
                                                    : '완료 처리'
                                            }
                                        >
                                            {item.completed && (
                                                <Check size={14} />
                                            )}
                                        </button>

                                        <div className="receipt-item-info">
                                            <span className="receipt-item-name">
                                                {item.name}
                                            </span>

                                            <span className="receipt-item-category">
                                                {item.category}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            className="receipt-delete"
                                            onClick={() =>
                                                removeItem(item.id)
                                            }
                                            aria-label={`${item.name} 삭제`}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="receipt-footer">
                                <span>
                                    총 {cartItems.length}개 항목
                                </span>
                                <strong>
                                    {completedCount}개 완료
                                </strong>
                            </div>
                        </>
                    ) : (
                        <div className="shopping-empty-cart">
                            <ShoppingBasket
                                size={38}
                                strokeWidth={1.4}
                            />
                            <p>담긴 항목이 없어요.</p>
                            <span>
                                왼쪽 추천 목록에서 필요한 식재료를 담아보세요.
                            </span>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Shopping;
