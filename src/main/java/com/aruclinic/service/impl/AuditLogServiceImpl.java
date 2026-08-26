package com.aruclinic.service.impl;

import com.aruclinic.entity.AuditLog;
import com.aruclinic.entity.User;
import com.aruclinic.repository.AuditLogRepository;
import com.aruclinic.repository.UserRepository;
import com.aruclinic.service.AuditLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuditLogServiceImpl implements AuditLogService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private UserRepository userRepository;

    @Override
    public List<AuditLog> findAll() {
        return auditLogRepository.findAllByOrderByPerformedAtDesc();
    }

    @Override
    public AuditLog logAction(String action, Long entityId, String entityType, Long performedByUserId, String details) {
        User user = userRepository.findById(performedByUserId)
                .orElse(null);
        if (user == null) return null;

        AuditLog log = new AuditLog();
        log.setAction(action);
        log.setEntityId(entityId);
        log.setEntityType(entityType);
        log.setPerformedBy(user);
        log.setDetails(details);

        return auditLogRepository.save(log);
    }
}
