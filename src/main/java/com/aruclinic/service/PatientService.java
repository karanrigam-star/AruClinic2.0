package com.aruclinic.service;

import com.aruclinic.entity.Patient;
import java.util.List;
import java.util.Optional;

public interface PatientService {
    List<Patient> findAll();
    Optional<Patient> findById(Long id);
    Optional<Patient> findByUserId(Long userId);
    Patient save(Patient patient);
    Patient updatePatient(Long id, Patient updated);
    List<Patient> searchPatients(String query);
}
