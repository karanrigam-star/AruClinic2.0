package com.aruclinic.service;

import com.aruclinic.entity.Appointment;
import com.aruclinic.entity.AppointmentStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AppointmentService {
    List<Appointment> findAll();
    Optional<Appointment> findById(Long id);
    List<Appointment> findByPatientId(Long patientId);
    List<Appointment> findByDoctorId(Long doctorId);
    List<Appointment> findByDate(LocalDate date);
    Appointment createAppointment(Long patientId, Long doctorId, LocalDate date, String time, String reason);
    Appointment updateStatus(Long id, AppointmentStatus status);
    Appointment reschedule(Long id, LocalDate date, String time);
    Appointment rescheduleWithReason(Long id, LocalDate date, String time, String reason);
    void cancelAppointment(Long id);
    void cancelAppointmentWithReason(Long id, String reason);
}
