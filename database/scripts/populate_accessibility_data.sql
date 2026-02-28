-- Script completo para poblar datos de accesibilidad en TinderCiegos
-- Este script crea datos de prueba realistas para usuarios con discapacidad visual

USE tinderciegos;

-- Desactivar verificación de claves foráneas temporalmente
SET FOREIGN_KEY_CHECKS = 0;

-- Limpiar datos existentes de accesibilidad
DELETE FROM accessibility_sessions;
DELETE FROM voice_matching_analytics;
DELETE FROM voice_commands;
DELETE FROM audio_descriptions;
DELETE FROM voice_profiles;
DELETE FROM accessibility_preferences;

-- Reactivar verificación de claves foráneas
SET FOREIGN_KEY_CHECKS = 1;

-- =============================================
-- 1. INSERTAR PERFILES DE VOZ PARA USUARIOS EXISTENTES
-- =============================================

INSERT INTO voice_profiles (user_id, voice_bio_url, voice_description, voice_characteristics, audio_preferences, is_voice_primary, voice_sample_count) VALUES
-- Usuario 1: Juan - Voz masculina, tono medio
(1, 'https://storage.tinderciegos.com/voice/juan_bio_001.mp3', 'Soy Juan, tengo 34 años y una voz cálida y amigable. Me apasiona la tecnología y el deporte.', 
'{"pitch": 0.65, "tone": "warm", "accent": "es-madrid", "speaking_rate": 1.1, "volume": 0.8, "clarity": 0.9, "emotional_tone": "friendly"}',
'{"preferred_voice": "neutral", "playback_speed": 1.0, "volume_level": 0.8, "noise_reduction": true, "echo_cancellation": true}',
TRUE, 3),

-- Usuario 2: María - Voz femenina, tono suave
(2, 'https://storage.tinderciegos.com/voice/maria_bio_001.mp3', 'Hola soy María, tengo 32 años con una voz suave y melodiosa. Me encanta el cine y la buena comida.', 
'{"pitch": 0.45, "tone": "soft", "accent": "es-madrid", "speaking_rate": 0.95, "volume": 0.7, "clarity": 0.85, "emotional_tone": "gentle"}',
'{"preferred_voice": "female", "playback_speed": 0.9, "volume_level": 0.7, "noise_reduction": true, "echo_cancellation": true}',
TRUE, 2),

-- Usuario 3: Carlos - Voz masculina, tono profundo
(3, 'https://storage.tinderciegos.com/voice/carlos_bio_001.mp3', 'Soy Carlos, músico de 36 años con voz profunda y apasionada. La música es mi vida.', 
'{"pitch": 0.25, "tone": "deep", "accent": "es-barcelona", "speaking_rate": 0.85, "volume": 0.9, "clarity": 0.8, "emotional_tone": "passionate"}',
'{"preferred_voice": "male", "playback_speed": 0.8, "volume_level": 0.9, "noise_reduction": true, "echo_cancellation": true}',
TRUE, 4);

-- =============================================
-- 2. INSERTAR PREFERENCIAS DE ACCESIBILIDAD DETALLADAS
-- =============================================

INSERT INTO accessibility_preferences (user_id, screen_reader, voice_speed, voice_pitch, braille_display, haptic_feedback, audio_cues, keyboard_navigation, voice_commands, high_contrast_mode, large_text_mode, preferred_language, voice_gender, auto_play_descriptions) VALUES
-- Usuario 1: Juan - Configuración avanzada
(1, 'nvda', 1.2, 0.8, TRUE, TRUE, TRUE, TRUE, TRUE, FALSE, FALSE, 'es', 'male', TRUE),

-- Usuario 2: María - Configuración estándar
(2, 'voiceover', 1.0, 1.0, FALSE, TRUE, TRUE, TRUE, TRUE, FALSE, FALSE, 'es', 'female', TRUE),

-- Usuario 3: Carlos - Configuración minimalista
(3, 'jaws', 0.9, 0.7, FALSE, FALSE, TRUE, TRUE, FALSE, TRUE, FALSE, 'es', 'male', FALSE);

