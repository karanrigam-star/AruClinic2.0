package com.aruclinic.service.impl;

import com.aruclinic.entity.OtpVerification;
import com.aruclinic.repository.OtpVerificationRepository;
import com.aruclinic.service.EmailService;
import com.aruclinic.service.OtpService;
import com.aruclinic.util.SmsUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class OtpServiceImpl implements OtpService {

    @Autowired
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @Autowired
    private OtpVerificationRepository otpRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private SmsUtil smsUtil;

    private static final SecureRandom random = new SecureRandom();

    @Override
    @Transactional
    public OtpVerification generateAndSendOtp(String email, String mobileNumber) {
        String otpCode = String.format("%06d", random.nextInt(1000000));
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(10);

        OtpVerification otp = new OtpVerification();
        otp.setEmail(email);
        otp.setMobileNumber(mobileNumber);
        otp.setOtpCode(passwordEncoder.encode(otpCode));
        otp.setExpiresAt(expiresAt);
        otp.setVerified(false);
        otp.setAttempts(0);

        OtpVerification savedOtp = otpRepository.save(otp);

        emailService.sendOtpEmail(email, otpCode);
        smsUtil.sendSms(mobileNumber, "Your AruClinic Security OTP Code is: " + otpCode);

        return savedOtp;
    }

    @Override
    @Transactional
    public boolean verifyOtp(String email, String otpCode) {
        if (email == null || otpCode == null || !otpCode.matches("\\d{6}")) {
            return false;
        }
        var latest = otpRepository.findTopByEmailAndVerifiedFalseOrderByCreatedAtDesc(email);
        if (latest.isEmpty()) return false;
        OtpVerification otp = latest.get();
        if (!otp.getExpiresAt().isAfter(LocalDateTime.now()) || otp.getAttempts() >= 5) {
            return false;
        }
        // Only the latest code is valid; failed attempts are limited.
        if (!passwordEncoder.matches(otpCode, otp.getOtpCode())) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            return false;
        }
        otp.setVerified(true);
        otpRepository.save(otp);
        return true;
    }
}
