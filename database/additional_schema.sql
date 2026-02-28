-- Additional tables for authentication and security
-- These tables complement the existing schema for TinderCiegos

-- Refresh Tokens Table
CREATE TABLE refresh_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_user_expires (user_id, expires_at)
);

-- Email Verifications Table
CREATE TABLE email_verifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_user_expires (user_id, expires_at)
);

-- Password Resets Table
CREATE TABLE password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_user_expires (user_id, expires_at)
);

-- User Sessions Table (for active session tracking)
CREATE TABLE user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    session_token VARCHAR(500) NOT NULL,
    device_info JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_session_token (session_token),
    INDEX idx_user_active (user_id, is_active),
    INDEX idx_expires (expires_at)
);

-- Voice Authentication Attempts Table (for security monitoring)
CREATE TABLE voice_auth_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    audio_fingerprint VARCHAR(255),
    attempt_result ENUM('success', 'failure', 'blocked') NOT NULL,
    confidence_score DECIMAL(5,2),
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_attempts (user_id, created_at),
    INDEX ip_address (ip_address),
    INDEX attempt_result (attempt_result)
);

-- Add missing columns to existing tables if they don't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS last_login TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS login_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS failed_login_attempts INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_factor_secret VARCHAR(32) NULL;

ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS profile_score DECIMAL(3,2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_profile_update TIMESTAMP NULL;

ALTER TABLE accessibility_preferences
ADD COLUMN IF NOT EXISTS voice_recognition_sensitivity DECIMAL(3,2) DEFAULT 0.7,
ADD COLUMN IF NOT EXISTS auto_sensitivity_adjust BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS preferred_input_method ENUM('voice', 'keyboard', 'touch', 'mixed') DEFAULT 'voice',
ADD COLUMN IF NOT EXISTS custom_voice_commands_enabled BOOLEAN DEFAULT TRUE;

-- Insert default admin user if needed
INSERT INTO users (email, password_hash, is_verified, is_premium, accessibility_verified, accessibility_onboarding_completed, preferred_communication_method, created_at) 
VALUES ('admin@tinderciegos.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uDjG', TRUE, TRUE, TRUE, TRUE, 'mixed', NOW())
ON DUPLICATE KEY UPDATE email = email;

-- Update schema version
INSERT INTO schema_version (version, description, applied_at) 
VALUES ('2.1', 'Added authentication and security tables with voice authentication tracking', NOW());