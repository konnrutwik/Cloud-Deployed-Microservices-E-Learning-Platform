-- ============================================================
-- Demo / Sample Data - NOT FOR PRODUCTION USE
-- Passwords below are BCrypt hashes of the plaintext "Demo@1234"
-- ============================================================
USE elearning_db;

-- Demo users (password for all = "Demo@1234")
-- bcrypt hash below corresponds to plaintext "Demo@1234" (10 rounds)
INSERT INTO users (first_name, last_name, email, password, role, enabled) VALUES
('Alice', 'Admin',     'admin@demo.com',      '$2b$10$KDvA2yTqtbiJg4HbOHOFyuievCOZOzrC1bfJDG8GB6X3Xy6W677Vu', 'ADMIN', TRUE),
('Ian',   'Instructor','instructor@demo.com', '$2b$10$KDvA2yTqtbiJg4HbOHOFyuievCOZOzrC1bfJDG8GB6X3Xy6W677Vu', 'INSTRUCTOR', TRUE),
('Sam',   'Student',   'student@demo.com',    '$2b$10$KDvA2yTqtbiJg4HbOHOFyuievCOZOzrC1bfJDG8GB6X3Xy6W677Vu', 'STUDENT', TRUE);

-- Sample categories
INSERT INTO categories (name, description) VALUES
('Programming', 'Software development and programming languages'),
('Cloud & DevOps', 'Cloud computing, containers and CI/CD'),
('Data Science', 'Data analysis, machine learning and statistics');

-- Sample courses (instructor_id = 2 -> Ian Instructor)
INSERT INTO courses (title, description, instructor_id, instructor_name, category_id, price, published) VALUES
('Java Spring Boot Masterclass', 'Learn to build production-grade REST APIs with Spring Boot 3.', 2, 'Ian Instructor', 1, 49.99, TRUE),
('Docker & Kubernetes Fundamentals', 'Containerize and deploy applications with confidence.', 2, 'Ian Instructor', 2, 39.99, TRUE),
('Introduction to Machine Learning', 'A beginner friendly introduction to ML concepts.', 2, 'Ian Instructor', 3, 59.99, TRUE);

-- Sample modules for course 1
INSERT INTO modules (course_id, title, content, module_order) VALUES
(1, 'Getting Started with Spring Boot', 'Project setup, dependencies and application structure.', 1),
(1, 'Building REST Controllers', 'Creating REST endpoints, DTOs and validation.', 2),
(1, 'Spring Data JPA', 'Repositories, entities and relationships.', 3),
(1, 'Securing APIs with JWT', 'Spring Security, JWT tokens and role based access.', 4);

-- Sample modules for course 2
INSERT INTO modules (course_id, title, content, module_order) VALUES
(2, 'Docker Basics', 'Images, containers and Dockerfiles.', 1),
(2, 'Docker Compose', 'Multi-container applications.', 2),
(2, 'Kubernetes Overview', 'Pods, deployments and services.', 3);

-- Sample enrollment (student_id = 3 -> Sam Student enrolled in course 1)
INSERT INTO enrollments (student_id, course_id) VALUES (3, 1);

-- Sample progress (Sam completed the first module of course 1)
INSERT INTO progress (student_id, course_id, module_id, completed) VALUES (3, 1, 1, TRUE);

-- NOTE: All three demo accounts use the password: Demo@1234
-- These are DEMO credentials only and must never be used in production.
