-- Fix MySQL authentication plugin issue
-- Run this in MySQL to change the authentication plugin for the school_user

-- Change the authentication plugin for school_user to mysql_native_password
ALTER USER 'school_user'@'localhost' IDENTIFIED WITH mysql_native_password BY 'secure_password_123';

-- Flush privileges to apply changes
FLUSH PRIVILEGES;

-- Verify the change
SELECT user, host, plugin FROM mysql.user WHERE user = 'school_user';
