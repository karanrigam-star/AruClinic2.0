package com.aruclinic.service;

import com.aruclinic.entity.Doctor;
import java.util.List;
import java.util.Optional;

public interface DoctorService {
    List<Doctor> findAll();
    Optional<Doctor> findById(Long id);
    Optional<Doctor> findByUserId(Long userId);
    List<Doctor> findByDepartment(String department);
    Doctor save(Doctor doctor);
}
