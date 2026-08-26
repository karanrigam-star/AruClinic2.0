package com.aruclinic.service.impl;

import com.aruclinic.entity.Doctor;
import com.aruclinic.repository.DoctorRepository;
import com.aruclinic.service.DoctorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DoctorServiceImpl implements DoctorService {

    @Autowired
    private DoctorRepository doctorRepository;

    @Override
    public List<Doctor> findAll() { return doctorRepository.findAll(); }

    @Override
    public Optional<Doctor> findById(Long id) { return doctorRepository.findById(id); }

    @Override
    public Optional<Doctor> findByUserId(Long userId) { return doctorRepository.findByUserId(userId); }

    @Override
    public List<Doctor> findByDepartment(String department) { return doctorRepository.findByDepartment(department); }

    @Override
    public Doctor save(Doctor doctor) { return doctorRepository.save(doctor); }
}
