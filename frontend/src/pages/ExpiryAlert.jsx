
import { useEffect, useMemo, useRef, useState } from 'react';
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


function getExpiryInfo(expirationDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [year, month, day] = expirationDate.split('-').map(Number);
    const expiration = new Date(year, month - 1, day);

    const diff = Math.round(
        (expiration.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diff < 0) {
        return {
            type: 'expired',
            label: `유통기한 ${Math.abs(diff)}일 지남`,
            message: `유통기한이 ${Math.abs(diff)}일 지났습니다.`,
            dDay: diff,
        };
    }

    if (diff <= 3) {
        return {
            type: diff === 0 ? 'today' : 'soon',
            label: diff === 0 ? '오늘까지' : `D-${diff}`,
            message:
                diff === 0
                    ? '유통기한이 오늘까지입니다!'
                    : `유통기한이 ${diff}일 남았습니다.`,
            dDay: diff,
        };
    }

    return null;
}


function ExpiryAlert({ foods = [], onClose, onGoInventory }) {
    const [readIds, setReadIds] = useState([]);
    const popupRef = useRef(null);

    const alerts = useMemo(() => {
        return foods
            .map((food) => ({
                ...food,
                expiryInfo: getExpiryInfo(food.expirationDate),
            }))
            .filter((food) => food.expiryInfo !== null)
            .sort((a, b) =>
                a.expirationDate.localeCompare(b.expirationDate)
            );
    }, [foods]);


    const unreadCount = alerts.filter(
        (food) => !readIds.includes(food.id)
    ).length;

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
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

    const markAsRead = (id) => {
        setReadIds((prev) =>
            prev.includes(id) ? prev : [...prev, id]
        );
    };

    const markAllAsRead = () => {
        setReadIds(alerts.map((food) => food.id));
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
                        <button type="button" onClick={markAllAsRead}>
                            <CheckCheck size={14} />
                            모두 읽음
                        </button>
                    )}
                </div>

                <div className="expiry-alert-list">
                    {alerts.length > 0 ? (
                        alerts.map((food) => {
                            const isRead = readIds.includes(food.id);
                            const isExpired = food.expiryInfo.type === 'expired';

                            return (
                                <article
                                    className={`expiry-alert-item ${
                                        isRead ? 'read' : ''
                                    }`}
                                    key={food.id}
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
                                        onClick={() => markAsRead(food.id)}
                                        aria-label={isRead ? '읽음 처리됨' : '읽음 처리'}
                                        disabled={isRead}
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
                            <p>현재 유통기한이 임박한 식재료가 없습니다.</p>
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
