package com.aruclinic.repository;

import com.aruclinic.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {
    Optional<OtpVerification> findTopByEmailAndVerifiedFalseOrderByCreatedAtDesc(String email);
    Optional<OtpVerification> findTopByMobileNumberAndVerifiedFalseOrderByCreatedAtDesc(String mobileNumber);
    Optional<OtpVerification> findTopByEmailAndVerifiedTrueOrderByCreatedAtDesc(String email);
    Optional<OtpVerification> findTopByEmailAndOtpCodeAndVerifiedFalseOrderByCreatedAtDesc(String email, String otpCode);
}
