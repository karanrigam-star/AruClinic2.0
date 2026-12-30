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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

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

    LocalDate day() {
        LocalDate d = LocalDate.now(ClinicSchedule.IST).plusDays(1);
        return d.getDayOfWeek() == DayOfWeek.SUNDAY ? d.plusDays(1) : d;
    }

    GuestRequest form(String phone) {
        return request(phone, day(), LocalTime.of(15,30), "NOW");
    }

    GuestRequest request(String phone, LocalDate date, LocalTime time, String choice) {
        return new GuestRequest("Demo", "Patient", 102, phone, "Test Road", "791113",
                "Naharlagun", "Papum Pare", "Arunachal Pradesh", "F", date, time, choice);
    }

    @Test void exactFiveDayWindow() {
        LocalDate sat = LocalDate.of(2027, 1, 2);
        var days = ClinicSchedule.openings(sat.atTime(12,0), List.of());
        assertEquals(5, days.size());
        assertEquals("2027-01-06", days.get(4).date());
        assertEquals("12:30", days.getFirst().times().getFirst());
        assertFalse(days.getFirst().times().contains("12:00"));
        assertTrue(days.get(1).closed());
        assertTrue(days.get(1).times().isEmpty());
        assertEquals(List.of("09:30","10:00","10:30","11:00","11:30","12:00","12:30",
                "15:00","15:30","16:00","16:30","17:00","17:30","18:00","18:30","19:00"),
                days.get(2).times());
        assertTrue(ClinicSchedule.openings(sat.atTime(19,0),List.of()).getFirst().times().isEmpty());
    }

    @Test void rejectedTimesLeaveNoPatient() {
        for (LocalDateTime invalid : List.of(day().atTime(13,0), day().atTime(15,31),
                LocalDate.now(ClinicSchedule.IST).plusDays(5).atTime(10,0), day().minusDays(4).atTime(10,0))) {
            assertThrows(ClinicSchedule.BookingConflict.class, () -> schedule.reserve(
                    request("9000000002",invalid.toLocalDate(),invalid.toLocalTime(),"CLINIC")));
        }
        assertEquals(0, patients.count());
    }

    @Test void competingGuestsNeverReceiveDifferentTimesSilently() throws Exception {
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var futures = new ArrayList<Future<LocalDateTime>>();
            for (String phone : List.of("9000000001","9000000002")) {
                futures.add(pool.submit(() -> {
                    start.await();
                    try { return schedule.reserve(form(phone)); }
                    catch (ClinicSchedule.BookingConflict expected) { return null; }
                }));
            }
            start.countDown();
            var results = new ArrayList<LocalDateTime>();
            for (var f : futures) results.add(f.get(15,TimeUnit.SECONDS));
            assertEquals(1, Collections.frequency(results,day().atTime(15,30)));
            assertEquals(1, Collections.frequency(results,null));
        }
        assertEquals(1, visits.count());
        assertEquals(1, patients.count());
        Appointment visit = visits.findAll().getFirst();
        assertEquals(200, visit.getAppointmentFee());
        assertEquals("NOW", visit.getPaymentPreference());
        assertEquals("F", visit.getPatient().getGender());
        assertNull(visit.getPatient().getUser());
        assertEquals(102, visit.getPatient().getGuestAge());
        assertEquals(1, patients.searchPatients("Demo").size());
        assertThrows(ClinicSchedule.BookingConflict.class, () -> schedule.reserve(
                request(visit.getPatient().getGuestPhone(), day(), LocalTime.of(16,0), "CLINIC")));
    }

    @Test void confirmedBlockedCancelledReleasedAndFeeSaved() {
        schedule.reserve(form("9000000001"));
        Appointment a = visits.findAll().getFirst();
        a.setStatus(AppointmentStatus.CONFIRMED);
        visits.saveAndFlush(a);
        assertFalse(availableAt1530());
        a.setStatus(AppointmentStatus.CANCELLED);
        visits.saveAndFlush(a);
        assertTrue(availableAt1530());
        schedule.reserve(request("9000000004",day(), LocalTime.of(15,30), "CLINIC"));
        assertEquals(300, visits.findByStatus(AppointmentStatus.SCHEDULED).getFirst().getAppointmentFee());
    }

    boolean availableAt1530() {
        return schedule.availability().stream()
                .anyMatch(d -> d.date().equals(day().toString()) && d.times().contains("15:30"));
    }

    @Test void guestHttpSelectionAndAdminRecord() throws Exception {
        BookingMessages noDelivery = new BookingMessages() {
            @Override public Delivery send(String phone, String slot) {
                return new Delivery("unavailable", "unavailable");
            }
        };
        var mvc = MockMvcBuilders.standaloneSetup(new GuestBookingController(schedule,noDelivery)).build();
        String body = """
            {"firstName":"Demo","lastName":"Patient","age":24,"gender":"M",
             "phone":"9000000005","address":"Test Road","pincode":"791111",
             "date":"%s","time":"15:30","paymentPreference":"CLINIC"}
            """.formatted(day());
        mvc.perform(get("/api/guest/availability")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5));
        mvc.perform(post("/api/guest/appointments").contentType("application/json")
                .content(body.replace("CLINIC","PAID"))).andExpect(status().isBadRequest());
        mvc.perform(post("/api/guest/appointments").contentType("application/json")
                .content(body.replace("M","X"))).andExpect(status().isBadRequest());
        mvc.perform(post("/api/guest/appointments").contentType("application/json").content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.appointmentFee").value(300))
                .andExpect(jsonPath("$.paymentPreference").value("CLINIC"));
        mvc.perform(post("/api/guest/appointments").contentType("application/json").content(body))
                .andExpect(status().isConflict());
        var mapper = new com.fasterxml.jackson.databind.ObjectMapper().findAndRegisterModules()
                .disable(com.fasterxml.jackson.databind.SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        var json = mapper.readTree(mapper.writeValueAsString(visits.findAll().getFirst()));
        assertEquals(day().toString(),json.get("appointmentDate").asText());
        assertTrue(json.get("appointmentTime").asText().startsWith("15:30"));
        assertEquals("M",json.get("patient").get("gender").asText());
        assertEquals("CLINIC",json.get("paymentPreference").asText());
        assertEquals(300,json.get("appointmentFee").asInt());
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
        assertTrue(response.getBody().toString().contains("3:30 PM IST"));
        assertEquals(1,visits.count());
        assertFalse(response.getBody().toString().contains("9000000003"));
    }
}
