package com.aruclinic.service.impl;

import com.aruclinic.entity.*;
import com.aruclinic.repository.*;
import com.aruclinic.service.PrescriptionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class PrescriptionServiceImpl implements PrescriptionService {

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Override
    public List<Prescription> findAll() { return prescriptionRepository.findAll(); }

    @Override
    public Optional<Prescription> findById(Long id) { return prescriptionRepository.findById(id); }

    @Override
    public List<Prescription> findByPatientId(Long patientId) { return prescriptionRepository.findByPatientId(patientId); }

    @Override
    public List<Prescription> findByDoctorId(Long doctorId) { return prescriptionRepository.findByDoctorId(doctorId); }

    @Override
    @Transactional
    public Prescription createPrescription(Long patientId, Long doctorId, LocalDate prescriptionDate,
                                            String symptoms, String diagnosis, String advice,
                                            LocalDate followUpDate, List<PrescriptionItem> items) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found"));
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new RuntimeException("Doctor not found"));

        Prescription prescription = new Prescription();
        prescription.setPatient(patient);
        prescription.setDoctor(doctor);
        prescription.setPrescriptionDate(prescriptionDate != null ? prescriptionDate : LocalDate.now());
        prescription.setStatus("ACTIVE");
        prescription.setSymptoms(symptoms);
        prescription.setDiagnosis(diagnosis);
        prescription.setAdvice(advice);
        prescription.setFollowUpDate(followUpDate);

        if (items != null) {
            for (PrescriptionItem item : items) {
                item.setPrescription(prescription);
            }
            prescription.setItems(items);
        }

        return prescriptionRepository.save(prescription);
    }
}
