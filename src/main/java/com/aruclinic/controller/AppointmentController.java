package com.aruclinic.controller;

import com.aruclinic.entity.Appointment;
import com.aruclinic.entity.AppointmentStatus;
import com.aruclinic.service.AppointmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    @Autowired
    private AppointmentService appointmentService;

    @GetMapping
    public List<Appointment> getAllAppointments() {
        return appointmentService.findAll();
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadAppointment(#id, authentication)")
    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getAppointmentById(@PathVariable Long id) {
        return appointmentService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadPatient(#patientId, authentication)")
    @GetMapping("/patient/{patientId}")
    public List<Appointment> getAppointmentsByPatient(@PathVariable Long patientId) {
        return appointmentService.findByPatientId(patientId);
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadDoctor(#doctorId, authentication)")
    @GetMapping("/doctor/{doctorId}")
    public List<Appointment> getAppointmentsByDoctor(@PathVariable Long doctorId) {
        return appointmentService.findByDoctorId(doctorId);
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canBookAppointment(#req, authentication)")
    @PostMapping
    public ResponseEntity<Appointment> createAppointment(@RequestBody Map<String, Object> req) {
        Long patientId = Long.valueOf(req.get("patientId").toString());
        Long doctorId = Long.valueOf(req.get("doctorId").toString());
        LocalDate date = LocalDate.parse(req.get("appointmentDate").toString());
        String timeStr = req.get("appointmentTime").toString();
        String reason = req.containsKey("reason") ? req.get("reason").toString() : "";

        Appointment appointment = appointmentService.createAppointment(patientId, doctorId, date, timeStr, reason);
        return ResponseEntity.ok(appointment);
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.isStaff(authentication)")
    @PutMapping("/{id}/status")
    public ResponseEntity<Appointment> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> req) {
        AppointmentStatus status = AppointmentStatus.valueOf(req.get("status").toUpperCase());
        return ResponseEntity.ok(appointmentService.updateStatus(id, status));
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadAppointment(#id, authentication)")
    @PutMapping("/{id}/reschedule")
    public ResponseEntity<Appointment> reschedule(@PathVariable Long id, @RequestBody Map<String, String> req) {
        LocalDate date = LocalDate.parse(req.get("appointmentDate"));
        String timeStr = req.get("appointmentTime");
        String reason = req.getOrDefault("reason", "Rescheduled by user");
        return ResponseEntity.ok(appointmentService.rescheduleWithReason(id, date, timeStr, reason));
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadAppointment(#id, authentication)")
    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancelWithReason(@PathVariable Long id, @RequestBody Map<String, String> req) {
        String reason = req.getOrDefault("reason", "Cancelled by user");
        appointmentService.cancelAppointmentWithReason(id, reason);
        return ResponseEntity.ok(Map.of("message", "Appointment cancelled successfully"));
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadAppointment(#id, authentication)")
    @DeleteMapping("/{id}")
    public ResponseEntity<?> cancelAppointment(@PathVariable Long id, @RequestParam(required = false) String reason) {
        appointmentService.cancelAppointmentWithReason(id, reason != null ? reason : "Cancelled by user");
        return ResponseEntity.ok(Map.of("message", "Appointment cancelled successfully"));
    }
}
