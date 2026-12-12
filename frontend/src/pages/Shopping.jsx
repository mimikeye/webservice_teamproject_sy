
import { useMemo, useState } from 'react';
import {
    Plus,
    ShoppingBasket,
    Check,
    Trash2,
} from 'lucide-react';
import './Shopping.css';

function getDateInfo(expirationDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [year, month, day] = expirationDate.split('-').map(Number);
    const expiration = new Date(year, month - 1, day);
    const diff = Math.ceil((expiration - today) / (1000 * 60 * 60 * 24));

    if (diff < 0) {
        return { label: '만료', type: 'expired', days: diff };
    }

    if (diff === 0) {
        return { label: 'D-Day', type: 'today', days: diff };
    }

    return { label: `D-${diff}`, type: 'soon', days: diff };
}

function Shopping({ foods = [] }) {
    const [cartItems, setCartItems] = useState([]);
    const [newItem, setNewItem] = useState('');

    // 유통기한이 지났거나 3일 이내로 임박한 식재료 추천
    const recommendedFoods = useMemo(() => {
        return foods
            .map((food) => ({
                ...food,
                dateInfo: getDateInfo(food.expirationDate),
            }))
            .filter((food) => food.dateInfo.days <= 3)
            .sort((a, b) => a.dateInfo.days - b.dateInfo.days);
    }, [foods]);

    const completedCount = cartItems.filter((item) => item.completed).length;

    const addToCart = (food) => {
        setCartItems((prev) => [
            ...prev,
            {
                id: `${food.id ?? 'manual'}-${Date.now()}`,
                name: food.name,
                category: food.category || '직접 추가',
                completed: false,
            },
        ]);
    };

    const addManualItem = () => {
        const name = newItem.trim();

        if (!name) return;

        addToCart({ name, category: '직접 추가' });
        setNewItem('');
    };

    const toggleComplete = (id) => {
        setCartItems((prev) =>
            prev.map((item) =>
                item.id === id
                    ? { ...item, completed: !item.completed }
                    : item
            )
        );
    };

    const removeItem = (id) => {
        setCartItems((prev) => prev.filter((item) => item.id !== id));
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
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') addManualItem();
                        }}
                        placeholder="직접 추가"
                        aria-label="장보기 항목 입력"
                    />
                    <button type="button" onClick={addManualItem}>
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
                                <div className="recommend-item" key={food.id}>
                                    <div className="recommend-item-info">
                                        <div className="recommend-item-icon">
                                            <span>{food.name.slice(0, 1)}</span>
                                        </div>

                                        <div className="recommend-item-text">
                                            <strong>{food.name}</strong>
                                            <span className={`expiry-tag ${food.dateInfo.type}`}>
                        {food.dateInfo.label}
                      </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="add-to-cart-button"
                                        onClick={() => addToCart(food)}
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
                        <p>SHOPPING RECEIPT · {formattedDate}</p>
                    </div>

                    <div className="receipt-divider" />

                    {cartItems.length > 0 ? (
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
                                            onClick={() => toggleComplete(item.id)}
                                            aria-label={
                                                item.completed ? '완료 취소' : '완료 처리'
                                            }
                                        >
                                            {item.completed && <Check size={14} />}
                                        </button>

                                        <div className="receipt-item-info">
                                            <span className="receipt-item-name">{item.name}</span>
                                            <span className="receipt-item-category">
                        {item.category}
                      </span>
                                        </div>

                                        <button
                                            type="button"
                                            className="receipt-delete"
                                            onClick={() => removeItem(item.id)}
                                            aria-label={`${item.name} 삭제`}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="receipt-footer">
                                <span>총 {cartItems.length}개 항목</span>
                                <strong>{completedCount}개 완료</strong>
                            </div>
                        </>
                    ) : (
                        <div className="shopping-empty-cart">
                            <ShoppingBasket size={38} strokeWidth={1.4} />
                            <p>담긴 항목이 없어요.</p>
                            <span>왼쪽 추천 목록에서 필요한 식재료를 담아보세요.</span>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Shopping;
