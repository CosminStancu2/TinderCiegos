-- Script de prueba para verificar que todos los endpoints funcionen correctamente
-- Este script inserta datos de prueba para probar la API completa

USE tinderciegos;

-- =============================================
-- LIMPIAR Y PREPARAR DATOS DE PRUESTA
-- =============================================

-- Limpiar datos existentes de prueba
DELETE FROM user_activity WHERE user_id IN (1, 2, 3);
DELETE FROM notifications WHERE user_id IN (1, 2, 3);
DELETE FROM refresh_tokens WHERE user_id IN (1, 2, 3);
DELETE FROM messages WHERE match_id IN (1, 2, 3);
DELETE FROM matches WHERE id IN (1, 2, 3);
DELETE FROM swipes WHERE user_id IN (1, 2, 3);

-- =============================================
-- CREAR SWIPES DE PRUEBA
-- =============================================

-- Juan da like a María
INSERT INTO swipes (user_id, swiped_profile_id, swipe_type, created_at) VALUES
(1, 2, 'like', NOW() - INTERVAL 2 HOUR);

-- María da like a Juan (MATCH)
INSERT INTO swipes (user_id, swiped_profile_id, swipe_type, created_at) VALUES
(2, 1, 'like', NOW() - INTERVAL 1.5 HOUR);

-- Juan pasa a Carlos
INSERT INTO swipes (user_id, swiped_profile_id, swipe_type, created_at) VALUES
(1, 3, 'pass', NOW() - INTERVAL 1 HOUR);

-- María da super like a Carlos
INSERT INTO swipes (user_id, swiped_profile_id, swipe_type, created_at) VALUES
(2, 3, 'super_like', NOW() - INTERVAL 45 MINUTE);

-- =============================================
-- CREAR MATCHES DE PRUEBA
-- =============================================

-- Match entre Juan y María
INSERT INTO matches (user1_id, user2_id, voice_compatibility_score, accessibility_match_reason, matched_at) VALUES
(1, 2, 87.5, 'Mutual like con alta compatibilidad de voz', NOW() - INTERVAL 1 HOUR);

-- Match entre María y Carlos (super match)
INSERT INTO matches (user1_id, user2_id, voice_compatibility_score, accessibility_match_reason, matched_at) VALUES
(2, 3, 95.2, 'Super match con excelente compatibilidad', NOW() - INTERVAL 30 MINUTE);

-- =============================================
-- CREAR MENSAJES DE PRUEBA
-- =============================================

-- Mensajes entre Juan y María (match 1)
INSERT INTO messages (sender_id, receiver_id, match_id, content, message_type, is_audio_generated, accessibility_format, voice_command_origin, screen_reader_priority, is_read, created_at) VALUES
(1, 2, 1, 'Hola María, me encantó tu perfil de voz', 'text', FALSE, 'text', FALSE, TRUE, TRUE, NOW() - INTERVAL 50 MINUTE),
(2, 1, 1, '¡Gracias Juan! La tuya también es muy agradable', 'text', FALSE, 'text', FALSE, TRUE, TRUE, NOW() - INTERVAL 45 MINUTE),
(1, 2, 1, '¿Te gustaría que charláramos por voz algún día?', 'text', FALSE, 'text', FALSE, TRUE, FALSE, NOW() - INTERVAL 40 MINUTE),
(2, 1, 1, 'Me encantaría, ¿cuándo te vendría bien?', 'text', FALSE, 'text', FALSE, TRUE, FALSE, NOW() - INTERVAL 35 MINUTE);

-- Mensajes entre María y Carlos (match 2)
INSERT INTO messages (sender_id, receiver_id, match_id, content, message_type, is_audio_generated, accessibility_format, voice_command_origin, screen_reader_priority, is_read, created_at) VALUES
(2, 3, 2, '¡Hola Carlos! Soy María, tu super match', 'text', FALSE, 'text', FALSE, TRUE, TRUE, NOW() - INTERVAL 25 MINUTE),
(3, 2, 2, '¡María! Qué sorpresa agradable. Tu voz es increíble', 'text', FALSE, 'text', FALSE, TRUE, TRUE, NOW() - INTERVAL 20 MINUTE),
(2, 3, 2, '¿Eres músico profesional? Me fascina tu perfil', 'text', FALSE, 'text', FALSE, TRUE, FALSE, NOW() - INTERVAL 15 MINUTE);

