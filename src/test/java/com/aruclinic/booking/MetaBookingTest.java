package com.aruclinic.booking;

import java.net.http.*;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class MetaBookingTest {
    @Test void testModeIsIsolatedAndRequiresMatchingRecipient() {
        var calls = new AtomicInteger();
        HttpResponse<String> response = mock(HttpResponse.class);
        var messages = new BookingMessages() {
            @Override String submit(String path, Map<String,Object> body) {
                throw new AssertionError("Unexpected Brevo request");
            }
            @Override HttpResponse<String> postMeta(HttpRequest request) {
                assertEquals("https://graph.facebook.com/v23.0/123456789/messages", request.uri().toString());
                assertEquals("Bearer fake", request.headers().firstValue("Authorization").orElseThrow());
                calls.incrementAndGet();
                return response;
            }
        };
        for (String field : new String[]{"key","smsSender","waSender","template"})
            ReflectionTestUtils.setField(messages, field, "123");
        ReflectionTestUtils.setField(messages, "metaRecipient", "+919000000003");
        String slot = "Thu, 31 Dec 2026 at 3:30 PM IST";
        assertEquals("unavailable", messages.send("9000000003", slot).whatsapp());
        ReflectionTestUtils.setField(messages, "metaId", "123456789");
        ReflectionTestUtils.setField(messages, "metaToken", "fake");
        assertEquals("unavailable", messages.send("9000000004", slot).whatsapp());
        assertEquals(0, calls.get());
        when(response.statusCode()).thenReturn(200, 200, 401);
        when(response.body()).thenReturn("{\"messages\":[{\"id\":\"wamid.example\"}]}", "{}");
        assertEquals(new BookingMessages.Delivery("unavailable","accepted"), messages.send("9000000003",slot));
        assertEquals("failed", messages.send("9000000003",slot).whatsapp());
        assertEquals("failed", messages.send("9000000003",slot).whatsapp());
        assertEquals(3, calls.get());
    }
}
