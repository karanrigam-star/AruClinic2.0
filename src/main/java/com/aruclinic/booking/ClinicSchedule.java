package com.aruclinic.booking;

import com.aruclinic.entity.*;
import com.aruclinic.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ClinicSchedule {
    static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    static final List<LocalTime> TIMES = List.of(LocalTime.of(9,30), LocalTime.of(11,0),
            LocalTime.of(12,30), LocalTime.of(15,30), LocalTime.of(17,30));
    private final AppointmentRepository visits;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final RoleRepository roles;

    // The seeded patient role is a single permanent row even when the calendar is empty.
    // Every scheduling writer takes this DB lock before reading availability.
    public void lock() {
        roles.lockByName(RoleName.ROLE_PATIENT).orElseThrow();
    }

    public void checkSlot(LocalDate day, LocalTime time, Long doctor, Long except) {
        boolean busy = visits.findByAppointmentDate(day).stream().anyMatch(a ->
                a.getStatus() != AppointmentStatus.CANCELLED && !a.getId().equals(except)
                && a.getAppointmentTime().equals(time)
                && (TIMES.contains(time) || doctor == null || a.getDoctor() == null
                    || doctor.equals(a.getDoctor().getId())));
        if (busy) throw new IllegalArgumentException("This slot is already booked.");
    }

    static LocalDateTime next(LocalDateTime now, List<Appointment> records) {
        Set<LocalDateTime> taken = new HashSet<>();
        for (Appointment a : records) {
            if (a.getStatus() != AppointmentStatus.CANCELLED)
                taken.add(a.getAppointmentDate().atTime(a.getAppointmentTime()));
        }
        for (int i = 0; i < 90; i++) {
            LocalDate day = now.toLocalDate().plusDays(i);
            if (day.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
            for (LocalTime t : TIMES) {
                LocalDateTime slot = day.atTime(t);
                if (slot.isAfter(now) && !taken.contains(slot)) return slot;
            }
        }
        throw new BookingConflict("No openings in the next 90 days. Please contact the clinic.");
    }

    private List<Appointment> calendar(LocalDate day) {
        return visits.findByAppointmentDateBetween(day, day.plusDays(89));
    }

    @Transactional(readOnly = true)
    public LocalDateTime preview() {
        LocalDateTime now = LocalDateTime.now(IST);
        return next(now, calendar(now.toLocalDate()));
    }

    @Transactional
    public LocalDateTime reserve(GuestRequest form) {
        lock();
        LocalDateTime now = LocalDateTime.now(IST);
        List<Appointment> records = calendar(now.toLocalDate());
        int upcoming = 0;
        for (Appointment a : records) {
            if (a.getStatus() == AppointmentStatus.CANCELLED ||
                    !a.getAppointmentDate().atTime(a.getAppointmentTime()).isAfter(now)) continue;
            Patient p = a.getPatient();
            if (!form.phone().equals(p.getGuestPhone())) continue;
            if (++upcoming >= 5 || (form.firstName().strip().equalsIgnoreCase(p.getGuestFirstName())
                    && form.lastName().strip().equalsIgnoreCase(p.getGuestLastName())
                    && form.age().equals(p.getGuestAge()))) {
                throw new BookingConflict("Unable to add another visit. Please check with the clinic before booking again.");
            }
        }
        LocalDateTime slot = next(now, records);
        Patient patient = Patient.builder().guestFirstName(form.firstName().strip())
                .guestLastName(form.lastName().strip()).guestPhone(form.phone()).guestAge(form.age())
                .addressLine(form.address().strip()).pincode(form.pincode()).city(form.city())
                .district(form.district()).state(form.state()).build();
        Appointment visit = new Appointment();
        visit.setPatient(patients.save(patient));
        // Leave the visit in the clinic queue when no clinician has been registered.
        visit.setDoctor(doctors.findFirstByUserIsNotNullOrderByIdAsc().orElse(null));
        visit.setAppointmentDateTime(slot);
        visit.setAppointmentDate(slot.toLocalDate());
        visit.setAppointmentTime(slot.toLocalTime());
        visit.setStatus(AppointmentStatus.SCHEDULED);
        visit.setReason("Guest booking");
        visits.saveAndFlush(visit);
        return slot;
    }

    static class BookingConflict extends RuntimeException {
        BookingConflict(String message) { super(message); }
    }
}
