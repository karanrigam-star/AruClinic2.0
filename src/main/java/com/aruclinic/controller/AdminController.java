package com.aruclinic.controller;

import com.aruclinic.entity.AuditLog;
import com.aruclinic.entity.User;
import com.aruclinic.service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private UserService userService;

    @Autowired
    private AuditLogService auditLogService;

    @Autowired
    private PatientService patientService;

    @Autowired
    private DoctorService doctorService;

    @Autowired
    private AppointmentService appointmentService;

    @Autowired
    private BillingService billingService;

    @GetMapping("/users")
    public List<User> getAllUsers() {
        return userService.findAllUsers();
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok(Map.of("message", "User deleted successfully"));
    }

    @GetMapping("/audit-logs")
    public List<AuditLog> getAuditLogs() {
        return auditLogService.findAll();
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getClinicStats() {
        return ResponseEntity.ok(Map.of(
                "totalPatients", patientService.findAll().size(),
                "totalDoctors", doctorService.findAll().size(),
                "totalAppointments", appointmentService.findAll().size(),
                "totalBills", billingService.findAll().size()
        ));
    }
}
