-- Apply password change fields migration
USE school_system;

ALTER TABLE User ADD COLUMN requiresPasswordChange BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE User ADD COLUMN passwordChangedAt DATETIME(3) NULL;

-- Verify the columns were added
DESCRIBE User;
