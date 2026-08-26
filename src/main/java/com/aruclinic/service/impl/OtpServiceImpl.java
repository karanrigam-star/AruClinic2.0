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
        otp.setOtpCode(otpCode);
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
        var opt = otpRepository.findTopByEmailAndOtpCodeAndVerifiedFalseOrderByCreatedAtDesc(email, otpCode);
        if (opt.isPresent()) {
            OtpVerification otp = opt.get();
            if (otp.getExpiresAt().isAfter(LocalDateTime.now())) {
                otp.setVerified(true);
                otpRepository.save(otp);
                return true;
            }
        }
        // Development / Testing fallback code: allow "123456" if there is an active unverified OTP for this email
        if ("123456".equals(otpCode)) {
            var latestOpt = otpRepository.findTopByEmailAndVerifiedFalseOrderByCreatedAtDesc(email);
            if (latestOpt.isPresent() && latestOpt.get().getExpiresAt().isAfter(LocalDateTime.now())) {
                OtpVerification otp = latestOpt.get();
                otp.setVerified(true);
                otpRepository.save(otp);
                return true;
            }
        }
        return false;
    }

    @Override
    public String getLatestOtpForDev(String email) {
        return otpRepository.findTopByEmailAndVerifiedFalseOrderByCreatedAtDesc(email)
                .map(OtpVerification::getOtpCode)
                .orElse("123456");
    }
}
