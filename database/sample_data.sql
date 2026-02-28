-- Insert sample data for testing
USE tinderciegos;

-- Sample Users (password: password123)
INSERT INTO users (email, password_hash, is_verified) VALUES
('juan@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', TRUE),
('maria@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', TRUE),
('carlos@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', TRUE);

-- Sample Profiles
INSERT INTO profiles (user_id, name, birth_date, gender, looking_for, bio, city, country, latitude, longitude, height_cm, body_type, exercise, education, work) VALUES
(1, 'Juan', '1990-05-15', 'male', 'female', 'Me encanta viajar y hacer deporte. Busco alguien divertida.', 'Madrid', 'España', 40.4168, -3.7038, 180, 'athletic', 'regularly', 'Ingeniería', 'Desarrollador'),
(2, 'María', '1992-08-22', 'female', 'male', 'Amante del cine y la buena comida. ¿Conocemos un lugar nuevo?', 'Madrid', 'España', 40.4168, -3.7038, 165, 'average', 'sometimes', 'Marketing', 'Marketing Manager'),
(3, 'Carlos', '1988-12-10', 'male', 'female', 'Músico y viajero. Si te gusta la buena música, ya tenemos algo en común.', 'Barcelona', 'España', 41.3851, 2.1734, 175, 'slim', 'daily', 'Música', 'Músico');

-- Sample Photos
INSERT INTO profile_photos (user_id, photo_url, is_main) VALUES
(1, 'https://picsum.photos/seed/juan1/400/600.jpg', TRUE),
(1, 'https://picsum.photos/seed/juan2/400/600.jpg', FALSE),
(2, 'https://picsum.photos/seed/maria1/400/600.jpg', TRUE),
(2, 'https://picsum.photos/seed/maria2/400/600.jpg', FALSE),
(3, 'https://picsum.photos/seed/carlos1/400/600.jpg', TRUE);

-- Sample Interests
INSERT INTO user_interests (user_id, interest) VALUES
(1, 'travel'),
(1, 'sports'),
(1, 'music'),
(2, 'movies'),
(2, 'food'),
(2, 'art'),
(3, 'music'),
(3, 'travel'),
(3, 'photography');