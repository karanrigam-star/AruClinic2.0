package com.aruclinic.controller;

import com.aruclinic.entity.Notification;
import com.aruclinic.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadUser(#userId, authentication)")
    @GetMapping("/user/{userId}")
    public List<Notification> getNotificationsForUser(@PathVariable Long userId) {
        return notificationService.findByUserId(userId);
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.isStaff(authentication)")
    @PostMapping
    public ResponseEntity<Notification> sendNotification(@RequestBody Map<String, Object> req) {
        Long userId = Long.valueOf(req.get("userId").toString());
        String message = req.get("message").toString();
        return ResponseEntity.ok(notificationService.sendNotification(userId, message));
    }
}
