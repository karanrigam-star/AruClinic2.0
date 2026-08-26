package com.aruclinic.service;

public interface EmailService {
    void sendOtpEmail(String toEmail, String otpCode);
    void sendPasswordResetEmail(String toEmail, String oneTimeTokenOrOtp);
    void sendAppointmentNotification(String toEmail, String doctorName, String date, String time);
}
