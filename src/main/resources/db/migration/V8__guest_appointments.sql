ALTER TABLE patients
  ADD COLUMN guest_first_name VARCHAR(100),
  ADD COLUMN guest_last_name VARCHAR(100),
  ADD COLUMN guest_phone VARCHAR(10),
  ADD COLUMN guest_age INT;
ALTER TABLE appointments MODIFY COLUMN doctor_id BIGINT NULL;
CREATE INDEX ix_appointment_slot ON appointments(appointment_date, appointment_time, status);
CREATE INDEX ix_patient_guest_phone ON patients(guest_phone);
