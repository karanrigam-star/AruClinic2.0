-- src/main/resources/db/migration/V5__add_cancellation_reason.sql
ALTER TABLE appointments ADD COLUMN cancellation_reason VARCHAR(500) NULL;
