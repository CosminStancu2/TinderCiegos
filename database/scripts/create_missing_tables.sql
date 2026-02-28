-- Script para crear tablas adicionales que faltan para el funcionamiento completo
-- Estas tablas son necesarias para que los controllers y services funcionen correctamente

USE tinderciegos;

-- =============================================
-- TABLAS QUE FALTAN PARA EL FUNCIONAMIENTO COMPLETO
-- =============================================

-- Tabla de tokens de refresco (para JWT)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(500) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_refresh_token_user (user_id),
  INDEX idx_refresh_token_expires (expires_at)
);

-- Tabla de recuperaciones de contraseña
CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_password_reset_token (token),
  INDEX idx_password_reset_user (user_id),
  INDEX idx_password_reset_expires (expires_at)
);

-- Tabla de verificaciones de email
CREATE TABLE IF NOT EXISTS email_verifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_email_verification_token (token),
  INDEX idx_email_verification_user (user_id),
  INDEX idx_email_verification_expires (expires_at)
);

-- Tabla de mensajes de voz (detalles de mensajes de voz)
CREATE TABLE IF NOT EXISTS voice_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  message_id INT NOT NULL,
  audio_url VARCHAR(500) NOT NULL,
  duration_seconds INT,
  transcript TEXT,
  audio_format VARCHAR(20) DEFAULT 'mp3',
  file_size_bytes INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
  INDEX idx_voice_message_message (message_id)
);

-- Tabla de usuarios bloqueados
CREATE TABLE IF NOT EXISTS blocked_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  blocked_user_id INT NOT NULL,
  reason VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (blocked_user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_block (user_id, blocked_user_id),
  INDEX idx_blocked_user (user_id),
  INDEX idx_blocked_by_user (blocked_user_id)
);

-- Tabla de reportes de usuarios
CREATE TABLE IF NOT EXISTS user_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reporter_id INT NOT NULL,
  reported_user_id INT NOT NULL,
  reason VARCHAR(100) NOT NULL,
  description TEXT,
  status ENUM('pending', 'reviewing', 'resolved', 'dismissed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reported_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_report_reported (reported_user_id),
  INDEX idx_user_report_reporter (reporter_id),
  INDEX idx_user_report_status (status)
);

-- Tabla de intereses de usuarios (ampliación)
CREATE TABLE IF NOT EXISTS user_interests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  interest VARCHAR(100) NOT NULL,
  category VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_interest (user_id, interest),
  INDEX idx_user_interest_user (user_id),
  INDEX idx_user_interest_category (category)
);

-- Tabla de preferencias de búsqueda
CREATE TABLE IF NOT EXISTS search_preferences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  max_distance_km INT DEFAULT 50,
  min_age INT DEFAULT 18,
  max_age INT DEFAULT 100,
  preferred_genders JSON,
  preferred_interests JSON,
  voice_profile_required BOOLEAN DEFAULT FALSE,
  accessibility_compatibility_min_score DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_search_preferences_user (user_id)
);

-- Tabla de notificaciones
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  data JSON,
  is_read BOOLEAN DEFAULT FALSE,
  is_push_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notification_user (user_id),
  INDEX idx_notification_type (type),
  INDEX idx_notification_is_read (is_read),
  INDEX idx_notification_created (created_at)
);

-- Tabla de actividad de usuarios
CREATE TABLE IF NOT EXISTS user_activity (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  activity_type VARCHAR(50) NOT NULL,
  activity_data JSON,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_activity_user (user_id),
  INDEX idx_user_activity_type (activity_type),
  INDEX idx_user_activity_created (created_at)
);

-- Tabla de configuración de la aplicación
CREATE TABLE IF NOT EXISTS app_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT,
  setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
  description TEXT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_app_setting_key (setting_key),
  INDEX idx_app_setting_public (is_public)
);

-- =============================================
-- INSERTAR CONFIGURACIÓN INICIAL DE LA APLICACIÓN
-- =============================================

INSERT INTO app_settings (setting_key, setting_value, setting_type, description, is_public) VALUES
-- Configuración de voz
('voice_recognition_enabled', 'true', 'boolean', 'Habilitar reconocimiento de voz', TRUE),
('voice_recognition_language', 'es-ES', 'string', 'Idioma para reconocimiento de voz', TRUE),
('voice_recognition_model', 'command_and_search', 'string', 'Modelo de reconocimiento de voz', TRUE),
('tts_default_voice', 'es-ES-Standard-B', 'string', 'Voz por defecto para texto a voz', TRUE),
('tts_default_speed', '1.0', 'number', 'Velocidad por defecto para TTS', TRUE),

