-- src/main/resources/db/migration/V6__add_bill_payment_fields.sql
ALTER TABLE bills ADD COLUMN appointment_id BIGINT NULL;
ALTER TABLE bills ADD CONSTRAINT fk_bills_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id);
ALTER TABLE bills ADD COLUMN payment_method VARCHAR(30) NULL;
ALTER TABLE bills ADD COLUMN payment_transaction_ref VARCHAR(100) NULL;
ALTER TABLE bills MODIFY COLUMN status VARCHAR(30) DEFAULT 'UNPAID';
