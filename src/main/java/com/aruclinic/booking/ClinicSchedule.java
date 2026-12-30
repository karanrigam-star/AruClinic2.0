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
    static final List<LocalTime> TIMES = java.util.stream.IntStream.rangeClosed(19, 38)
            .filter(i -> i <= 25 || i >= 30)
            .mapToObj(i -> LocalTime.of(i / 2, i % 2 * 30)).toList();
    public record Day(String date, boolean closed, List<String> times) {}
    private static final int DAYS = 5;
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

    static List<Day> openings(LocalDateTime now, List<Appointment> records) {
        Set<LocalDateTime> taken = new HashSet<>();
        for (Appointment a : records) {
            if (a.getStatus() != AppointmentStatus.CANCELLED)
                taken.add(a.getAppointmentDate().atTime(a.getAppointmentTime()));
        }
        List<Day> result = new ArrayList<>();
        for (int i = 0; i < DAYS; i++) {
            LocalDate date = now.toLocalDate().plusDays(i);
            boolean closed = date.getDayOfWeek() == DayOfWeek.SUNDAY;
            List<String> times = closed ? List.of() : TIMES.stream()
                    .filter(t -> date.atTime(t).isAfter(now) && !taken.contains(date.atTime(t)))
                    .map(LocalTime::toString).toList();
            result.add(new Day(date.toString(), closed, times));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<Day> availability() {
        LocalDateTime now = LocalDateTime.now(IST);
        return openings(now, visits.findByAppointmentDateBetween(now.toLocalDate(),
                now.toLocalDate().plusDays(DAYS - 1)));
    }

    public static void validateVisitTime(LocalDate day, LocalTime time) {
        if (!TIMES.contains(time) || day.getDayOfWeek() == DayOfWeek.SUNDAY
                || !day.atTime(time).isAfter(LocalDateTime.now(IST))) {
            throw new IllegalArgumentException("Select a future clinic slot, Monday to Saturday.");
        }
    }

    @Transactional
    public LocalDateTime reserve(GuestRequest form) {
        lock();
        LocalDateTime now = LocalDateTime.now(IST);
        List<Appointment> records = visits.findByAppointmentDateBetween(now.toLocalDate(), now.toLocalDate().plusDays(DAYS - 1));
        boolean open = openings(now, records).stream().anyMatch(day ->
                day.date().equals(form.date().toString()) && day.times().contains(form.time().toString()));
        if (!open) throw new BookingConflict("This time is no longer available. Choose another slot.");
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
        LocalDateTime slot = form.date().atTime(form.time());
        Patient patient = Patient.builder().guestFirstName(form.firstName().strip())
                .guestLastName(form.lastName().strip()).guestPhone(form.phone()).guestAge(form.age()).gender(form.gender())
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
        visit.setPaymentPreference(form.paymentPreference());
        visit.setAppointmentFee(form.fee());
        visits.saveAndFlush(visit);
        return slot;
    }

    static class BookingConflict extends RuntimeException {
        BookingConflict(String message) { super(message); }
    }
}
