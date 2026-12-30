package com.aruclinic.booking;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;

@Service
public class BookingMessages {
    public record Delivery(String sms, String whatsapp) {}

    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final ObjectMapper json = new ObjectMapper();
    @Value("${BREVO_API_KEY:}") private String key;
    @Value("${BREVO_SMS_SENDER:}") private String smsSender;
    @Value("${BREVO_WHATSAPP_SENDER:}") private String waSender;
    @Value("${BREVO_WHATSAPP_TEMPLATE_ID:}") private String template;

    @Value("${META_TEST_PHONE_NUMBER_ID:}") private String metaId = "";
    @Value("${META_TEST_ACCESS_TOKEN:}") private String metaToken = "";
    @Value("${META_TEST_RECIPIENT:}") private String metaRecipient = "";

    public Delivery send(String phone, String slot) {
        String number = "91" + phone;
        // A partial test configuration must never fall back to paid channels.
        if (!metaId.isBlank() || !metaToken.isBlank() || !metaRecipient.isBlank()) {
            return new Delivery("unavailable", sendTest(number, slot));
        }
        String sms = "unavailable", whatsapp = "unavailable";
        if (!key.isBlank() && !smsSender.isBlank()) {
            sms = submit("transactionalSMS/send", Map.of("sender", smsSender.strip(),
                    "recipient", number, "type", "transactional", "content",
                    "Hello! Your AruClinic appointment is confirmed for " + slot + ". Thank you."));
        }
        if (!key.isBlank() && !waSender.isBlank() && !template.isBlank()) {
            try {
                whatsapp = submit("whatsapp/sendMessage", Map.of(
                        "senderNumber", waSender.replaceAll("[^0-9]", ""),
                        "contactNumbers", List.of(number), "templateId", Long.parseLong(template.strip()),
                        "params", Map.of("slot", slot)));
            } catch (NumberFormatException invalidTemplate) {
                whatsapp = "failed";
            }
        }
        return new Delivery(sms, whatsapp);
    }

    private String sendTest(String number, String slot) {
        String allowed = metaRecipient.strip().replaceFirst("^\\+?91(?=[6-9][0-9]{9}$)", "");
        if (!allowed.matches("[6-9][0-9]{9}") || !number.equals("91" + allowed)
                || !metaId.strip().matches("[0-9]{5,24}") || metaToken.isBlank()) {
            return "unavailable";
        }
        // Only free-form replies within the tester's WhatsApp service window.
        var payload = Map.<String,Object>of("messaging_product", "whatsapp", "to", number,
                "type", "text", "text", Map.of("body",
                        "Hello! Your AruClinic test appointment is confirmed for " + slot + ". Thank you."));
        try {
            var request = HttpRequest.newBuilder(URI.create(
                    "https://graph.facebook.com/v23.0/" + metaId.strip() + "/messages"))
                    .header("Authorization", "Bearer " + metaToken.strip())
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(5))
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build();
            var response = postMeta(request);
            if (response.statusCode() == 200 && !json.readTree(response.body())
                    .path("messages").path(0).path("id").asText("").isBlank()) return "accepted";
            System.err.println("WhatsApp test request not accepted: HTTP " + response.statusCode());
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
        } catch (Exception ignored) {
            System.err.println("WhatsApp test request unavailable");
        }
        return "failed";
    }

    HttpResponse<String> postMeta(HttpRequest request) throws Exception {
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    String submit(String endpoint, Map<String, Object> payload) {
        try {
            var request = HttpRequest.newBuilder(URI.create("https://api.brevo.com/v3/" + endpoint))
                    .header("api-key", key.strip()).header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(5))
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build();
            int code = client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (code >= 200 && code < 300) return "accepted";
            System.err.println("Booking notification rejected: " + endpoint + " HTTP " + code);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
        } catch (Exception ignored) {
            // Never log patient details, provider payloads or headers.
            System.err.println("Booking notification unavailable: " + endpoint);
        }
        return "failed";
    }
}
