# SkillBridge Database Design (Database-per-Service)

SkillBridge isolates data across three dedicated MySQL 8 schemas (`skillbridge_auth`, `skillbridge_course`, and `skillbridge_notif`) inside `skillbridge-mysql` so each microservice owns its domain tables independently.

---

## 1. `skillbridge_auth` (Owned by `auth-service`)
- **`users`**: `id`, `full_name`, `email` (unique), `password_hash`, `active`, `created_at`, `updated_at`
- **`roles`**: `id`, `name` (`ROLE_ADMIN`, `ROLE_STUDENT`, `ROLE_REVIEWER`)
- **`user_roles`**: Join table linking `user_id` and `role_id`
- **`user_profiles`**: `id`, `user_id` (unique FK), `phone`, `bio`, `created_at`, `updated_at`

---

## 2. `skillbridge_course` (Owned by `course-service`)
- **`courses`**: `id`, `title` (unique), `description`, `level`, `status` (`DRAFT`, `PUBLISHED`), `created_by_email`, `created_at`, `updated_at`
- **`course_modules`**: `id`, `course_id` (FK), `title`, `order_index`, `summary`, `video_url`
- **`enrollments`**: `id`, `course_id` (FK), `student_email`, `enrolled_at` (unique composite `(student_email, course_id)`)
- **`module_doubts`**: `id`, `module_id`, `asked_by_email`, `question`, `answer`, `answered_by_email`, `created_at`
- **`lesson_progress`**: `id`, `student_email`, `module_id`, `completed_at` (unique composite `(student_email, module_id)`)
- **`quiz_questions`**: `id`, `topic`, `question`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_index`, `explanation`
- **`quiz_attempts`**: `id`, `student_email`, `topic`, `score`, `total`, `attempted_at`

---

## 3. `skillbridge_notif` (Owned by `notif-service`)
- **`notifications`**: `id`, `recipient_email`, `title`, `message`, `read_flag`, `created_at`