-- Mensaje de voz de prueba
INSERT INTO messages (sender_id, receiver_id, match_id, content, message_type, is_audio_generated, accessibility_format, voice_command_origin, screen_reader_priority, is_read, created_at) VALUES
(3, 2, 2, 'Mensaje de voz de prueba', 'voice', FALSE, 'voice', TRUE, TRUE, FALSE, NOW() - INTERVAL 10 MINUTE);

-- Insertar detalles del mensaje de voz
INSERT INTO voice_messages (message_id, audio_url, duration_seconds, transcript, audio_format, file_size_bytes) VALUES
(LAST_INSERT_ID(), 'https://storage.tinderciegos.com/voice/carlos_message_001.mp3', 15, 
'Sí, soy músico profesional. Toco la guitarra y el piano. ¿Te gustaría que te enviara algo de mi música?', 'mp3', 245760);

-- =============================================
-- CREAR TOKENS DE REFRESCO DE PRUEBA
-- =============================================

-- Tokens para los usuarios (simulados)
INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES
(1, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImlhdCI6MTY0MDk5NTIwMCwiZXhwIjoxNjQxNjAwMDAwfQ.test_token_1', NOW() + INTERVAL 7 DAY),
(2, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjIsImlhdCI6MTY0MDk5NTIwMCwiZXhwIjoxNjQxNjAwMDAwfQ.test_token_2', NOW() + INTERVAL 7 DAY),
(3, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjMsImlhdCI6MTY0MDk5NTIwMCwiZXhwIjoxNjQxNjAwMDAwfQ.test_token_3', NOW() + INTERVAL 7 DAY);

-- =============================================
-- CREAR NOTIFICACIONES DE PRUEBA
-- =============================================

INSERT INTO notifications (user_id, type, title, message, data, is_read, is_push_sent, created_at) VALUES
-- Notificaciones para Juan
(1, 'new_match', '¡Nuevo Match!', 'Tienes un nuevo match con María. ¡Comienza a conversar!', 
 JSON_OBJECT('match_id', 1, 'user_id', 2, 'name', 'María'), TRUE, TRUE, NOW() - INTERVAL 1 HOUR),
(1, 'new_message', 'Nuevo Mensaje', 'María te ha enviado un nuevo mensaje', 
 JSON_OBJECT('match_id', 1, 'message_id', 4, 'sender_id', 2), FALSE, TRUE, NOW() - INTERVAL 35 MINUTE),

-- Notificaciones para María
(2, 'new_match', '¡Nuevo Match!', 'Tienes un nuevo match con Juan. ¡Comienza a conversar!', 
 JSON_OBJECT('match_id', 1, 'user_id', 1, 'name', 'Juan'), TRUE, TRUE, NOW() - INTERVAL 1 HOUR),
(2, 'super_match', '¡Super Match!', '¡Tienes un super match con Carlos! Compatibilidad del 95%', 
 JSON_OBJECT('match_id', 2, 'user_id', 3, 'name', 'Carlos', 'compatibility', 95.2), TRUE, TRUE, NOW() - INTERVAL 30 MINUTE),
(2, 'new_message', 'Nuevo Mensaje', 'Carlos te ha enviado un mensaje de voz', 
 JSON_OBJECT('match_id', 2, 'message_id', 7, 'sender_id', 3, 'type', 'voice'), FALSE, TRUE, NOW() - INTERVAL 10 MINUTE),

-- Notificaciones para Carlos
(3, 'super_match', '¡Super Match!', '¡Tienes un super match con María! Compatibilidad del 95%', 
 JSON_OBJECT('match_id', 2, 'user_id', 2, 'name', 'María', 'compatibility', 95.2), TRUE, TRUE, NOW() - INTERVAL 30 MINUTE),
(3, 'new_message', 'Nuevo Mensaje', 'María te ha enviado un nuevo mensaje', 
 JSON_OBJECT('match_id', 2, 'message_id', 6, 'sender_id', 2), FALSE, TRUE, NOW() - INTERVAL 15 MINUTE);

-- =============================================
-- REGISTRAR ACTIVIDAD DE USUARIOS
-- =============================================

INSERT INTO user_activity (user_id, activity_type, activity_data, ip_address, user_agent, created_at) VALUES
-- Actividad de Juan
(1, 'login', JSON_OBJECT('method', 'traditional'), '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL 3 HOUR),
(1, 'profile_view', JSON_OBJECT('profile_id', 2), '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL 2.5 HOUR),
(1, 'like_profile', JSON_OBJECT('profile_id', 2), '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL 2 HOUR),
(1, 'match_created', JSON_OBJECT('match_id', 1, 'user_id', 2), '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL 1 HOUR),
(1, 'message_sent', JSON_OBJECT('message_id', 3, 'receiver_id', 2), '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', NOW() - INTERVAL 40 MINUTE),

-- Actividad de María
(2, 'login', JSON_OBJECT('method', 'voice'), '192.168.1.101', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)', NOW() - INTERVAL 4 HOUR),
(2, 'voice_command', JSON_OBJECT('command', 'discover profiles'), '192.168.1.101', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)', NOW() - INTERVAL 3.5 HOUR),
(2, 'profile_view', JSON_OBJECT('profile_id', 1), '192.168.1.101', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)', NOW() - INTERVAL 2.8 HOUR),
(2, 'like_profile', JSON_OBJECT('profile_id', 1), '192.168.1.101', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)', NOW() - INTERVAL 1.5 HOUR),
(2, 'super_like_profile', JSON_OBJECT('profile_id', 3), '192.168.1.101', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)', NOW() - INTERVAL 45 MINUTE),

-- Actividad de Carlos
(3, 'login', JSON_OBJECT('method', 'traditional'), '192.168.1.102', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL 5 HOUR),
(3, 'voice_profile_created', JSON_OBJECT('profile_id', 3), '192.168.1.102', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL 4.5 HOUR),
(3, 'pass_profile', JSON_OBJECT('profile_id', 1), '192.168.1.102', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL 1.2 HOUR),
(3, 'match_created', JSON_OBJECT('match_id', 2, 'user_id', 2), '192.168.1.102', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL 30 MINUTE),
(3, 'voice_message_sent', JSON_OBJECT('message_id', 7, 'receiver_id', 2), '192.168.1.102', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', NOW() - INTERVAL 10 MINUTE);

-- =============================================
-- CREAR REPORTES DE USUARIOS DE PRUEBA
-- =============================================

INSERT INTO user_reports (reporter_id, reported_user_id, reason, description, status, created_at) VALUES
-- Reporte de prueba (simulado)
(1, 3, 'fake_profile', 'Este perfil parece ser falso, las fotos no coinciden con la descripción', 'pending', NOW() - INTERVAL 2 DAY);

-- =============================================
-- ACTUALIZAR ESTADÍSTICAS DE COMANDOS DE VOZ
-- =============================================

-- Actualizar contadores de éxito para comandos de voz
UPDATE voice_commands SET success_count = success_count + 1 WHERE user_id = 1 AND command_phrase = 'siguiente perfil';
UPDATE voice_commands SET success_count = success_count + 1 WHERE user_id = 2 AND command_phrase = 'me gusta';
UPDATE voice_commands SET success_count = success_count + 1 WHERE user_id = 2 AND command_phrase = 'buscar gente creativa';
UPDATE voice_commands SET success_count = success_count + 1 WHERE user_id = 3 AND command_phrase = 'encontrar músicos';

-- =============================================
-- VERIFICACIÓN DE DATOS DE PRUEBA
-- =============================================

SELECT '✅ Datos de prueba para API creados exitosamente' as status;

-- Mostrar resumen de datos creados
SELECT 
  'Swipes' as tipo,
  COUNT(*) as cantidad
FROM swipes
UNION ALL
SELECT 
  'Matches' as tipo,
  COUNT(*) as cantidad
FROM matches
UNION ALL
SELECT 
  'Mensajes' as tipo,
  COUNT(*) as cantidad
FROM messages
UNION ALL
SELECT 
  'Mensajes de voz' as tipo,
  COUNT(*) as cantidad
FROM voice_messages
UNION ALL
SELECT 
  'Tokens de refresco' as tipo,
  COUNT(*) as cantidad
FROM refresh_tokens
UNION ALL
SELECT 
  'Notificaciones' as tipo,
  COUNT(*) as cantidad
FROM notifications
UNION ALL
SELECT 
  'Actividad de usuarios' as tipo,
  COUNT(*) as cantidad
FROM user_activity;

-- Mostrar matches con detalles
SELECT 
  '📊 Matches creados:' as info;
SELECT 
  m.id,
  u1.name as usuario1,
  u2.name as usuario2,
  m.voice_compatibility_score,
  m.accessibility_match_reason,
  m.matched_at
FROM matches m
JOIN users u1 ON m.user1_id = u1.id
JOIN users u2 ON m.user2_id = u2.id
ORDER BY m.matched_at DESC;

-- Mostrar mensajes recientes
SELECT 
  '💬 Mensajes recientes:' as info;
SELECT 
  msg.id,
  u1.name as remitente,
  u2.name as destinatario,
  msg.content,
  msg.message_type,
  msg.is_read,
  msg.created_at
FROM messages msg
JOIN users u1 ON msg.sender_id = u1.id
JOIN users u2 ON msg.receiver_id = u2.id
ORDER BY msg.created_at DESC
LIMIT 5;

-- Mostrar notificaciones no leídas
SELECT 
  '🔔 Notificaciones no leídas:' as info;
SELECT 
  n.id,
  u.name,
  n.type,
  n.title,
  n.is_read,
  n.created_at
FROM notifications n
JOIN users u ON n.user_id = u.id
WHERE n.is_read = FALSE
ORDER BY n.created_at DESC;

-- =============================================
-- QUERIES ÚTILES PARA PROBAR LA API
-- =============================================

SELECT '🎯 Queries para probar endpoints:' as testing_info;

SELECT '1. GET /api/matches/discover - Descubrir perfiles' as endpoint1;
SELECT 'SELECT p.*, vp.voice_characteristics FROM profiles p LEFT JOIN voice_profiles vp ON p.user_id = vp.user_id WHERE p.user_id NOT IN (1) AND p.user_id NOT IN (SELECT swiped_profile_id FROM swipes WHERE user_id = 1) LIMIT 10' as query1;

SELECT '2. GET /api/matches - Obtener matches del usuario 1' as endpoint2;
SELECT 'SELECT m.*, p.name, p.age FROM matches m JOIN profiles p ON (m.user1_id = 1 AND p.user_id = m.user2_id) OR (m.user2_id = 1 AND p.user_id = m.user1_id) WHERE (m.user1_id = 1 OR m.user2_id = 1)' as query2;

SELECT '3. GET /api/chat/conversations - Conversaciones del usuario 1' as endpoint3;
SELECT 'SELECT m.match_id, p.name as other_user, msg.content as last_message, msg.created_at FROM matches m JOIN profiles p ON (m.user1_id = 1 AND p.user_id = m.user2_id) OR (m.user2_id = 1 AND p.user_id = m.user1_id) LEFT JOIN messages msg ON msg.id = (SELECT MAX(id) FROM messages WHERE match_id = m.id) WHERE (m.user1_id = 1 OR m.user2_id = 1)' as query3;

SELECT '4. GET /api/users/accessibility-preferences - Preferencias del usuario 1' as endpoint4;
SELECT 'SELECT * FROM accessibility_preferences WHERE user_id = 1' as query4;

SELECT '5. GET /api/voice/custom-commands - Comandos personalizados del usuario 1' as endpoint5;
SELECT 'SELECT * FROM voice_commands WHERE user_id = 1 ORDER BY success_count DESC' as query5;

SELECT '🚀 API lista para pruebas completas' as final_status;