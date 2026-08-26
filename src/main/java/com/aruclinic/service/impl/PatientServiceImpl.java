package com.aruclinic.service.impl;

import com.aruclinic.entity.Patient;
import com.aruclinic.repository.PatientRepository;
import com.aruclinic.service.PatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PatientServiceImpl implements PatientService {

    @Autowired
    private PatientRepository patientRepository;

    @Override
    public List<Patient> findAll() { return patientRepository.findAll(); }

    @Override
    public Optional<Patient> findById(Long id) { return patientRepository.findById(id); }

    @Override
    public Optional<Patient> findByUserId(Long userId) { return patientRepository.findByUserId(userId); }

    @Override
    public Patient save(Patient patient) { return patientRepository.save(patient); }

    @Override
    public Patient updatePatient(Long id, Patient updated) {
        Patient existing = patientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Patient not found"));
        if (updated.getDateOfBirth() != null) existing.setDateOfBirth(updated.getDateOfBirth());
        if (updated.getGender() != null) existing.setGender(updated.getGender());
        if (updated.getBloodGroup() != null) existing.setBloodGroup(updated.getBloodGroup());
        if (updated.getEmergencyContact() != null) existing.setEmergencyContact(updated.getEmergencyContact());
        return patientRepository.save(existing);
    }

    @Override
    public List<Patient> searchPatients(String query) {
        if (query == null || query.trim().isEmpty()) {
            return patientRepository.findAll();
        }
        return patientRepository.searchPatients(query.trim());
    }
}
