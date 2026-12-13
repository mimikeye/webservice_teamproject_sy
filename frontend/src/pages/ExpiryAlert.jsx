
import { useEffect, useRef, useState } from 'react';
import {
    Bell,
    Check,
    CheckCheck,
    Clock,
    AlertCircle,
    Refrigerator,
    X,
} from 'lucide-react';
import './ExpiryAlert.css';

const API_BASE_URL = 'http://localhost:8080';

function getExpiryInfo(notification) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [year, month, day] = notification.expirationDate
        .split('-')
        .map(Number);

    const expiration = new Date(year, month - 1, day);

    const dDay = Math.round(
        (expiration.getTime() - today.getTime()) /
        (1000 * 60 * 60 * 24)
    );

    if (dDay < 0) {
        return {
            type: 'expired',
            label: `유통기한 ${Math.abs(dDay)}일 지남`,
            message: notification.message,
        };
    }

    return {
        type: dDay === 0 ? 'today' : 'soon',
        label: dDay === 0 ? '오늘까지' : `D-${dDay}`,
        message: notification.message,
    };
}

function ExpiryAlert({ onClose, onGoInventory }) {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [processing, setProcessing] = useState(false);

    const popupRef = useRef(null);

    // 백엔드에서 알림 목록 및 읽음 상태 가져오기
    const fetchNotifications = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await fetch(
                `${API_BASE_URL}/api/notifications`,
                {
                    method: 'GET',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('알림을 불러오지 못했습니다.');
            }

            const data = await response.json();

            const notificationList = (data.notifications || [])
                .map((notification) => ({
                    id: notification.foodId,
                    name: notification.foodName,
                    expirationDate: notification.expirationDate,
                    read: notification.read,
                    expiryInfo: getExpiryInfo(notification),
                }))
                .sort((a, b) =>
                    a.expirationDate.localeCompare(b.expirationDate)
                );

            setAlerts(notificationList);
        } catch (err) {
            console.error('알림 조회 오류:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    // 읽지 않은 알림 개수
    const unreadCount = alerts.filter((food) => !food.read).length;

    // ESC 및 바깥 영역 클릭 시 팝업 닫기
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        const handleClickOutside = (event) => {
            if (
                popupRef.current &&
                !popupRef.current.contains(event.target)
            ) {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    // 개별 알림 읽음 처리
    const markAsRead = async (food) => {
        if (food.read || processing) return;

        try {
            setProcessing(true);

            const response = await fetch(
                `${API_BASE_URL}/api/notifications/${food.id}/read?expirationDate=${food.expirationDate}`,
                {
                    method: 'PUT',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('알림 읽음 처리에 실패했습니다.');
            }

            setAlerts((prev) =>
                prev.map((item) =>
                    item.id === food.id &&
                    item.expirationDate === food.expirationDate
                        ? { ...item, read: true }
                        : item
                )
            );
        } catch (err) {
            console.error('개별 읽음 처리 오류:', err);
            alert(err.message);
        } finally {
            setProcessing(false);
        }
    };

    // 모든 알림 읽음 처리
    const markAllAsRead = async () => {
        if (unreadCount === 0 || processing) return;

        try {
            setProcessing(true);

            const response = await fetch(
                `${API_BASE_URL}/api/notifications/read-all`,
                {
                    method: 'PUT',
                    credentials: 'include',
                }
            );

            if (!response.ok) {
                throw new Error('전체 읽음 처리에 실패했습니다.');
            }

            setAlerts((prev) =>
                prev.map((food) => ({
                    ...food,
                    read: true,
                }))
            );
        } catch (err) {
            console.error('전체 읽음 처리 오류:', err);
            alert(err.message);
        } finally {
            setProcessing(false);
        }
    };

    const handleGoInventory = () => {
        onClose();
        onGoInventory();
    };

    return (
        <div className="expiry-alert-layer">
            <section
                className="expiry-alert-popup"
                ref={popupRef}
                role="dialog"
                aria-label="유통기한 알림"
            >
                <div className="expiry-alert-header">
                    <div className="expiry-alert-title">
                        <div className="expiry-alert-icon">
                            <Bell size={19} />
                        </div>
                        <div>
                            <h2>알림</h2>
                            <p>
                                확인하지 않은 알림 {unreadCount}개
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="expiry-alert-close"
                        onClick={onClose}
                        aria-label="알림 닫기"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="expiry-alert-actions">
                    <span>유통기한 알림</span>

                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={markAllAsRead}
                            disabled={processing}
                        >
                            <CheckCheck size={14} />
                            모두 읽음
                        </button>
                    )}
                </div>

                <div className="expiry-alert-list">
                    {loading ? (
                        <div className="expiry-alert-empty">
                            알림을 불러오는 중입니다.
                        </div>
                    ) : error ? (
                        <div className="expiry-alert-empty">
                            <strong>알림을 불러오지 못했습니다.</strong>
                            <p>{error}</p>
                        </div>
                    ) : alerts.length > 0 ? (
                        alerts.map((food) => {
                            const isRead = food.read;
                            const isExpired =
                                food.expiryInfo.type === 'expired';

                            return (
                                <article
                                    className={`expiry-alert-item ${
                                        isRead ? 'read' : ''
                                    }`}
                                    key={`${food.id}-${food.expirationDate}`}
                                >
                                    <div
                                        className={`expiry-alert-status ${
                                            isExpired ? 'expired' : 'soon'
                                        }`}
                                    >
                                        {isExpired ? (
                                            <AlertCircle size={18} />
                                        ) : (
                                            <Clock size={18} />
                                        )}
                                    </div>

                                    <div className="expiry-alert-content">
                                        <div className="expiry-alert-item-heading">
                                            <strong>{food.name}</strong>
                                            <span
                                                className={`expiry-alert-tag ${food.expiryInfo.type}`}
                                            >
                                                {food.expiryInfo.label}
                                            </span>
                                        </div>

                                        <p>{food.expiryInfo.message}</p>

                                        <span className="expiry-alert-date">
                                            유통기한: {food.expirationDate}
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        className={`expiry-read-button ${
                                            isRead ? 'is-read' : ''
                                        }`}
                                        onClick={() => markAsRead(food)}
                                        aria-label={
                                            isRead
                                                ? '읽음 처리됨'
                                                : '읽음 처리'
                                        }
                                        disabled={isRead || processing}
                                    >
                                        <Check size={15} />
                                    </button>
                                </article>
                            );
                        })
                    ) : (
                        <div className="expiry-alert-empty">
                            <div className="expiry-empty-icon">
                                <Refrigerator size={27} />
                            </div>
                            <strong>새로운 알림이 없어요.</strong>
                            <p>
                                현재 유통기한이 임박한 식재료가 없습니다.
                            </p>
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    className="expiry-alert-footer"
                    onClick={handleGoInventory}
                >
                    식재료 관리로 이동
                </button>
            </section>
        </div>
    );
}

export default ExpiryAlert;