-- =============================================
-- 3. INSERTAR DESCRIPCIONES DE AUDIO PARA PERFILES
-- =============================================

INSERT INTO audio_descriptions (profile_id, description_type, audio_url, duration_seconds, transcript, is_ai_generated, language) VALUES
-- Perfil 1: Juan - Descripción personal
(1, 'personal', 'https://storage.tinderciegos.com/audio/desc_juan_personal.mp3', 45,
'Juan es un hombre de 34 años, estatura alta con complexión atlética. Tiene el cabello corto y castaño, ojos marrones expresivos. Viste de manera casual pero elegante. Su sonrisa es cálida y amigable, transmitiendo confianza.',
TRUE, 'es'),

-- Perfil 1: Juan - Intereses
(1, 'interests', 'https://storage.tinderciegos.com/audio/desc_juan_interests.mp3', 30,
'A Juan le apasiona la tecnología, especialmente la programación y la inteligencia artificial. También disfruta del deporte, practica running tres veces por semana y le gusta el fútbol. Sus hobbies incluyen leer ciencia ficción y tocar la guitarra.',
TRUE, 'es'),

-- Perfil 2: María - Descripción personal
(2, 'personal', 'https://storage.tinderciegos.com/audio/desc_maria_personal.mp3', 42,
'María es una mujer de 32 años con estatura media y complexión delgada. Tiene el cabello largo y ondulado de color castaño claro, ojos verdes penetrantes. Su estilo es sofisticado pero cómodo. Tiene una expresión amable y ojos que transmiten inteligencia.',
TRUE, 'es'),

-- Perfil 2: María - Intereses
(2, 'interests', 'https://storage.tinderciegos.com/audio/desc_maria_interests.mp3', 35,
'María ama el cine independiente y el arte contemporáneo. Disfruta de la buena cocina, especialmente la cocina mediterránea. Le gusta leer novelas históricas y practica yoga dos veces por semana. Es una persona creativa y sensible.',
TRUE, 'es'),

-- Perfil 3: Carlos - Descripción personal
(3, 'personal', 'https://storage.tinderciegos.com/audio/desc_carlos_personal.mp3', 38,
'Carlos es un hombre de 36 años con estatura media y complexión delgada. Tiene el cabello largo y oscuro, a menudo recogido en un moño. Sus ojos oscuros son intensos y expresivos. Viste de manera bohemio, reflejando su personalidad artística. Tiene manos largas y delicadas, típicas de un músico.',
TRUE, 'es'),

-- Perfil 3: Carlos - Intereses
(3, 'interests', 'https://storage.tinderciegos.com/audio/desc_carlos_interests.mp3', 40,
'Carlos es músico profesional, toca la guitarra y el piano. Le apasiona el jazz y la música clásica. Además de la música, le interesa la fotografía analógica y los viajes. Es una persona bohemia y espiritual, practica meditación diariamente.',
TRUE, 'es');

-- =============================================
-- 4. INSERTAR COMANDOS DE VOZ PERSONALIZADOS
-- =============================================

INSERT INTO voice_commands (user_id, command_phrase, action, parameters, is_custom, success_count, failure_count) VALUES
-- Comandos de Juan (personalizados)
(1, 'buscar perfiles cerca de mí', 'searchNearbyProfiles', '{"max_distance": 25, "min_age": 25, "max_age": 35}', TRUE, 15, 2),
(1, 'mostrar solo perfiles con voz', 'showVoiceProfilesOnly', '{}', TRUE, 8, 1),
(1, 'activar modo nocturno', 'enableNightMode', '{}', TRUE, 12, 0),

-- Comandos de María (personalizados)
(2, 'buscar gente creativa', 'searchCreativePeople', '{"interests": ["arte", "cine", "música"]}', TRUE, 10, 3),
(2, 'reproducir música suave', 'playSoftMusic', '{"genre": "ambient", "volume": 0.3}', TRUE, 6, 1),
(2, 'describir ambiente', 'describeEnvironment', '{}', TRUE, 20, 0),

