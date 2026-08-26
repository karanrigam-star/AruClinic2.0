package com.aruclinic.validation;

import com.aruclinic.repository.UserRepository;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class UniqueMobileValidator implements ConstraintValidator<UniqueMobile, String> {

    @Autowired
    private UserRepository userRepository;

    @Override
    public boolean isValid(String mobileNumber, ConstraintValidatorContext context) {
        if (mobileNumber == null || mobileNumber.isBlank()) {
            return true;
        }
        return !userRepository.existsByMobileNumber(mobileNumber);
    }
}
