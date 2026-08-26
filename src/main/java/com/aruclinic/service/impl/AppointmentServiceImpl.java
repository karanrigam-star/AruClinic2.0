package com.aruclinic.service.impl;

import com.aruclinic.entity.*;
import com.aruclinic.repository.*;
import com.aruclinic.service.AppointmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Service
public class AppointmentServiceImpl implements AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private com.aruclinic.service.NotificationService notificationService;

    @Autowired
    private com.aruclinic.service.EmailService emailService;

    @Autowired
    private UserRepository userRepository;

    @Override
    public List<Appointment> findAll() { return appointmentRepository.findAll(); }

    @Override
    public Optional<Appointment> findById(Long id) { return appointmentRepository.findById(id); }

    @Override
    public List<Appointment> findByPatientId(Long patientId) { return appointmentRepository.findByPatientId(patientId); }

    @Override
    public List<Appointment> findByDoctorId(Long doctorId) { return appointmentRepository.findByDoctorId(doctorId); }

    @Override
    public List<Appointment> findByDate(LocalDate date) { return appointmentRepository.findByAppointmentDate(date); }

    @Override
    @Transactional
    public Appointment createAppointment(Long patientId, Long doctorId, LocalDate date, String timeStr, String reason) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found"));
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new RuntimeException("Doctor not found"));

        LocalTime time = LocalTime.parse(timeStr);
        LocalDateTime dateTime = LocalDateTime.of(date, time);

        String ptName = (patient.getUser() != null) ? (patient.getUser().getFirstName() + " " + patient.getUser().getLastName()) : "Patient";
        String docName = (doctor.getUser() != null) ? ("Dr. " + doctor.getUser().getFirstName() + " " + doctor.getUser().getLastName()) : "Doctor";

        List<Appointment> patientAppts = appointmentRepository.findByPatientId(patientId);

        // 1. Check if patient ALREADY has a scheduled appointment with SAME DOCTOR at date & time
        Optional<Appointment> sameDocConflict = patientAppts.stream()
                .filter(a -> a.getStatus() == AppointmentStatus.SCHEDULED &&
                        a.getAppointmentDate().equals(date) &&
                        a.getAppointmentTime().equals(time) &&
                        a.getDoctor() != null && a.getDoctor().getId().equals(doctorId))
                .findFirst();

        if (sameDocConflict.isPresent()) {
            throw new RuntimeException("You already have a scheduled appointment with " + docName + " for this time slot (" + timeStr.substring(0, 5) + "). Please choose a different date or time slot.");
        }

        // 2. Check if patient ALREADY has a scheduled appointment with a DIFFERENT DOCTOR at date & time
        Optional<Appointment> diffDocConflict = patientAppts.stream()
                .filter(a -> a.getStatus() == AppointmentStatus.SCHEDULED &&
                        a.getAppointmentDate().equals(date) &&
                        a.getAppointmentTime().equals(time) &&
                        (a.getDoctor() == null || !a.getDoctor().getId().equals(doctorId)))
                .findFirst();

        if (diffDocConflict.isPresent()) {
            Doctor otherDoc = diffDocConflict.get().getDoctor();
            String otherDocName = (otherDoc != null && otherDoc.getUser() != null) ?
                    ("Dr. " + otherDoc.getUser().getFirstName() + " " + otherDoc.getUser().getLastName()) : "another physician";
            throw new RuntimeException("You already have an appointment scheduled with " + otherDocName + " at this exact time slot (" + timeStr.substring(0, 5) + "). Please select a different time slot to avoid overlapping visits.");
        }

        // 3. Double-booking check: Prevent booking if doctor is already scheduled for this date and time slot by someone else
        boolean isBooked = appointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatus(
                doctorId, date, time, AppointmentStatus.SCHEDULED);
        if (isBooked) {
            throw new RuntimeException(docName + " is not available for this time slot (" + timeStr.substring(0, 5) + "). Already booked by another patient.");
        }

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setAppointmentDate(date);
        appointment.setAppointmentTime(time);
        appointment.setAppointmentDateTime(dateTime);
        appointment.setReason(reason);
        appointment.setStatus(AppointmentStatus.SCHEDULED);

        Appointment savedAppointment = appointmentRepository.save(appointment);

        // Real-time notification dispatch to doctor's user account
        if (doctor.getUser() != null) {
            String doctorMsg = "New Consultation Booked! Patient: " + ptName +
                               " scheduled for " + date + " at " + timeStr + ". Reason: " + (reason != null && !reason.isBlank() ? reason : "General Consultation");
            notificationService.sendNotification(doctor.getUser().getId(), doctorMsg);

            if (doctor.getUser().getEmail() != null) {
                try {
                    emailService.sendAppointmentNotification(
                            doctor.getUser().getEmail(),
                            "Dr. " + doctor.getUser().getFirstName() + " " + doctor.getUser().getLastName(),
                            date.toString(),
                            timeStr
                    );
                } catch (Exception e) {
                    System.err.println("⚠ Email notification dispatch notice: " + e.getMessage());
                }
            }
        }

        // Real-time notification dispatch to patient's user account
        if (patient.getUser() != null) {
            String patientMsg = "Appointment Confirmed with " + docName +
                                " for " + date + " at " + timeStr + ".";
            notificationService.sendNotification(patient.getUser().getId(), patientMsg);
        }

        // Real-time notification dispatch to all Admin & Receptionist staff accounts
        String staffMsg = "New Appointment Scheduled! Patient: " + ptName + " booked visit with " + docName + " on " + date + " at " + timeStr + ".";
        try {
            userRepository.findAll().forEach(u -> {
                if (u.getRoles() != null) {
                    boolean isStaff = u.getRoles().stream().anyMatch(r -> 
                        r.getName().name().equals("ROLE_ADMIN") || r.getName().name().equals("ROLE_RECEPTIONIST"));
                    if (isStaff) {
                        try {
                            notificationService.sendNotification(u.getId(), staffMsg);
                        } catch (Exception ignored) {}
                    }
                }
            });
        } catch (Exception e) {
            System.err.println("⚠ Staff notification dispatch notice: " + e.getMessage());
        }

        return savedAppointment;
    }

    @Override
    @Transactional
    public Appointment updateStatus(Long id, AppointmentStatus status) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));
        appointment.setStatus(status);
        return appointmentRepository.save(appointment);
    }

    @Override
    @Transactional
    public Appointment reschedule(Long id, LocalDate date, String timeStr) {
        return rescheduleWithReason(id, date, timeStr, "Rescheduled by user request");
    }

    @Override
    @Transactional
    public Appointment rescheduleWithReason(Long id, LocalDate date, String timeStr, String reason) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));
        
        LocalTime time = LocalTime.parse(timeStr);
        Long docId = appointment.getDoctor().getId();
        Long patientId = appointment.getPatient().getId();
        List<Appointment> patientAppts = appointmentRepository.findByPatientId(patientId);

        // 1. Check if patient ALREADY has another scheduled appointment with SAME DOCTOR at new slot
        Optional<Appointment> sameDocConflict = patientAppts.stream()
                .filter(a -> !a.getId().equals(id) &&
                        a.getStatus() == AppointmentStatus.SCHEDULED &&
                        a.getAppointmentDate().equals(date) &&
                        a.getAppointmentTime().equals(time) &&
                        a.getDoctor() != null && a.getDoctor().getId().equals(docId))
                .findFirst();

        if (sameDocConflict.isPresent()) {
            String docName = appointment.getDoctor().getUser() != null ? "Dr. " + appointment.getDoctor().getUser().getFirstName() + " " + appointment.getDoctor().getUser().getLastName() : "this doctor";
            throw new RuntimeException("You already have a scheduled appointment with " + docName + " for this time slot (" + timeStr.substring(0, 5) + "). Please choose a different date or time slot.");
        }

        // 2. Check if patient ALREADY has another scheduled appointment with a DIFFERENT DOCTOR at new slot
        Optional<Appointment> diffDocConflict = patientAppts.stream()
                .filter(a -> !a.getId().equals(id) &&
                        a.getStatus() == AppointmentStatus.SCHEDULED &&
                        a.getAppointmentDate().equals(date) &&
                        a.getAppointmentTime().equals(time) &&
                        (a.getDoctor() == null || !a.getDoctor().getId().equals(docId)))
                .findFirst();

        if (diffDocConflict.isPresent()) {
            Doctor otherDoc = diffDocConflict.get().getDoctor();
            String otherDocName = (otherDoc != null && otherDoc.getUser() != null) ?
                    ("Dr. " + otherDoc.getUser().getFirstName() + " " + otherDoc.getUser().getLastName()) : "another physician";
            throw new RuntimeException("You already have an appointment scheduled with " + otherDocName + " at this exact time slot (" + timeStr.substring(0, 5) + "). Please select a different time slot to avoid overlapping visits.");
        }

        // 3. Check if new date/time slot is already booked for this doctor (excluding this appointment)
        boolean isBooked = appointmentRepository.findAll().stream().anyMatch(a -> 
            !a.getId().equals(id) &&
            a.getDoctor() != null && a.getDoctor().getId().equals(docId) &&
            a.getAppointmentDate().equals(date) &&
            a.getAppointmentTime().equals(time) &&
            a.getStatus() == AppointmentStatus.SCHEDULED
        );

        if (isBooked) {
            String docName = appointment.getDoctor().getUser() != null ? "Dr. " + appointment.getDoctor().getUser().getFirstName() + " " + appointment.getDoctor().getUser().getLastName() : "Doctor";
            throw new RuntimeException(docName + " is not available for this time slot (" + timeStr.substring(0, 5) + "). Already booked.");
        }

        appointment.setAppointmentDate(date);
        appointment.setAppointmentTime(time);
        appointment.setAppointmentDateTime(LocalDateTime.of(date, time));
        if (reason != null && !reason.isBlank()) {
            appointment.setReason(reason);
        }
        appointment.setStatus(AppointmentStatus.SCHEDULED);

        Appointment updated = appointmentRepository.save(appointment);

        // Dispatch notifications
        String ptName = appointment.getPatient() != null && appointment.getPatient().getUser() != null ? 
                appointment.getPatient().getUser().getFirstName() + " " + appointment.getPatient().getUser().getLastName() : "Patient";
        String docName = appointment.getDoctor() != null && appointment.getDoctor().getUser() != null ? 
                "Dr. " + appointment.getDoctor().getUser().getFirstName() + " " + appointment.getDoctor().getUser().getLastName() : "Doctor";

        String msg = "Appointment Rescheduled! Patient: " + ptName + " with " + docName + " to " + date + " at " + timeStr + ". Reason: " + reason;

        // Notify Doctor
        if (appointment.getDoctor() != null && appointment.getDoctor().getUser() != null) {
            try { notificationService.sendNotification(appointment.getDoctor().getUser().getId(), msg); } catch (Exception ignored) {}
        }
        // Notify Patient
        if (appointment.getPatient() != null && appointment.getPatient().getUser() != null) {
            try { notificationService.sendNotification(appointment.getPatient().getUser().getId(), "Your appointment with " + docName + " has been rescheduled to " + date + " at " + timeStr); } catch (Exception ignored) {}
        }
        // Notify Staff
        try {
            userRepository.findAll().forEach(u -> {
                if (u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName().name().equals("ROLE_ADMIN") || r.getName().name().equals("ROLE_RECEPTIONIST"))) {
                    try { notificationService.sendNotification(u.getId(), msg); } catch (Exception ignored) {}
                }
            });
        } catch (Exception ignored) {}

        return updated;
    }

    @Override
    @Transactional
    public void cancelAppointment(Long id) {
        cancelAppointmentWithReason(id, "Cancelled by user request");
    }

    @Override
    @Transactional
    public void cancelAppointmentWithReason(Long id, String reason) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));
        
        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setCancellationReason(reason != null && !reason.isBlank() ? reason : "Cancelled by user");
        appointmentRepository.save(appointment);

        String ptName = appointment.getPatient() != null && appointment.getPatient().getUser() != null ? 
                appointment.getPatient().getUser().getFirstName() + " " + appointment.getPatient().getUser().getLastName() : "Patient";
        String docName = appointment.getDoctor() != null && appointment.getDoctor().getUser() != null ? 
                "Dr. " + appointment.getDoctor().getUser().getFirstName() + " " + appointment.getDoctor().getUser().getLastName() : "Doctor";

        String msg = "Appointment Cancelled! Patient: " + ptName + " with " + docName + " on " + appointment.getAppointmentDate() + " at " + appointment.getAppointmentTime() + ". Reason: " + reason;

        // Notify Doctor
        if (appointment.getDoctor() != null && appointment.getDoctor().getUser() != null) {
            try { notificationService.sendNotification(appointment.getDoctor().getUser().getId(), msg); } catch (Exception ignored) {}
        }
        // Notify Patient
        if (appointment.getPatient() != null && appointment.getPatient().getUser() != null) {
            try { notificationService.sendNotification(appointment.getPatient().getUser().getId(), "Your appointment with " + docName + " has been cancelled. Reason: " + reason); } catch (Exception ignored) {}
        }
        // Notify Staff
        try {
            userRepository.findAll().forEach(u -> {
                if (u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName().name().equals("ROLE_ADMIN") || r.getName().name().equals("ROLE_RECEPTIONIST"))) {
                    try { notificationService.sendNotification(u.getId(), msg); } catch (Exception ignored) {}
                }
            });
        } catch (Exception ignored) {}
    }
}
