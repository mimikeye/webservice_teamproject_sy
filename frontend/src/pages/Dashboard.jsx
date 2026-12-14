
import { useState, useEffect } from 'react';
import {
    ArrowRight,
    CalendarDays,
    ImagePlus
} from 'lucide-react';

import './Dashboard.css';

const API_BASE_URL = 'http://localhost:8080';

function Dashboard({ foods, username, onGoInventory }) {

    // 홈 화면에 있는 동안 페이지 스크롤 잠그기
    useEffect(() => {
        document.documentElement.classList.add('no-scroll');
        document.body.classList.add('no-scroll');

        return () => {
            document.documentElement.classList.remove('no-scroll');
            document.body.classList.remove('no-scroll');
        };
    }, []);

    const [today] = useState(() => {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        return date;
    });

    // 식재료별 대표 사진 정보
    const [foodPhotos, setFoodPhotos] = useState({});

    // 식재료 첨부 사진 조회
    useEffect(() => {
        let cancelled = false;

        const fetchPhotos = async () => {
            const results = await Promise.all(
                foods.map(async (food) => {
                    if (!food.id) return null;

                    try {
                        const response = await fetch(
                            `${API_BASE_URL}/api/foods/${food.id}/attachments`,
                            {
                                method: 'GET',
                                credentials: 'include',
                            }
                        );

                        if (!response.ok) {
                            throw new Error('사진 정보를 불러오지 못했습니다.');
                        }

                        const attachments = await response.json();

                        return [
                            food.id,
                            attachments.length > 0 ? attachments[0] : null,
                        ];

                    } catch (error) {
                        console.error(
                            `식재료 ${food.id} 사진 조회 오류:`,
                            error
                        );

                        return [food.id, null];
                    }
                })
            );

            if (!cancelled) {
                setFoodPhotos((prev) => ({
                    ...prev,
                    ...Object.fromEntries(results.filter(Boolean)),
                }));
            }
        };

        if (foods.length > 0) {
            fetchPhotos();
        }

        return () => {
            cancelled = true;
        };
    }, [foods]);

    // 사진 URL 생성
    const getPhotoUrl = (foodId) => {
        const photo = foodPhotos[foodId];

        return photo?.imageUrl
            ? `${API_BASE_URL}${photo.imageUrl}`
            : '';
    };

    const getDaysLeft = (date) => {
        if (!date) return Infinity;

        const expirationDate = new Date(`${date}T00:00:00`);

        return Math.ceil(
            (expirationDate - today) / (1000 * 60 * 60 * 24)
        );
    };

    const expiredFoods = foods.filter(
        (food) => getDaysLeft(food.expirationDate) < 0
    );

    const expiringFoods = foods.filter((food) => {
        const days = getDaysLeft(food.expirationDate);
        return days >= 0 && days <= 7;
    });

    const freshFoods = foods.filter(
        (food) => getDaysLeft(food.expirationDate) > 7
    );

    const sortedExpiringFoods = [...foods]
        .filter((food) => getDaysLeft(food.expirationDate) <= 7)
        .sort(
            (a, b) =>
                new Date(a.expirationDate) -
                new Date(b.expirationDate)
        )
        .slice(0, 4);

    const getStatus = (date) => {
        const days = getDaysLeft(date);

        if (days < 0) {
            return { label: '만료', className: 'expired' };
        }

        if (days === 0) {
            return { label: 'D-Day', className: 'today' };
        }

        return { label: `D-${days}`, className: 'warning' };
    };

    const formatDate = (date) => {
        if (!date) return '-';
        return date.replaceAll('-', '. ');
    };

    const todayLabel = today.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
    });

    const stats = [
        { label: '전체 식재료', count: foods.length, className: 'total' },
        { label: '유통기한 임박', count: expiringFoods.length, className: 'urgent' },
        { label: '만료', count: expiredFoods.length, className: 'expired' },
        { label: '신선', count: freshFoods.length, className: 'fresh' },
    ];

    const placeholderColors = ['peach', 'green', 'yellow', 'blue'];

    return (
        <div className="dashboard">
            <div className="dashboard-inner">

                <section className="dashboard-heading">
                    <h1>
                        안녕하세요, <span>{username || '사용자'}</span>님
                    </h1>

                    <p>
                        <CalendarDays size={18} />
                        {todayLabel}
                    </p>
                </section>

                <section className="dashboard-stats">
                    {stats.map((stat) => (
                        <div
                            className="dashboard-stat"
                            key={stat.className}
                        >
                            <span className="stat-label">
                                {stat.label}
                            </span>

                            <strong className={stat.className}>
                                {stat.count}
                            </strong>
                        </div>
                    ))}
                </section>

                <section className="dashboard-expiration">
                    <div className="expiration-heading">
                        <h2>유통기한 임박 · 만료 식재료</h2>

                        <button
                            type="button"
                            className="view-all-button"
                            onClick={onGoInventory}
                        >
                            전체보기 <ArrowRight size={19} />
                        </button>
                    </div>

                    <div className="expiration-list">
                        {sortedExpiringFoods.map((food, index) => {
                            const status = getStatus(food.expirationDate);

                            const storage =
                                food.storageLocation ||
                                food.storage ||
                                '냉장';

                            const quantity =
                                `${food.quantity ?? ''}${food.unit ?? ''}`;

                            const photoUrl = getPhotoUrl(food.id);

                            return (
                                <div
                                    className="expiration-row"
                                    key={food.id}
                                >
                                    <div
                                        className={`food-thumbnail ${
                                            placeholderColors[
                                            index % placeholderColors.length
                                                ]
                                        }`}
                                    >
                                        {photoUrl ? (
                                            <img
                                                src={photoUrl}
                                                alt={food.name}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.nextSibling.style.display = 'flex';
                                                }}
                                            />
                                        ) : null}

                                        {!photoUrl && (
                                            <ImagePlus
                                                size={23}
                                                color="#A5AAA0"
                                                strokeWidth={1.8}
                                            />
                                        )}
                                    </div>

                                    <strong className="expiration-food-name">
                                        {food.name}
                                    </strong>

                                    <span className="expiration-storage">
                                        {storage} · {quantity}
                                    </span>

                                    <span className="expiration-date">
                                        {formatDate(food.expirationDate)}
                                    </span>

                                    <span
                                        className={`expiration-status ${status.className}`}
                                    >
                                        {status.label}
                                    </span>
                                </div>
                            );
                        })}

                        {sortedExpiringFoods.length === 0 && (
                            <div className="dashboard-empty">
                                유통기한이 임박하거나 만료된 식재료가 없습니다.
                            </div>
                        )}
                    </div>
                </section>

            </div>
        </div>
    );
}

export default Dashboard;
