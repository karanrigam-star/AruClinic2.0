package com.aruclinic.service;

import com.aruclinic.entity.Notification;
import java.util.List;

public interface NotificationService {
    List<Notification> findByUserId(Long userId);
    Notification sendNotification(Long userId, String message);
}
