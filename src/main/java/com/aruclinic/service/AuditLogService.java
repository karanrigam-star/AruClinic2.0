package com.aruclinic.service;

import com.aruclinic.entity.AuditLog;
import java.util.List;

public interface AuditLogService {
    List<AuditLog> findAll();
    AuditLog logAction(String action, Long entityId, String entityType, Long performedByUserId, String details);
}
