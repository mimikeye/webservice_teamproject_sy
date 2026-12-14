package com.freshkeep.backend.notification;

import java.time.LocalDate;
import java.util.List;

public class NotificationResponse {

    private int totalCount;
    private int expiredCount;
    private int expiringCount;
    private int unreadCount;
    private List<NotificationItem> notifications;

    public NotificationResponse(
            int totalCount,
            int expiredCount,
            int expiringCount,
            int unreadCount,
            List<NotificationItem> notifications
    ) {
        this.totalCount = totalCount;
        this.expiredCount = expiredCount;
        this.expiringCount = expiringCount;
        this.unreadCount = unreadCount;
        this.notifications = notifications;
    }

    public int getTotalCount() {
        return totalCount;
    }

    public int getExpiredCount() {
        return expiredCount;
    }

    public int getExpiringCount() {
        return expiringCount;
    }

    public int getUnreadCount() {
        return unreadCount;
    }

    public List<NotificationItem> getNotifications() {
        return notifications;
    }

    public static class NotificationItem {

        private Long foodId;
        private String foodName;
        private LocalDate expirationDate;
        private long dDay;
        private String status;
        private String message;
        private boolean read;

        public NotificationItem(
                Long foodId,
                String foodName,
                LocalDate expirationDate,
                long dDay,
                String status,
                String message,
                boolean read
        ) {
            this.foodId = foodId;
            this.foodName = foodName;
            this.expirationDate = expirationDate;
            this.dDay = dDay;
            this.status = status;
            this.message = message;
            this.read = read;
        }

        public Long getFoodId() {
            return foodId;
        }

        public String getFoodName() {
            return foodName;
        }

        public LocalDate getExpirationDate() {
            return expirationDate;
        }

        public long getdDay() {
            return dDay;
        }

        public String getStatus() {
            return status;
        }

        public String getMessage() {
            return message;
        }

        public boolean isRead() {
            return read;
        }
    }
}