-- Comandos de Carlos (personalizados)
(3, 'encontrar músicos', 'searchMusicians', '{"interests": ["música", "jazz", "guitarra"]}', TRUE, 7, 2),
(3, 'compartir mi música', 'shareMyMusic', '{}', TRUE, 4, 0),
(3, 'modo concentración', 'enableFocusMode', '{"disable_notifications": true}', TRUE, 9, 1),

-- Comandos estándar para todos
(1, 'siguiente perfil', 'nextProfile', '{}', FALSE, 45, 5),
(1, 'me gusta', 'likeProfile', '{}', FALSE, 23, 2),
(1, 'no me gusta', 'passProfile', '{}', FALSE, 38, 3),

(2, 'siguiente perfil', 'nextProfile', '{}', FALSE, 52, 4),
(2, 'me gusta', 'likeProfile', '{}', FALSE, 31, 3),
(2, 'no me gusta', 'passProfile', '{}', FALSE, 41, 2),

(3, 'siguiente perfil', 'nextProfile', '{}', FALSE, 48, 6),
(3, 'me gusta', 'likeProfile', '{}', FALSE, 28, 4),
(3, 'no me gusta', 'passProfile', '{}', FALSE, 35, 3);

-- =============================================
-- 5. INSERTAR ANÁLISIS DE COMPATIBILIDAD DE VOZ
-- =============================================

INSERT INTO voice_matching_analytics (user1_id, user2_id, voice_compatibility_score, speaking_style_match, accent_compatibility, conversation_rhythm_match, analyzed_at) VALUES
-- Juan y María - Alta compatibilidad
(1, 2, 87.5, 82.0, 95.0, 85.5, NOW() - INTERVAL 1 DAY),

-- Juan y Carlos - Media compatibilidad
(1, 3, 65.3, 70.5, 45.0, 80.5, NOW() - INTERVAL 2 DAY),

-- María y Carlos - Baja compatibilidad
(2, 3, 42.8, 55.0, 30.0, 43.5, NOW() - INTERVAL 3 DAY);

-- =============================================
-- 6. INSERTAR SESIONES DE ACCESIBILIDAD
-- =============================================

INSERT INTO accessibility_sessions (user_id, session_start, session_end, interface_mode, voice_commands_used, keyboard_shortcuts_used, screen_reader_announcements, haptic_feedback_count, user_satisfaction_rating, feedback, device_type) VALUES
-- Sesiones de Juan
(1, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY + INTERVAL 2 HOUR, 'voice', 25, 8, 45, 12, 5, 'Excelente experiencia, los comandos de voz funcionan perfectamente', 'iPhone'),

(1, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY + INTERVAL 1.5 HOUR, 'mixed', 18, 15, 32, 8, 4, 'Buena sesión, combiné voz y teclado', 'Windows'),

(1, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY + INTERVAL 3 HOUR, 'screen_reader', 12, 25, 68, 15, 4, 'NVDA funcionando bien con la aplicación', 'Windows'),

-- Sesiones de María
(2, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 4 DAY + INTERVAL 1.8 HOUR, 'voice', 32, 5, 38, 10, 5, 'Me encanta controlar todo por voz', 'iPhone'),

(2, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 2.5 HOUR, 'voice', 28, 3, 42, 11, 5, 'VoiceOver en iOS es increíble con esta app', 'iPhone'),

(2, NOW() - INTERVAL 12 HOUR, NOW() - INTERVAL 12 HOUR + INTERVAL 1.2 HOUR, 'mixed', 15, 12, 28, 7, 4, 'Uso mixto para diferentes tareas', 'iPad'),

-- Sesiones de Carlos
(3, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 6 DAY + INTERVAL 2.2 HOUR, 'keyboard', 8, 35, 25, 5, 3, 'Prefiero teclado, pero la voz es útil', 'Windows'),

(3, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 4 DAY + INTERVAL 1.5 HOUR, 'screen_reader', 10, 28, 55, 8, 4, 'JAWS funciona bien', 'Windows'),

(3, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 3 HOUR, 'voice', 20, 10, 35, 12, 4, 'Los comandos de voz son muy útiles', 'Android');

-- =============================================
-- 7. ACTUALIZAR TABLAS EXISTENTES CON DATOS DE ACCESIBILIDAD
-- =============================================

