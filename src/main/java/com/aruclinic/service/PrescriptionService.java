package com.aruclinic.service;

import com.aruclinic.entity.Prescription;
import com.aruclinic.entity.PrescriptionItem;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PrescriptionService {
    List<Prescription> findAll();
    Optional<Prescription> findById(Long id);
    List<Prescription> findByPatientId(Long patientId);
    List<Prescription> findByDoctorId(Long doctorId);
    Prescription createPrescription(Long patientId, Long doctorId, LocalDate prescriptionDate,
                                     String symptoms, String diagnosis, String advice,
                                     LocalDate followUpDate, List<PrescriptionItem> items);
}
