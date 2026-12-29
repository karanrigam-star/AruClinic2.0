package com.aruclinic.service.impl;

import com.aruclinic.service.EmailService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
public class EmailServiceImpl implements EmailService {

    @Value("${brevo.api.url:https://api.brevo.com/v3/smtp/email}")
    private String brevoApiUrl;

    @Value("${brevo.api.key:YOUR_BREVO_API_KEY_HERE}")
    private String brevoApiKey;

    @Value("${brevo.sender.email:theinvisiblemask800@gmail.com}")
    private String brevoSenderEmail;

    @Value("${brevo.sender.name:AruClinic Security}")
    private String brevoSenderName;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void sendOtpEmail(String toEmail, String otpCode) {
        String subject = "AruClinic 2.0 — Security Verification Code";
        String htmlBody = "<div style='font-family: Arial, sans-serif; background-color: #0f172a; color: #f8fafc; padding: 30px; border-radius: 20px; text-align: center; border: 1px solid #334155;'>"
                + "<h1 style='color: #2dd4bf; margin-bottom: 5px;'>AruClinic 2.0</h1>"
                + "<p style='color: #94a3b8; font-size: 14px;'>Next-Gen Digital Healthcare Authentication</p>"
                + "<hr style='border: 0; border-top: 1px solid #334155; margin: 20px 0;'/>"
                + "<h2 style='color: #ffffff;'>Your Security OTP Code</h2>"
                + "<div style='font-size: 36px; font-weight: bold; letter-spacing: 6px; color: #38bdf8; background: #1e293b; padding: 16px; border-radius: 12px; display: inline-block; margin: 15px 0; border: 1px solid #0284c7;'>"
                + otpCode + "</div>"
                + "<p style='color: #cbd5e1; font-size: 13px;'>This code is valid for <b>10 minutes</b>. Please do not share this code with anyone.</p>"
                + "<p style='color: #64748b; font-size: 11px; margin-top: 25px;'>AruClinic Security Engine</p>"
                + "</div>";

        dispatchBrevoEmail(toEmail, subject, htmlBody, otpCode);
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String oneTimeTokenOrOtp) {
        String subject = "AruClinic 2.0 — Password Reset Code";
        String htmlBody = "<div style='font-family: Arial, sans-serif; background-color: #0f172a; color: #f8fafc; padding: 30px; border-radius: 20px; text-align: center; border: 1px solid #334155;'>"
                + "<h1 style='color: #e11d48; margin-bottom: 5px;'>AruClinic 2.0</h1>"
                + "<p style='color: #94a3b8; font-size: 14px;'>Account Password Recovery Service</p>"
                + "<hr style='border: 0; border-top: 1px solid #334155; margin: 20px 0;'/>"
                + "<h2 style='color: #ffffff;'>Password Reset Code</h2>"
                + "<div style='font-size: 36px; font-weight: bold; letter-spacing: 6px; color: #f43f5e; background: #1e293b; padding: 16px; border-radius: 12px; display: inline-block; margin: 15px 0; border: 1px solid #be123c;'>"
                + oneTimeTokenOrOtp + "</div>"
                + "<p style='color: #cbd5e1; font-size: 13px;'>Enter this code to reset your password.</p>"
                + "</div>";

        dispatchBrevoEmail(toEmail, subject, htmlBody, oneTimeTokenOrOtp);
    }

    @Override
    public void sendAppointmentNotification(String toEmail, String doctorName, String date, String time) {
        String subject = "AruClinic 2.0 — Appointment Confirmation";
        String htmlBody = "<div style='font-family: Arial, sans-serif; background-color: #0f172a; color: #f8fafc; padding: 30px; border-radius: 20px; border: 1px solid #334155;'>"
                + "<h1 style='color: #2dd4bf; text-align: center;'>AruClinic 2.0</h1>"
                + "<h2 style='color: #ffffff; text-align: center;'>Appointment Confirmed</h2>"
                + "<p style='color: #e2e8f0;'>Your doctor consultation has been scheduled:</p>"
                + "<ul style='color: #38bdf8; font-weight: bold; line-height: 1.8;'>"
                + "<li>Physician: " + doctorName + "</li>"
                + "<li>Date: " + date + "</li>"
                + "<li>Time: " + time + "</li>"
                + "</ul>"
                + "</div>";

        dispatchBrevoEmail(toEmail, subject, htmlBody, null);
    }

    private void dispatchBrevoEmail(String toEmail, String subject, String htmlBody, String otpCode) {
        if (brevoApiKey == null || brevoApiKey.isBlank()) {
            System.err.println("BREVO_RESULT CATEGORY=KEY_MISSING");
            throw new IllegalStateException("Email delivery failed; verify provider configuration.");
        }
        try {
            Map<String, Object> payload = new HashMap<>();

            Map<String, String> sender = new HashMap<>();
            sender.put("name", brevoSenderName != null ? brevoSenderName : "AruClinic Security");
            sender.put("email", brevoSenderEmail != null ? brevoSenderEmail : "theinvisiblemask800@gmail.com");
            payload.put("sender", sender);

            List<Map<String, String>> toList = new ArrayList<>();
            Map<String, String> recipient = new HashMap<>();
            recipient.put("email", toEmail);
            toList.add(recipient);
            payload.put("to", toList);

            payload.put("subject", subject);
            payload.put("htmlContent", htmlBody);

            String jsonPayload = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(brevoApiUrl))
                    .header("api-key", brevoApiKey != null ? brevoApiKey.trim() : "")
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            int status = response.statusCode();
            if (status >= 200 && status < 300) {
                System.out.println("BREVO_RESULT STATUS=" + status + " CATEGORY=ACCEPTED");
                return;
            }
            System.err.println("BREVO_RESULT STATUS=" + status + " CATEGORY=" + rejection(status, response.body()));
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            String reason = e instanceof java.net.http.HttpTimeoutException ? "TIMEOUT"
                    : e instanceof IllegalArgumentException ? "REQUEST_CONFIG"
                    : e instanceof java.io.IOException ? "IO_ERROR" : "REQUEST_ERROR";
            System.err.println("BREVO_RESULT CATEGORY=" + reason);
        }
        throw new IllegalStateException("Email delivery failed; verify provider configuration.");
    }

    // Only emit fixed categories. Provider responses may contain sensitive details.
    private String rejection(int status, String body) {
        String detail = body == null ? "" : body.toLowerCase(Locale.ROOT);
        if (detail.contains("ip address") || detail.contains("unauthorized ip")
                || detail.contains("unrecognised ip") || detail.contains("unrecognized ip")) return "IP_RESTRICTION";
        if (detail.contains("key not found") || detail.contains("invalid api key")
                || detail.contains("invalid api-key")) return "KEY_REJECTED";
        if (detail.contains("scope") || detail.contains("permission")) return "PERMISSION";
        if (detail.contains("sender")) return "SENDER";
        if (status == 401) return "AUTH_UNSPECIFIED";
        if (status == 429) return "RATE_LIMIT";
        return "OTHER";
    }
}