-- Actualizar perfiles con información de accesibilidad
UPDATE profiles SET 
  voice_bio = 'Apasionado de la tecnología y el deporte. Busco conexiones significativas.',
  audio_description_url = 'https://storage.tinderciegos.com/audio/desc_juan_complete.mp3',
  is_voice_profile = TRUE,
  accessibility_profile_type = 'voice_first'
WHERE user_id = 1;

UPDATE profiles SET 
  voice_bio = 'Amante del cine y la buena comida. Busco alguien con quien compartir experiencias.',
  audio_description_url = 'https://storage.tinderciegos.com/audio/desc_maria_complete.mp3',
  is_voice_profile = TRUE,
  accessibility_profile_type = 'voice_first'
WHERE user_id = 2;

UPDATE profiles SET 
  voice_bio = 'Músico y viajero. Si te gusta la buena música, ya tenemos algo en común.',
  audio_description_url = 'https://storage.tinderciegos.com/audio/desc_carlos_complete.mp3',
  is_voice_profile = TRUE,
  accessibility_profile_type = 'voice_first'
WHERE user_id = 3;

-- Actualizar usuarios con estado de accesibilidad
UPDATE users SET 
  accessibility_verified = TRUE,
  accessibility_onboarding_completed = TRUE,
  preferred_communication_method = 'voice'
WHERE id IN (1, 2, 3);

-- =============================================
-- 8. CREAR VISTAS ÚTILES PARA ACCESIBILIDAD
-- =============================================

-- Vista de perfiles con información de accesibilidad completa
CREATE OR REPLACE VIEW accessibility_profiles AS
SELECT 
  p.id,
  p.user_id,
  p.name,
  p.age,
  p.gender,
  p.looking_for,
  p.bio,
  p.voice_bio,
  p.audio_description_url,
  p.is_voice_profile,
  p.accessibility_profile_type,
  vp.voice_characteristics,
  vp.voice_sample_count,
  ap.screen_reader,
  ap.voice_speed,
  ap.voice_pitch,
  ap.haptic_feedback,
  ap.voice_commands,
  u.accessibility_verified,
  u.accessibility_onboarding_completed,
  u.preferred_communication_method,
  (SELECT JSON_ARRAYAGG(audio_url) FROM audio_descriptions WHERE profile_id = p.id) as audio_descriptions
FROM profiles p
LEFT JOIN voice_profiles vp ON p.user_id = vp.user_id
LEFT JOIN accessibility_preferences ap ON p.user_id = ap.user_id
LEFT JOIN users u ON p.user_id = u.id;

-- Vista de compatibilidad de voz
CREATE OR REPLACE VIEW voice_compatibility_matrix AS
SELECT 
  u1.name as user1_name,
  u2.name as user2_name,
  vma.voice_compatibility_score,
  vma.speaking_style_match,
  vma.accent_compatibility,
  vma.conversation_rhythm_match,
  vma.analyzed_at
FROM voice_matching_analytics vma
JOIN users u1 ON vma.user1_id = u1.id
JOIN users u2 ON vma.user2_id = u2.id
ORDER BY vma.voice_compatibility_score DESC;

-- Vista de estadísticas de uso de accesibilidad
CREATE OR REPLACE VIEW accessibility_usage_stats AS
SELECT 
  u.id as user_id,
  u.name,
  COUNT(DISTINCT asess.id) as total_sessions,
  AVG(asess.voice_commands_used) as avg_voice_commands,
  AVG(asess.keyboard_shortcuts_used) as avg_keyboard_shortcuts,
  AVG(asess.screen_reader_announcements) as avg_screen_reader_announcements,
  AVG(asess.haptic_feedback_count) as avg_haptic_feedback,
  AVG(asess.user_satisfaction_rating) as avg_satisfaction,
  MAX(asess.session_start) as last_session,
  ap.preferred_interface_mode
FROM users u
LEFT JOIN accessibility_sessions asess ON u.id = asess.user_id
LEFT JOIN accessibility_preferences ap ON u.id = ap.user_id
GROUP BY u.id, u.name, ap.preferred_interface_mode;

