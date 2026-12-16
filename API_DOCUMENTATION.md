# SkillBridge API Documentation

All external API traffic enters through the **API Gateway (`http://localhost:8080`)** or via the **Nginx Frontend Proxy (`http://localhost:3000/api`)**. Authenticated endpoints require `Authorization: Bearer <JWT>`.

---

## 1. Auth & User Management (`auth-service` :8081)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `STUDENT` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive signed JWT |
| `GET` | `/api/users/me` | Authenticated | Fetch current user profile, roles, phone, and bio |
| `PATCH` | `/api/users/me` | Authenticated | Update current user `fullName`, `phone`, and `bio` |
| `GET` | `/api/users` | `ADMIN`, `REVIEWER` | List all registered user accounts |
| `POST` | `/api/users/reviewers` | `ADMIN` | Create a new `REVIEWER` account |
| `PATCH` | `/api/users/{id}/role` | `ADMIN` | Promote or change a user's RBAC role (`STUDENT`, `REVIEWER`, `ADMIN`) |
| `PATCH` | `/api/users/{id}/toggle-active` | `ADMIN` | Suspend or reactivate a user account |

---

## 2. Courses, Classroom, Quizzes & Admin Roster (`course-service` :8082)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/courses` | Public | List all `PUBLISHED` courses with video modules |
| `GET` | `/api/courses/{id}` | Public | Fetch full course details and syllabus modules |
| `POST` | `/api/courses` | `ADMIN`, `REVIEWER` | Publish a new multi-module video course |
| `DELETE` | `/api/courses/{id}` | `ADMIN` | Delete a course batch and its enrollments |
| `POST` | `/api/courses/enroll` | `STUDENT` | Enroll in a course (triggers async notification to `notif-service`) |
| `GET` | `/api/courses/enrolled/me` | `STUDENT` | List courses enrolled by the current student |
| `GET` | `/api/courses/modules/{moduleId}/doubts` | Public | List all Q&A doubts and verified answers for a module |
| `POST` | `/api/courses/modules/{moduleId}/doubts` | Authenticated | Post a question on a lecture module |
| `POST` | `/api/courses/doubts/{doubtId}/answer` | Authenticated | Post an answer to a doubt (notifies the question author) |
| `GET` | `/api/courses/progress/me` | Authenticated | Fetch completed `moduleId` list for the current user |
| `POST` | `/api/courses/modules/{moduleId}/toggle-complete` | Authenticated | Toggle module completion status in MySQL |
| `GET` | `/api/courses/quizzes` | Public | Fetch topic-grouped quiz questions |
| `POST` | `/api/courses/quizzes/submit` | Authenticated | Record a quiz score attempt in MySQL |
| `GET` | `/api/courses/quizzes/my-stats` | Authenticated | Fetch attempt count and average score percentage |
| `GET` | `/api/courses/{courseId}/certificate` | Authenticated | Generate verifiable completion certificate once 100% of modules are done |
| `GET` | `/api/courses/admin/overview` | `ADMIN`, `REVIEWER` | Fetch batch metrics and enrolled student rosters |
| `DELETE` | `/api/courses/admin/enrollments/{enrollmentId}` | `ADMIN`, `REVIEWER` | Remove/unenroll a student from a course |

---

## 3. Notifications (`notif-service` :8083)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications/me` | Authenticated | Retrieve notifications for the signed-in user |
| `POST` | `/api/notifications` | Authenticated / Internal | Create a new notification record (invoked internally by `course-service`) |