-- Configuración de accesibilidad
('accessibility_high_contrast_enabled', 'true', 'boolean', 'Habilitar modo alto contraste', TRUE),
('accessibility_large_text_enabled', 'true', 'boolean', 'Habilitar texto grande', TRUE),
('accessibility_screen_reader_optimized', 'true', 'boolean', 'Optimizado para lectores de pantalla', TRUE),
('accessibility_voice_commands_enabled', 'true', 'boolean', 'Habilitar comandos de voz', TRUE),
('accessibility_haptic_feedback_enabled', 'true', 'boolean', 'Habilitar feedback háptico', TRUE),

-- Configuración de matching
('matching_voice_compatibility_weight', '0.3', 'number', 'Peso de compatibilidad de voz en matching', FALSE),
('matching_accessibility_preference_weight', '0.2', 'number', 'Peso de preferencias de accesibilidad', FALSE),
('matching_max_distance_default', '50', 'number', 'Distancia máxima por defecto (km)', FALSE),
('matching_max_age_difference', '15', 'number', 'Diferencia máxima de edad', FALSE),

-- Configuración de límites
('max_voice_message_duration', '60', 'number', 'Duración máxima de mensaje de voz (segundos)', TRUE),
('max_voice_profile_duration', '30', 'number', 'Duración máxima de perfil de voz (segundos)', TRUE),
('max_daily_voice_commands', '1000', 'number', 'Máximo de comandos de voz por día', FALSE),
('max_audio_file_size_mb', '10', 'number', 'Tamaño máximo de archivo de audio (MB)', TRUE),

-- Configuración de seguridad
('jwt_expiration_minutes', '15', 'number', 'Expiración de token JWT (minutos)', FALSE),
('jwt_refresh_expiration_days', '7', 'number', 'Expiración de token de refresco (días)', FALSE),
('max_login_attempts', '5', 'number', 'Máximo de intentos de login', FALSE),
('login_lockout_minutes', '15', 'number', 'Bloqueo tras intentos fallidos (minutos)', FALSE),

-- Configuración de Google Cloud
('google_cloud_speech_enabled', 'false', 'boolean', 'Habilitar Google Cloud Speech', FALSE),
('google_cloud_tts_enabled', 'false', 'boolean', 'Habilitar Google Cloud TTS', FALSE),
('google_cloud_project_id', '', 'string', 'ID del proyecto de Google Cloud', FALSE),
('google_cloud_credentials_path', '', 'string', 'Ruta a credenciales de Google Cloud', FALSE);

-- =============================================
-- CREAR PROCEDIMIENTOS ALMACENADOS ADICIONALES
-- =============================================

DELIMITER //

-- Procedimiento para registrar actividad de usuario
CREATE PROCEDURE LogUserActivity(
  IN userId INT,
  IN activityType VARCHAR(50),
  IN activityData JSON,
  IN ipAddress VARCHAR(45),
  IN userAgent TEXT
)
BEGIN
  INSERT INTO user_activity (
    user_id, 
    activity_type, 
    activity_data, 
    ip_address, 
    user_agent
  ) VALUES (
    userId, 
    activityType, 
    activityData, 
    ipAddress, 
    userAgent
  );
END //

-- Procedimiento para crear notificación
CREATE PROCEDURE CreateNotification(
  IN userId INT,
  IN type VARCHAR(50),
  IN title VARCHAR(200),
  IN message TEXT,
  IN notifData JSON
)
BEGIN
  INSERT INTO notifications (
    user_id, 
    type, 
    title, 
    message, 
    data
  ) VALUES (
    userId, 
    type, 
    title, 
    message, 
    notifData
  );
END //

-- Procedimiento para obtener configuración de usuario
CREATE PROCEDURE GetUserConfig(IN userId INT)
BEGIN
  SELECT 
    u.*,
    sp.max_distance_km,
    sp.min_age,
    sp.max_age,
    sp.preferred_genders,
    sp.voice_profile_required,
    sp.accessibility_compatibility_min_score,
    ap.screen_reader,
    ap.voice_speed,
    ap.voice_pitch,
    ap.haptic_feedback,
    ap.voice_commands
  FROM users u
  LEFT JOIN search_preferences sp ON u.id = sp.user_id
  LEFT JOIN accessibility_preferences ap ON u.id = ap.user_id
  WHERE u.id = userId;
END //

DELIMITER ;

-- =============================================
-- CREAR TRIGGERS ADICIONALES
-- =============================================

DELIMITER //

-- Trigger para registrar actividad de login
CREATE TRIGGER log_login_activity
AFTER INSERT INTO refresh_tokens
FOR EACH ROW
BEGIN
  CALL LogUserActivity(NEW.user_id, 'login', JSON_OBJECT('token_id', NEW.id), '', '');