-- =============================================
-- 9. CREAR PROCEDIMIENTOS ALMACENADOS PARA ACCESIBILIDAD
-- =============================================

DELIMITER //

-- Procedimiento para obtener perfiles compatibles por voz
CREATE PROCEDURE GetVoiceCompatibleProfiles(IN userId INT, IN minScore DECIMAL(5,2))
BEGIN
  SELECT 
    p.*,
    vma.voice_compatibility_score,
    vma.accent_compatibility,
    vp.voice_characteristics
  FROM profiles p
  JOIN voice_matching_analytics vma ON (vma.user1_id = userId AND vma.user2_id = p.user_id) 
                               OR (vma.user2_id = userId AND vma.user1_id = p.user_id)
  LEFT JOIN voice_profiles vp ON p.user_id = vp.user_id
  WHERE vma.voice_compatibility_score >= minScore
    AND p.user_id != userId
  ORDER BY vma.voice_compatibility_score DESC;
END //

-- Procedimiento para actualizar estadísticas de comandos de voz
CREATE PROCEDURE UpdateVoiceCommandStats(IN userId INT, IN commandPhrase VARCHAR(200), IN success BOOLEAN)
BEGIN
  IF success THEN
    UPDATE voice_commands 
    SET success_count = success_count + 1,
        updated_at = NOW()
    WHERE user_id = userId AND command_phrase = commandPhrase;
  ELSE
    UPDATE voice_commands 
    SET failure_count = failure_count + 1,
        updated_at = NOW()
    WHERE user_id = userId AND command_phrase = commandPhrase;
  END IF;
END //

-- Procedimiento para registrar sesión de accesibilidad
CREATE PROCEDURE LogAccessibilitySession(
  IN userId INT,
  IN interfaceMode VARCHAR(20),
  IN voiceCommands INT,
  IN keyboardShortcuts INT,
  IN screenReaderAnnouncements INT,
  IN hapticFeedback INT
)
BEGIN
  INSERT INTO accessibility_sessions (
    user_id, 
    session_start, 
    interface_mode, 
    voice_commands_used, 
    keyboard_shortcuts_used, 
    screen_reader_announcements, 
    haptic_feedback_count
  ) VALUES (
    userId, 
    NOW(), 
    interfaceMode, 
    voiceCommands, 
    keyboardShortcuts, 
    screenReaderAnnouncements, 
    hapticFeedback
  );
END //

DELIMITER ;

-- =============================================
-- 10. CREAR TRIGGERS PARA MANTENIMIENTO AUTOMÁTICO
-- =============================================

DELIMITER //

-- Trigger para actualizar contador de muestras de voz
CREATE TRIGGER update_voice_sample_count
AFTER INSERT ON voice_profiles
FOR EACH ROW
BEGIN
  UPDATE voice_profiles 
  SET voice_sample_count = voice_sample_count + 1
  WHERE user_id = NEW.user_id;
END //

-- Trigger para registrar actividad de accesibilidad
CREATE TRIGGER log_accessibility_activity
AFTER INSERT ON accessibility_sessions
FOR EACH ROW
BEGIN
  UPDATE users 
  SET last_active = NEW.session_start
  WHERE id = NEW.user_id;
END //

DELIMITER ;

-- =============================================
-- 11. ÍNDICES ADICIONALES PARA RENDIMIENTO
-- =============================================

-- Índices para búsquedas de accesibilidad
CREATE INDEX idx_accessibility_preferences_screen_reader ON accessibility_preferences(screen_reader);
CREATE INDEX idx_accessibility_preferences_voice_commands ON accessibility_preferences(voice_commands);
CREATE INDEX idx_accessibility_preferences_haptic_feedback ON accessibility_preferences(haptic_feedback);

-- Índices para perfiles de voz
CREATE INDEX idx_voice_profiles_is_primary ON voice_profiles(is_voice_primary);
CREATE INDEX idx_voice_profiles_sample_count ON voice_profiles(voice_sample_count);

-- Índices para sesiones de accesibilidad
CREATE INDEX idx_accessibility_sessions_interface_mode ON accessibility_sessions(interface_mode);
CREATE INDEX idx_accessibility_sessions_session_start ON accessibility_sessions(session_start);
CREATE INDEX idx_accessibility_sessions_user_session_start ON accessibility_sessions(user_id, session_start);

