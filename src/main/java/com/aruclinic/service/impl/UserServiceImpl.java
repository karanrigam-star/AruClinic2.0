package com.aruclinic.service.impl;

import com.aruclinic.dto.RegisterRequest;
import com.aruclinic.entity.*;
import com.aruclinic.repository.*;
import com.aruclinic.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private ReceptionistRepository receptionistRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public User registerUser(RegisterRequest request) {
        String roleStr = request.getRole() != null ? request.getRole().toUpperCase() : "ROLE_PATIENT";
        if (!roleStr.startsWith("ROLE_")) {
            roleStr = "ROLE_" + roleStr;
        }

        RoleName parsedRoleName;
        try {
            parsedRoleName = RoleName.valueOf(roleStr);
        } catch (IllegalArgumentException e) {
            parsedRoleName = RoleName.ROLE_PATIENT;
        }

        final RoleName roleName = parsedRoleName;

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email is already registered: " + request.getEmail());
        }

        User user = new User();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEmail(request.getEmail());
        user.setMobileNumber(request.getMobileNumber());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        Role role = roleRepository.findByName(roleName)
                .orElseGet(() -> {
                    Role newRole = new Role();
                    newRole.setName(roleName);
                    return roleRepository.save(newRole);
                });

        user.setRoles(Collections.singleton(role));
        User savedUser = userRepository.save(user);

        // Create profile based on role
        if (roleName == RoleName.ROLE_PATIENT) {
            Patient patient = new Patient();
            patient.setUser(savedUser);
            try {
                patient.setDateOfBirth(request.getDateOfBirth() != null ? LocalDate.parse(request.getDateOfBirth()) : LocalDate.of(1995, 1, 1));
            } catch (Exception e) {
                patient.setDateOfBirth(LocalDate.of(1995, 1, 1));
            }
            patient.setGender(request.getGender() != null ? request.getGender() : "Male");
            patient.setBloodGroup(request.getBloodGroup() != null ? request.getBloodGroup() : "O+");
            patient.setAddressLine(request.getAddressLine());
            patient.setPincode(request.getPincode());
            patient.setCity(request.getCity());
            patient.setDistrict(request.getDistrict());
            patient.setState(request.getState());
            patient.setEmergencyContactName(request.getEmergencyContactName());
            patient.setEmergencyContact(request.getEmergencyContactPhone() != null ? request.getEmergencyContactPhone() : request.getMobileNumber());
            patientRepository.save(patient);
        } else if (roleName == RoleName.ROLE_DOCTOR) {
            Doctor doctor = new Doctor();
            doctor.setUser(savedUser);
            doctor.setQualification(request.getQualification() != null ? request.getQualification() : "MBBS, MD");
            doctor.setExperienceYears(request.getExperienceYears() != null ? request.getExperienceYears() : 5);
            doctor.setDepartment(request.getDepartment() != null ? request.getDepartment() : "General Medicine");
            doctorRepository.save(doctor);
        } else if (roleName == RoleName.ROLE_RECEPTIONIST) {
            Receptionist receptionist = new Receptionist();
            receptionist.setUser(savedUser);
            receptionist.setPosition(request.getPosition() != null ? request.getPosition() : "Front Desk Executive");
            receptionistRepository.save(receptionist);
        }

        return savedUser;
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    @Override
    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    @Override
    public List<User> findAllUsers() {
        return userRepository.findAll();
    }

    @Override
    @Transactional
    public User updateUser(Long id, User updatedUser) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
        if (updatedUser.getFirstName() != null) user.setFirstName(updatedUser.getFirstName());
        if (updatedUser.getLastName() != null) user.setLastName(updatedUser.getLastName());
        if (updatedUser.getMobileNumber() != null) user.setMobileNumber(updatedUser.getMobileNumber());
        return userRepository.save(user);
    }

    @Override
    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id).orElse(null);
        if (user == null) return;

        // 1. Delete associated Patient records if patient
        patientRepository.findByUserId(id).ifPresent(p -> {
            billRepository.deleteAll(billRepository.findByPatientId(p.getId()));
            prescriptionRepository.deleteAll(prescriptionRepository.findByPatientId(p.getId()));
            appointmentRepository.deleteAll(appointmentRepository.findByPatientId(p.getId()));
            patientRepository.delete(p);
        });

        // 2. Delete associated Doctor records if doctor
        doctorRepository.findByUserId(id).ifPresent(d -> {
            billRepository.deleteAll(billRepository.findByDoctorId(d.getId()));
            prescriptionRepository.deleteAll(prescriptionRepository.findByDoctorId(d.getId()));
            appointmentRepository.deleteAll(appointmentRepository.findByDoctorId(d.getId()));
            doctorRepository.delete(d);
        });

        // 3. Delete associated Receptionist records if receptionist
        receptionistRepository.findByUserId(id).ifPresent(receptionistRepository::delete);

        // 4. Clear roles and delete user
        user.getRoles().clear();
        userRepository.save(user);
        userRepository.delete(user);
    }

    @Override
    @Transactional
    public void changePassword(String email, String oldPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new RuntimeException("Current password does not match");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void resetPassword(String email, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}
