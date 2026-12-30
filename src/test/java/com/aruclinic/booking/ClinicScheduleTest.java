package com.aruclinic.booking;

import com.aruclinic.entity.*;
import com.aruclinic.repository.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.*;
import org.springframework.test.util.ReflectionTestUtils;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest(showSql=false, properties={"spring.flyway.enabled=false","spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect","spring.datasource.driverClassName=org.h2.Driver",
        "spring.datasource.url=jdbc:h2:mem:test","spring.datasource.password=test","spring.datasource.username=sa"})
@Import(ClinicSchedule.class)
@Transactional(propagation=Propagation.NOT_SUPPORTED)
class ClinicScheduleTest {
    @Autowired ClinicSchedule schedule;
    @Autowired RoleRepository roles;
    @Autowired PatientRepository patients;
    @Autowired AppointmentRepository visits;

    @BeforeEach void setup() {
        visits.deleteAll();
        patients.deleteAll();
        if (roles.findByName(RoleName.ROLE_PATIENT).isEmpty()) {
            Role r = new Role();
            r.setName(RoleName.ROLE_PATIENT);
            roles.saveAndFlush(r);
        }
    }

    GuestRequest form(String phone) {
        return new GuestRequest("Demo", "Patient", 102, phone, "Test Road", "791113",
                "Naharlagun", "Papum Pare", "Arunachal Pradesh");
    }

    @Test void weekendAndCancelledSlots() {
        LocalDate sat = LocalDate.of(2027, 1, 2);
        var busy = new ArrayList<Appointment>();
        for (LocalTime t : ClinicSchedule.TIMES) {
            assertEquals(sat.atTime(t), ClinicSchedule.next(sat.atStartOfDay(), busy));
            Appointment visit = new Appointment();
            visit.setAppointmentDate(sat);
            visit.setAppointmentTime(t);
            visit.setStatus(AppointmentStatus.CONFIRMED);
            busy.add(visit);
        }
        assertEquals(sat.plusDays(2).atTime(9,30), ClinicSchedule.next(sat.atStartOfDay(), busy));
        busy.get(2).setStatus(AppointmentStatus.CANCELLED);
        assertEquals(sat.atTime(12,30), ClinicSchedule.next(sat.atTime(11,0), busy));
        assertEquals(sat.plusDays(2).atTime(9,30), ClinicSchedule.next(sat.atTime(17,30), List.of()));
        assertEquals(sat.atTime(11,0), ClinicSchedule.next(sat.atTime(9,30), List.of()));
    }

    @Test void competingGuestsAndRetries() throws Exception {
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> { start.await(); return schedule.reserve(form("9000000001")); });
            var b = pool.submit(() -> { start.await(); return schedule.reserve(form("9000000002")); });
            start.countDown();
            assertNotEquals(a.get(15, TimeUnit.SECONDS), b.get(15, TimeUnit.SECONDS));
        }
        assertThrows(ClinicSchedule.BookingConflict.class, () -> schedule.reserve(form("9000000001")));
        assertEquals(2, visits.count());
        assertEquals(2, patients.count());
        assertNull(patients.findAll().get(0).getUser());
        assertEquals(102, patients.findAll().get(0).getGuestAge());
        assertEquals(2, patients.searchPatients("Demo").size());
    }

    @Test void providerFailureDoesNotLoseVisitOrSuppressOtherChannel() {
        var calls = new ArrayList<String>();
        BookingMessages messages = new BookingMessages() {
            @Override String submit(String endpoint, Map<String,Object> body) {
                calls.add(endpoint);
                if (endpoint.startsWith("transactional")) {
                    assertEquals("919000000003", body.get("recipient"));
                    assertTrue(body.get("content").toString().contains("IST"));
                    return "failed";
                }
                assertEquals(List.of("919000000003"), body.get("contactNumbers"));
                assertTrue(body.get("params").toString().contains("IST"));
                return "accepted";
            }
        };
        for (String field : List.of("key","smsSender","waSender","template"))
            ReflectionTestUtils.setField(messages,field,"123");
        var response = new GuestBookingController(schedule,messages).book(form("9000000003"));
        assertEquals(201,response.getStatusCode().value());
        assertEquals(2,calls.size());
        assertEquals(1,visits.count());
        assertFalse(response.getBody().toString().contains("9000000003"));
    }
}