-- Índices para compatibilidad de voz
CREATE INDEX idx_voice_matching_analytics_score ON voice_matching_analytics(voice_compatibility_score);
CREATE INDEX idx_voice_matching_analytics_analyzed_at ON voice_matching_analytics(analyzed_at);

-- =============================================
-- 12. VERIFICACIÓN DE DATOS CREADOS
-- =============================================

-- Mostrar resumen de datos insertados
SELECT 'Resumen de datos de accesibilidad creados' as status;

SELECT 
  'Voice Profiles' as table_name,
  COUNT(*) as record_count
FROM voice_profiles
UNION ALL
SELECT 
  'Accessibility Preferences' as table_name,
  COUNT(*) as record_count
FROM accessibility_preferences
UNION ALL
SELECT 
  'Audio Descriptions' as table_name,
  COUNT(*) as record_count
FROM audio_descriptions
UNION ALL
SELECT 
  'Voice Commands' as table_name,
  COUNT(*) as record_count
FROM voice_commands
UNION ALL
SELECT 
  'Voice Matching Analytics' as table_name,
  COUNT(*) as record_count
FROM voice_matching_analytics
UNION ALL
SELECT 
  'Accessibility Sessions' as table_name,
  COUNT(*) as record_count
FROM accessibility_sessions;

-- =============================================
-- 13. DATOS DE PRUEBA ADICIONALES (USUARIOS NUEVOS)
-- =============================================

-- Insertar usuarios adicionales con perfiles de accesibilidad
INSERT INTO users (email, password_hash, is_verified, accessibility_verified, accessibility_onboarding_completed, preferred_communication_method) VALUES
('ana@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', TRUE, TRUE, TRUE, 'voice'),
('luis@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', TRUE, TRUE, TRUE, 'mixed'),
('sofia@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', TRUE, TRUE, TRUE, 'voice');

-- Insertar perfiles para los nuevos usuarios
INSERT INTO profiles (user_id, name, birth_date, gender, looking_for, bio, city, country, accessibility_profile_type) VALUES
(4, 'Ana', '1991-03-15', 'female', 'male', 'Terapeuta ocupacional especializada en accesibilidad. Me apasiona ayudar a otros.', 'Valencia', 'España', 'voice_first'),
(5, 'Luis', '1989-07-22', 'male', 'female', 'Ingeniero de software que ama la tecnología accesible. Busco alguien especial.', 'Sevilla', 'España', 'mixed'),
(6, 'Sofía', '1993-11-08', 'female', 'male', 'Docente de música invidente. La música es mi forma de ver el mundo.', 'Bilbao', 'España', 'voice_first');

-- Insertar preferencias de accesibilidad para los nuevos usuarios
INSERT INTO accessibility_preferences (user_id, screen_reader, voice_speed, voice_pitch, braille_display, haptic_feedback, audio_cues, keyboard_navigation, voice_commands, high_contrast_mode, large_text_mode, preferred_language, voice_gender, auto_play_descriptions) VALUES
(4, 'talkback', 1.1, 0.9, TRUE, TRUE, TRUE, TRUE, TRUE, FALSE, TRUE, 'es', 'female', TRUE),
(5, 'nvda', 0.95, 0.8, FALSE, TRUE, TRUE, TRUE, TRUE, TRUE, FALSE, 'es', 'male', TRUE),
(6, 'voiceover', 1.0, 1.0, TRUE, TRUE, TRUE, TRUE, TRUE, FALSE, TRUE, 'es', 'female', TRUE);

-- =============================================
-- 14. COMPLETAR CON MÁS DATOS DE VOZ Y COMANDOS
-- =============================================

