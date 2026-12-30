package com.aruclinic.security;

import com.aruclinic.repository.*;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import java.util.Arrays;
import java.util.Map;

@Component("accessGuard")
public class AccessGuard {
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final BillRepository bills;
    private final PrescriptionRepository prescriptions;

    public AccessGuard(PatientRepository patients, DoctorRepository doctors,
                       AppointmentRepository appointments, BillRepository bills,
                       PrescriptionRepository prescriptions) {
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.bills = bills;
        this.prescriptions = prescriptions;
    }

    public boolean isStaff(Authentication auth) {
        return hasRole(auth, "ROLE_ADMIN", "ROLE_RECEPTIONIST", "ROLE_DOCTOR");
    }

    public boolean isClinicalStaff(Authentication auth) {
        return hasRole(auth, "ROLE_ADMIN", "ROLE_DOCTOR");
    }

    public boolean isAdminOrReceptionist(Authentication auth) {
        return hasRole(auth, "ROLE_ADMIN", "ROLE_RECEPTIONIST");
    }

    private boolean hasRole(Authentication auth, String... roles) {
        return auth != null && auth.isAuthenticated() &&
                auth.getAuthorities().stream().anyMatch(a -> Arrays.asList(roles).contains(a.getAuthority()));
    }

    private boolean sameUser(Authentication auth, String email) {
        return auth != null && auth.isAuthenticated() && email != null && email.equalsIgnoreCase(auth.getName());
    }

    public boolean canReadUser(Long userId, Authentication auth) {
        return isAdminOrReceptionist(auth) || (
                userId != null && (patients.findByUserId(userId)
                        .map(p -> p.getUser() != null && sameUser(auth, p.getUser().getEmail())).orElse(false) ||
                doctors.findByUserId(userId)
                        .map(d -> sameUser(auth, d.getUser().getEmail())).orElse(false)));
    }

    public boolean canReadPatient(Long patientId, Authentication auth) {
        return isStaff(auth) || (patientId != null && patients.findById(patientId)
                .map(p -> p.getUser() != null && sameUser(auth, p.getUser().getEmail())).orElse(false));
    }

    public boolean canReadDoctor(Long doctorId, Authentication auth) {
        return isAdminOrReceptionist(auth) || (doctorId != null && doctors.findById(doctorId)
                .map(d -> sameUser(auth, d.getUser().getEmail())).orElse(false));
    }

    public boolean canReadAppointment(Long id, Authentication auth) {
        return id != null && appointments.findById(id).map(a ->
                isAdminOrReceptionist(auth) ||
                (a.getDoctor() != null && sameUser(auth, a.getDoctor().getUser().getEmail())) ||
                (a.getPatient() != null && a.getPatient().getUser() != null && sameUser(auth, a.getPatient().getUser().getEmail()))
        ).orElse(false);
    }

    public boolean canReadBill(Long id, Authentication auth) {
        return id != null && bills.findById(id).map(b ->
                isAdminOrReceptionist(auth) ||
                (b.getDoctor() != null && sameUser(auth, b.getDoctor().getUser().getEmail())) ||
                (b.getPatient() != null && b.getPatient().getUser() != null && sameUser(auth, b.getPatient().getUser().getEmail()))
        ).orElse(false);
    }

    public boolean canReadPrescription(Long id, Authentication auth) {
        return id != null && prescriptions.findById(id).map(p ->
                isClinicalStaff(auth) ||
                (p.getPatient() != null && p.getPatient().getUser() != null && sameUser(auth, p.getPatient().getUser().getEmail()))
        ).orElse(false);
    }

    public boolean canBookAppointment(Map<String, Object> request, Authentication auth) {
        if (isAdminOrReceptionist(auth)) return true;
        if (request == null || request.get("patientId") == null) return false;
        try {
            return canReadPatient(Long.valueOf(request.get("patientId").toString()), auth);
        } catch (NumberFormatException ex) {
            return false;
        }
    }

    public boolean canCreatePrescription(Map<String, Object> request, Authentication auth) {
        if (hasRole(auth, "ROLE_ADMIN")) return true;
        if (!hasRole(auth, "ROLE_DOCTOR") || request == null || request.get("doctorId") == null) return false;
        try {
            return canReadDoctor(Long.valueOf(request.get("doctorId").toString()), auth);
        } catch (NumberFormatException ex) {
            return false;
        }
    }
}
