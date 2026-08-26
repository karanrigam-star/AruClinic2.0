-- src/main/resources/db/migration/V3__add_patient_address_and_emergency.sql
ALTER TABLE patients ADD COLUMN address_line VARCHAR(255) NULL;
ALTER TABLE patients ADD COLUMN pincode VARCHAR(20) NULL;
ALTER TABLE patients ADD COLUMN district VARCHAR(100) NULL;
ALTER TABLE patients ADD COLUMN state VARCHAR(100) NULL;
ALTER TABLE patients ADD COLUMN emergency_contact_name VARCHAR(100) NULL;
ALTER TABLE patients ADD COLUMN emergency_contact_phone VARCHAR(20) NULL;
