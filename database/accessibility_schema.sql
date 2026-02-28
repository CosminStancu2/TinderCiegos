-- Accessibility Schema for TinderCiegos
-- Voice-first dating app for blind and visually impaired users

-- Voice Profiles Table
CREATE TABLE voice_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    voice_bio_url VARCHAR(500),
    voice_description TEXT,
    voice_characteristics JSON, -- pitch, tone, accent, speaking rate data
    audio_preferences JSON, -- preferred voice settings for interactions
    is_voice_primary BOOLEAN DEFAULT TRUE,
    voice_sample_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Accessibility Preferences Table
CREATE TABLE accessibility_preferences (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    screen_reader VARCHAR(50) DEFAULT 'auto', -- 'voiceover', 'talkback', 'jaws', 'nvda', 'auto'
    voice_speed DECIMAL(3,2) DEFAULT 1.0, -- 0.5 to 2.0
    voice_pitch DECIMAL(3,2) DEFAULT 1.0, -- 0.5 to 2.0
    braille_display BOOLEAN DEFAULT FALSE,
    haptic_feedback BOOLEAN DEFAULT TRUE,
    audio_cues BOOLEAN DEFAULT TRUE,
    keyboard_navigation BOOLEAN DEFAULT TRUE,
    voice_commands BOOLEAN DEFAULT TRUE,
    high_contrast_mode BOOLEAN DEFAULT FALSE,
    large_text_mode BOOLEAN DEFAULT FALSE,
    preferred_language VARCHAR(10) DEFAULT 'es',
    voice_gender ENUM('male', 'female', 'neutral') DEFAULT 'neutral',
    auto_play_descriptions BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Audio Descriptions Table
CREATE TABLE audio_descriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    profile_id INT NOT NULL,
    description_type ENUM('personal', 'interests', 'lifestyle', 'voice_profile') NOT NULL,
    audio_url VARCHAR(500) NOT NULL,
    duration_seconds INT,
    transcript TEXT,
    is_ai_generated BOOLEAN DEFAULT TRUE,
    language VARCHAR(10) DEFAULT 'es',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Voice Commands Table
CREATE TABLE voice_commands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    command_phrase VARCHAR(200) NOT NULL,
    action VARCHAR(100) NOT NULL,
    parameters JSON, -- additional parameters for the action
    is_custom BOOLEAN DEFAULT FALSE,
    success_count INT DEFAULT 0,
    failure_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Voice Matching Analytics Table
CREATE TABLE voice_matching_analytics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user1_id INT NOT NULL,
    user2_id INT NOT NULL,
    voice_compatibility_score DECIMAL(5,2), -- 0.00 to 100.00
    speaking_style_match DECIMAL(5,2),
    accent_compatibility DECIMAL(5,2),
    conversation_rhythm_match DECIMAL(5,2),
    analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_pair (user1_id, user2_id)
);

-- Accessibility Session Logs Table
CREATE TABLE accessibility_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    session_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_end TIMESTAMP NULL,
    interface_mode ENUM('voice', 'screen_reader', 'braille', 'keyboard', 'mixed') NOT NULL,
    voice_commands_used INT DEFAULT 0,
    keyboard_shortcuts_used INT DEFAULT 0,
    screen_reader_announcements INT DEFAULT 0,
    haptic_feedback_count INT DEFAULT 0,
    user_satisfaction_rating TINYINT NULL, -- 1-5 rating
    feedback TEXT NULL,
    device_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Enhanced existing tables with accessibility features

-- Add accessibility columns to profiles table
ALTER TABLE profiles 
ADD COLUMN voice_bio TEXT NULL,
ADD COLUMN audio_description_url VARCHAR(500) NULL,
ADD COLUMN is_voice_profile BOOLEAN DEFAULT FALSE,
ADD COLUMN accessibility_profile_type ENUM('voice_first', 'screen_reader', 'mixed') DEFAULT 'voice_first';

-- Add accessibility columns to messages table
ALTER TABLE messages 
ADD COLUMN is_audio_generated BOOLEAN DEFAULT FALSE,
ADD COLUMN accessibility_format VARCHAR(20) DEFAULT 'text',
ADD COLUMN voice_command_origin BOOLEAN DEFAULT FALSE,
ADD COLUMN screen_reader_priority BOOLEAN DEFAULT FALSE;

-- Add accessibility columns to matches table
ALTER TABLE matches 
ADD COLUMN voice_compatibility_score DECIMAL(5,2) NULL,
ADD COLUMN accessibility_match_reason TEXT NULL,
ADD COLUMN is_voice_introduction_sent BOOLEAN DEFAULT FALSE;

-- Add accessibility columns to users table
ALTER TABLE users
ADD COLUMN accessibility_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN accessibility_onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN preferred_communication_method ENUM('voice', 'text', 'mixed') DEFAULT 'voice';

-- Create indexes for performance
CREATE INDEX idx_voice_profiles_user_id ON voice_profiles(user_id);
CREATE INDEX idx_accessibility_preferences_user_id ON accessibility_preferences(user_id);
CREATE INDEX idx_audio_descriptions_profile_id ON audio_descriptions(profile_id);
CREATE INDEX idx_voice_commands_user_id ON voice_commands(user_id);
CREATE INDEX idx_voice_matching_analytics_users ON voice_matching_analytics(user1_id, user2_id);
CREATE INDEX idx_accessibility_sessions_user_id ON accessibility_sessions(user_id);

-- Insert default accessibility preferences for new users
DELIMITER //
CREATE TRIGGER insert_default_accessibility_preferences
AFTER INSERT ON users
FOR EACH ROW
BEGIN
    INSERT INTO accessibility_preferences (
        user_id, 
        screen_reader, 
        voice_speed, 
        voice_pitch, 
        braille_display, 
        haptic_feedback, 
        audio_cues, 
        keyboard_navigation, 
        voice_commands,
        high_contrast_mode,
        large_text_mode,
        preferred_language,
        voice_gender,
        auto_play_descriptions
    ) VALUES (
        NEW.id,
        'auto',
        1.0,
        1.0,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        FALSE,
        FALSE,
        'es',
        'neutral',
        TRUE
    );
END//
DELIMITER ;

-- Default voice commands for accessibility
INSERT INTO voice_commands (user_id, command_phrase, action, parameters, is_custom) VALUES 
(0, 'siguiente perfil', 'next_profile', '{}', FALSE),
(0, 'me gusta', 'like_profile', '{}', FALSE),
(0, 'no me gusta', 'pass_profile', '{}', FALSE),
(0, 'describir perfil', 'describe_profile', '{}', FALSE),
(0, 'enviar mensaje de voz', 'start_voice_message', '{}', FALSE),
(0, 'abrir chat', 'open_chat', '{}', FALSE),
(0, 'configuración de accesibilidad', 'open_accessibility_settings', '{}', FALSE),
(0, 'ayuda', 'get_help', '{}', FALSE),
(0, 'reproducir descripción', 'play_description', '{}', FALSE),
(0, 'detener audio', 'stop_audio', '{}', FALSE),
(0, 'subir volumen', 'volume_up', '{}', FALSE),
(0, 'bajar volumen', 'volume_down', '{}', FALSE);

-- Update schema version
INSERT INTO schema_version (version, description, applied_at) 
VALUES ('2.0', 'Added accessibility features for blind and visually impaired users', NOW());