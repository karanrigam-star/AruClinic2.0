package com.aruclinic.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = UniqueMobileValidator.class)
@Target({ElementType.FIELD, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
public @interface UniqueMobile {
    String message() default "Mobile number is already registered";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