END //

-- Trigger para crear notificación de nuevo match
CREATE TRIGGER notify_new_match
AFTER INSERT INTO matches
FOR EACH ROW
BEGIN
  -- Notificar al user1
  CALL CreateNotification(
    NEW.user1_id, 
    'new_match', 
    '¡Nuevo Match!', 
    CONCAT('Tienes un nuevo match. ¡Comienza a conversar!'), 
    JSON_OBJECT('match_id', NEW.id, 'user_id', NEW.user2_id)
  );
  
  -- Notificar al user2
  CALL CreateNotification(
    NEW.user2_id, 
    'new_match', 
    '¡Nuevo Match!', 
    CONCAT('Tienes un nuevo match. ¡Comienza a conversar!'), 
    JSON_OBJECT('match_id', NEW.id, 'user_id', NEW.user1_id)
  );
END //

-- Trigger para registrar actividad de mensaje
CREATE TRIGGER log_message_activity
AFTER INSERT INTO messages
FOR EACH ROW
BEGIN
  CALL LogUserActivity(
    NEW.sender_id, 
    'message_sent', 
    JSON_OBJECT('message_id', NEW.id, 'receiver_id', NEW.receiver_id, 'type', NEW.message_type), 
    '', 
    ''
  );
END //

DELIMITER ;

-- =============================================
-- INSERTAR INTERESES ADICIONALES
-- =============================================

INSERT INTO user_interests (user_id, interest, category) VALUES
-- Intereses de Juan
(1, 'tecnología', 'profesional'),
(1, 'deporte', 'personal'),
(1, 'running', 'deporte'),
(1, 'fútbol', 'deporte'),
(1, 'ciencia ficción', 'entretenimiento'),
(1, 'guitarra', 'arte'),
(1, 'programación', 'profesional'),

-- Intereses de María
(2, 'cine', 'arte'),
(2, 'cine independiente', 'arte'),
(2, 'arte contemporáneo', 'arte'),
(2, 'cocina mediterránea', 'comida'),
(2, 'novelas históricas', 'entretenimiento'),
(2, 'yoga', 'bienestar'),
(2, 'creatividad', 'personal'),

-- Intereses de Carlos
(3, 'música', 'profesional'),
(3, 'jazz', 'música'),
(3, 'música clásica', 'música'),
(3, 'guitarra', 'música'),
(3, 'piano', 'música'),
(3, 'fotografía analógica', 'arte'),
(3, 'viajes', 'personal'),
(3, 'meditación', 'bienestar'),

-- Intereses de Ana
(4, 'terapia ocupacional', 'profesional'),
(4, 'accesibilidad', 'profesional'),
(4, 'ayuda a otros', 'personal'),
(4, 'empatía', 'personal'),

-- Intereses de Luis
(5, 'ingeniería de software', 'profesional'),
(5, 'tecnología accesible', 'profesional'),
(5, 'desarrollo web', 'profesional'),
(5, 'innovación', 'personal'),

-- Intereses de Sofía
(6, 'docencia musical', 'profesional'),
(6, 'música', 'profesional'),
(6, 'partituras', 'música'),
(6, 'educación', 'profesional');

-- =============================================
-- INSERTAR PREFERENCIAS DE BÚSQUEDA
-- =============================================

INSERT INTO search_preferences (user_id, max_distance_km, min_age, max_age, preferred_genders, voice_profile_required, accessibility_compatibility_min_score) VALUES
(1, 50, 25, 40, JSON_ARRAY('female'), TRUE, 70.0),
(2, 30, 28, 38, JSON_ARRAY('male'), TRUE, 80.0),
(3, 100, 25, 45, JSON_ARRAY('female'), FALSE, 60.0),
(4, 25, 30, 42, JSON_ARRAY('male'), TRUE, 85.0),
(5, 75, 25, 40, JSON_ARRAY('female'), FALSE, 70.0),
(6, 50, 28, 40, JSON_ARRAY('male'), TRUE, 90.0);

-- =============================================
-- VERIFICACIÓN FINAL
-- =============================================

SELECT '✅ Tablas adicionales creadas exitosamente' as status;
SELECT '📊 Tablas creadas:' as info;

SELECT 
  TABLE_NAME as tabla,
  TABLE_ROWS as filas
FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'tinderciegos' 
  AND TABLE_NAME IN (
    'refresh_tokens', 'password_resets', 'email_verifications', 
    'voice_messages', 'blocked_users', 'user_reports', 
    'user_interests', 'search_preferences', 'notifications', 
    'user_activity', 'app_settings'
  )
ORDER BY TABLE_NAME;

SELECT '🎯 Base de datos lista para el funcionamiento completo de TinderCiegos' as final_status;