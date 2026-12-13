package com.freshkeep.backend.notification;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(
            NotificationService notificationService
    ) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<NotificationResponse> getExpirationNotifications() {
        return ResponseEntity.ok(
                notificationService.getExpirationNotifications()
        );
    }

    @PutMapping("/{foodId}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable Long foodId,
            @RequestParam LocalDate expirationDate
    ) {
        notificationService.markAsRead(foodId, expirationDate);

        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead() {
        notificationService.markAllAsRead();

        return ResponseEntity.noContent().build();
    }
}