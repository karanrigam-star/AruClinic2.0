ALTER TABLE appointments
  ADD COLUMN payment_preference VARCHAR(16) NULL,
  ADD COLUMN appointment_fee INT NULL;
