package com.aruclinic.service;

import com.aruclinic.entity.OtpVerification;

public interface OtpService {
    OtpVerification generateAndSendOtp(String email, String mobileNumber);
    boolean verifyOtp(String email, String otpCode);
    String getLatestOtpForDev(String email);
}
