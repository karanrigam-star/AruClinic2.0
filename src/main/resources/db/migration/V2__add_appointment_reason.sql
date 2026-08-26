-- src/main/resources/db/migration/V2__add_appointment_reason.sql
ALTER TABLE appointments ADD COLUMN reason VARCHAR(500) NULL;
ALTER TABLE appointments ADD COLUMN appointment_date_time DATETIME NULL;

ALTER TABLE prescriptions ADD COLUMN symptoms TEXT NULL;
ALTER TABLE prescriptions ADD COLUMN diagnosis TEXT NULL;
ALTER TABLE prescriptions ADD COLUMN advice TEXT NULL;
ALTER TABLE prescriptions ADD COLUMN follow_up_date DATE NULL;

ALTER TABLE prescription_items ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE prescription_items ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