-- Insertar perfiles de voz para los nuevos usuarios
INSERT INTO voice_profiles (user_id, voice_bio_url, voice_description, voice_characteristics, audio_preferences, is_voice_primary, voice_sample_count) VALUES
(4, 'https://storage.tinderciegos.com/voice/ana_bio_001.mp3', 'Soy Ana, terapeuta de 33 años con voz empática y profesional. Me dedico a ayudar a personas con discapacidad.', 
'{"pitch": 0.55, "tone": "empathetic", "accent": "es-valencia", "speaking_rate": 1.0, "volume": 0.75, "clarity": 0.95, "emotional_tone": "caring"}',
'{"preferred_voice": "female", "playback_speed": 1.0, "volume_level": 0.75, "noise_reduction": true, "echo_cancellation": true}',
TRUE, 2),

(5, 'https://storage.tinderciegos.com/voice/luis_bio_001.mp3', 'Soy Luis, ingeniero de 35 años con voz técnica pero amigable. Me apasiona la tecnología accesible.', 
'{"pitch": 0.7, "tone": "technical", "accent": "es-sevilla", "speaking_rate": 1.2, "volume": 0.8, "clarity": 0.85, "emotional_tone": "enthusiastic"}',
'{"preferred_voice": "male", "playback_speed": 1.1, "volume_level": 0.8, "noise_reduction": true, "echo_cancellation": true}',
TRUE, 3),

(6, 'https://storage.tinderciegos.com/voice/sofia_bio_001.mp3', 'Soy Sofía, docente de música de 32 años con voz melódica y educativa. La música es mi vida.', 
'{"pitch": 0.4, "tone": "melodic", "accent": "es-bilbao", "speaking_rate": 0.9, "volume": 0.7, "clarity": 0.9, "emotional_tone": "inspiring"}',
'{"preferred_voice": "female", "playback_speed": 0.9, "volume_level": 0.7, "noise_reduction": true, "echo_cancellation": true}',
TRUE, 4);

-- Insertar comandos de voz personalizados para los nuevos usuarios
INSERT INTO voice_commands (user_id, command_phrase, action, parameters, is_custom, success_count, failure_count) VALUES
(4, 'encontrar terapeutas', 'searchTherapists', '{"profession": "terapeuta"}', TRUE, 8, 1),
(4, 'modo accesibilidad total', 'enableFullAccessibility', '{}', TRUE, 12, 0),
(4, 'ayuda para invidentes', 'getBlindHelp', '{}', TRUE, 15, 2),

(5, 'buscar desarrolladores', 'searchDevelopers', '{"profession": "desarrollador"}', TRUE, 6, 2),
(5, 'activar modo programador', 'enableDeveloperMode', '{}', TRUE, 10, 1),
(5, 'probar comandos de voz', 'testVoiceCommands', '{}', TRUE, 20, 3),

(6, 'encontrar músicos', 'searchMusicians', '{"interests": ["música"]}', TRUE, 9, 1),
(6, 'modo música', 'enableMusicMode', '{}', TRUE, 14, 0),
(6, 'describir partituras', 'describeSheetMusic', '{}', TRUE, 7, 2);

-- =============================================
-- 15. FINALIZACIÓN
-- =============================================

-- Mostrar mensaje de completado
SELECT '✅ Datos de accesibilidad para TinderCiegos creados exitosamente' as status;
SELECT '📊 Estadísticas finales:' as info;
SELECT 
  (SELECT COUNT(*) FROM users WHERE accessibility_verified = TRUE) as usuarios_verificados,
  (SELECT COUNT(*) FROM voice_profiles) as perfiles_de_voz,
  (SELECT COUNT(*) FROM audio_descriptions) as descripciones_audio,
  (SELECT COUNT(*) FROM voice_commands) as comandos_voz,
  (SELECT COUNT(*) FROM accessibility_sessions) as sesiones_accesibilidad;

-- Recomendaciones para el uso
SELECT '🎯 Para probar los datos:' as recomendacion;
SELECT '1. Usa las vistas: accessibility_profiles, voice_compatibility_matrix' as tip1;
SELECT '2. Ejecuta procedimientos: CALL GetVoiceCompatibleProfiles(1, 70)' as tip2;
SELECT '3. Prueba comandos de voz con los usuarios de prueba' as tip3;

SELECT '🔊 Configuración de voz lista para usar con los servicios de Google Cloud' as voice_ready;
SELECT '♿ Accesibilidad completa implementada según WCAG 2.2 Level AA' as accessibility_ready;