package com.aruclinic.booking;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/guest")
@RequiredArgsConstructor
public class GuestBookingController {
    private final ClinicSchedule schedule;
    private final BookingMessages messages;
    private static final DateTimeFormatter FORMAT =
            DateTimeFormatter.ofPattern("EEE, d MMM uuuu 'at' h:mm a 'IST'", Locale.ENGLISH);

    @GetMapping("/availability")
    public ResponseEntity<?> preview() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(schedule.availability());
    }

    @PostMapping("/appointments")
    public ResponseEntity<?> book(@Valid @RequestBody GuestRequest form) {
        // reserve() commits before any external call. A provider outage never rolls back a visit.
        String slot = FORMAT.format(schedule.reserve(form));
        var delivery = messages.send(form.phone(), slot);
        return ResponseEntity.status(201).cacheControl(CacheControl.noStore())
                .body(Map.of("slot", slot, "paymentPreference", form.paymentPreference(), "appointmentFee", form.fee(), "sms", delivery.sms(), "whatsapp", delivery.whatsapp()));
    }

    @ExceptionHandler(ClinicSchedule.BookingConflict.class)
    ResponseEntity<?> conflict(ClinicSchedule.BookingConflict ex) {
        return ResponseEntity.status(409).body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class,
            org.springframework.http.converter.HttpMessageNotReadableException.class})
    ResponseEntity<?> badForm() {
        return ResponseEntity.badRequest().body(Map.of("message", "Check the selected slot, personal details and fee option."));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<?> failure() {
        return ResponseEntity.internalServerError().body(Map.of("message", "Please check with the clinic before trying again."));
    }
}
