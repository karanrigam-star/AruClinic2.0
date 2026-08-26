package com.aruclinic.repository;

import com.aruclinic.entity.Bill;
import com.aruclinic.entity.Doctor;
import com.aruclinic.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {
    List<Bill> findByPatient(Patient patient);
    List<Bill> findByPatientId(Long patientId);
    List<Bill> findByDoctor(Doctor doctor);
    List<Bill> findByDoctorId(Long doctorId);
    List<Bill> findByStatus(String status);
}
