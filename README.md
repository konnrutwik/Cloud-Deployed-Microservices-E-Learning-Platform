# Lumen — Cloud-Deployed Microservices E-Learning Platform

An MSc Computer Science final-year project: a course management / e-learning
platform built as four independent Spring Boot microservices behind an API
Gateway, with a React frontend, MySQL persistence, JWT authentication, and
Docker Compose orchestration.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Proposed System](#4-proposed-system)
5. [Technologies](#5-technologies)
6. [System Architecture](#6-system-architecture)
7. [Microservices Explanation](#7-microservices-explanation)
8. [Database Design](#8-database-design)
9. [API Documentation](#9-api-documentation)
10. [Security](#10-security)
11. [Docker](#11-docker)
12. [AWS Deployment](#12-aws-deployment)
13. [Testing](#13-testing)
14. [Screenshots](#14-screenshots)
15. [Future Scope](#15-future-scope)
16. [Conclusion](#16-conclusion)

---

## 1. Project Overview

Lumen lets **instructors** publish courses made of ordered **modules**,
**students** browse, enroll, and track their progress module-by-module, and
**administrators** oversee the whole platform. The system is deliberately
built as microservices rather than a monolith to demonstrate service
decomposition, independent deployability, and inter-service communication —
core topics for a cloud computing / distributed systems module.

## 2. Problem Statement

Traditional monolithic LMS platforms couple authentication, content
management, and notifications into a single deployable unit, which makes
independent scaling, technology choices, and fault isolation difficult.
This project explores how a course-management platform can instead be
decomposed into focused, independently deployable services that
communicate over REST and Feign, fronted by a single API Gateway.

## 3. Objectives

- Design and implement a secure, role-based e-learning platform using
  microservices.
- Demonstrate JWT-based authentication/authorization shared consistently
  across services.
- Demonstrate synchronous inter-service communication (OpenFeign and
  RestClient).
- Provide a complete, containerized deployment story (Docker Compose → AWS
  EC2).
- Produce clean, testable, well-documented Spring Boot code suitable for
  a viva walkthrough.

## 4. Proposed System

Four Spring Boot services — **API Gateway**, **Auth Service**, **Course
Service**, **Notification Service** — sit behind a single entry point. The
React SPA talks only to the gateway. Course Service calls Auth Service (via
Feign) to resolve display names, and calls Notification Service (via
RestClient) to trigger enrollment/completion emails, keeping every service
independently deployable and independently scalable.

## 5. Technologies

**Backend:** Java 21, Spring Boot 3.3, Spring Security 6, Spring Data JPA /
Hibernate, Spring Cloud Gateway, Spring Cloud OpenFeign, JWT (jjwt), Maven,
Lombok, Jakarta Validation, springdoc-openapi (Swagger), JUnit 5, Mockito.

**Database:** MySQL 8.

**Frontend:** React 18, Vite, React Router, Axios, Tailwind CSS.

**DevOps:** Docker, Docker Compose, Git, AWS EC2.

## 6. System Architecture

```mermaid
flowchart TB
    subgraph Client
        FE["React Frontend<br/>(Vite + Tailwind)"]
    end

    subgraph Gateway
        GW["API Gateway<br/>Spring Cloud Gateway :8080<br/>JWT filter · CORS · routing"]
    end

    subgraph Services["Microservices"]
        AUTH["Auth Service :8081<br/>Users · Roles · JWT"]
        COURSE["Course Service :8082<br/>Courses · Modules · Enrollments · Progress"]
        NOTIF["Notification Service :8083<br/>Email notifications"]
    end

    DB[("MySQL 8<br/>elearning_db")]

    FE -->|HTTPS / REST| GW
    GW --> AUTH
    GW --> COURSE
    GW --> NOTIF
    AUTH --> DB
    COURSE --> DB
    NOTIF --> DB
    COURSE -.Feign: resolve user name.-> AUTH
    COURSE -.RestClient: trigger email.-> NOTIF
```

## 7. Microservices Explanation

### API Gateway (`api-gateway`, port 8080)
Single entry point for the frontend. Routes requests by path to the
appropriate downstream service, applies global CORS configuration, and runs
a global JWT filter that rejects requests with missing/invalid/expired
tokens before they ever reach a backend service (with a whitelist for
login/register/refresh, Swagger, and public course browsing).

### Auth Service (`auth-service`, port 8081)
Owns the `users` and `refresh_tokens` tables. Handles registration, login,
refresh-token rotation, logout, profile management, and exposes an internal
endpoint (`/api/auth/internal/users/{id}`) that other services call via
Feign to resolve a user's display name. Issues HS256 JWTs containing the
user's id, email (subject) and role.

### Course Service (`course-service`, port 8082)
Owns courses, categories, modules, enrollments and progress. Implements
course/module CRUD (instructor-owned, admin-overridable), search &
pagination, enrollment, module-completion tracking, and dashboard
analytics for students/instructors. Uses **Spring Cloud OpenFeign**
(`AuthServiceClient`) to resolve instructor/student names from Auth
Service, and a `RestClient` call to Notification Service to trigger
enrollment/completion emails.

### Notification Service (`notification-service`, port 8083)
Stateless-ish service that receives notification requests from Course
Service, renders a subject/body, sends the email via **Spring Mail**, and
persists a `notifications` record for auditing. When no SMTP credentials
are configured (`MAIL_ENABLED=false`), it logs the email instead of
sending it, so the rest of the platform still works end-to-end in a local
demo.

### Communication flow

```
Frontend
   │  REST + JWT (Authorization: Bearer <token>)
   ▼
API Gateway  (validates JWT, routes by path)
   │
   ├──▶ Auth Service         (register / login / refresh / profile)
   ├──▶ Course Service       (courses / modules / enrollments / progress)
   │        │  Feign (Authorization header forwarded)
   │        ├──▶ Auth Service          (resolve user's display name)
   │        │  RestClient
   │        └──▶ Notification Service  (enrollment / completion email)
   └──▶ Notification Service (list notifications for a user)
```

## 8. Database Design

All services share one MySQL schema (`elearning_db`) in this project for
simplicity — each service only reads/writes the tables it conceptually
owns, which keeps the door open to full database-per-service later.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    CATEGORIES ||--o{ COURSES : groups
    COURSES ||--o{ MODULES : contains
    COURSES ||--o{ ENROLLMENTS : has
    COURSES ||--o{ PROGRESS : tracks
    MODULES ||--o{ PROGRESS : "completed via"
    USERS ||--o{ NOTIFICATIONS : receives

    USERS {
        bigint id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password
        varchar role
        boolean enabled
    }
    REFRESH_TOKENS {
        bigint id PK
        varchar token UK
        bigint user_id FK
        datetime expiry_date
    }
    CATEGORIES {
        bigint id PK
        varchar name UK
        varchar description
    }
    COURSES {
        bigint id PK
        varchar title
        text description
        bigint instructor_id
        varchar instructor_name
        bigint category_id FK
        decimal price
        boolean published
    }
    MODULES {
        bigint id PK
        bigint course_id FK
        varchar title
        text content
        int module_order
    }
    ENROLLMENTS {
        bigint id PK
        bigint student_id
        bigint course_id FK
        datetime enrolled_at
    }
    PROGRESS {
        bigint id PK
        bigint student_id
        bigint course_id FK
        bigint module_id FK
        boolean completed
    }
    NOTIFICATIONS {
        bigint id PK
        bigint user_id
        varchar recipient_email
        varchar type
        varchar subject
        text message
        boolean sent
    }
```

See [`database/schema.sql`](database/schema.sql) for the full DDL
(constraints, indexes) and [`database/data.sql`](database/data.sql) for
demo seed data.

## 9. API Documentation

Every service exposes Swagger UI once running:

| Service              | Swagger UI (direct)                              |
|-----------------------|---------------------------------------------------|
| Auth Service           | `http://localhost:8081/swagger-ui.html`           |
| Course Service          | `http://localhost:8082/swagger-ui.html`           |
| Notification Service    | `http://localhost:8083/swagger-ui.html`           |

### Key endpoints (routed through the gateway at `http://localhost:8080`)

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout
GET    /api/auth/profile
PUT    /api/auth/profile
GET    /api/admin/users                    [ADMIN]

GET    /api/courses?search=&categoryId=&page=&size=
GET    /api/courses/{id}
POST   /api/courses                        [INSTRUCTOR]
PUT    /api/courses/{id}                   [INSTRUCTOR/ADMIN]
DELETE /api/courses/{id}                   [INSTRUCTOR/ADMIN]
GET    /api/courses/my                     [INSTRUCTOR]

GET    /api/courses/{id}/modules
POST   /api/courses/{id}/modules           [INSTRUCTOR/ADMIN]
PUT    /api/courses/{id}/modules/{moduleId}[INSTRUCTOR/ADMIN]
DELETE /api/courses/{id}/modules/{moduleId}[INSTRUCTOR/ADMIN]

POST   /api/courses/{id}/enroll            [STUDENT]
GET    /api/enrollments/my-courses         [STUDENT]
GET    /api/courses/{id}/students          [INSTRUCTOR/ADMIN]

POST   /api/progress                       [STUDENT]
GET    /api/progress/course/{courseId}     [STUDENT]

GET    /api/analytics/student              [STUDENT]
GET    /api/analytics/instructor           [INSTRUCTOR]

GET    /api/admin/courses                  [ADMIN]
DELETE /api/admin/courses/{id}             [ADMIN]
GET    /api/admin/stats                    [ADMIN]

GET    /api/categories
POST   /api/categories                     [INSTRUCTOR/ADMIN]
```

## 10. Security

- **JWT (HS256)** issued by Auth Service on login/register, containing the
  user id, email (subject) and role, signed with a shared `JWT_SECRET`.
- **BCrypt** password hashing (Spring Security's `BCryptPasswordEncoder`).
- **Refresh tokens** persisted server-side (`refresh_tokens` table) so they
  can be revoked on logout and rotated on refresh.
- **Defense in depth**: the API Gateway validates the JWT once at the edge
  *and* each downstream service validates it again independently — a
  service is never implicitly trusted just because a request reached it
  through the gateway.
- **Role-based access control** via Spring Security's
  `@PreAuthorize("hasRole('...')")` on controller methods, backed by a
  custom `JwtAuthenticationFilter` in each service.
- **Custom `AuthenticationEntryPoint`** (401 JSON body) and
  **`AccessDeniedHandler`** (403 JSON body) so API errors are always
  structured JSON, never a servlet-container HTML page.
- **Ownership checks**: instructors can only modify their own courses and
  modules (verified in the service layer); admins can override.

### JWT authentication flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant GW as API Gateway
    participant A as Auth Service
    participant C as Course Service

    U->>GW: POST /api/auth/login {email, password}
    GW->>A: forward request
    A->>A: verify BCrypt password
    A->>A: generate access + refresh JWT
    A-->>GW: 200 {accessToken, refreshToken, user}
    GW-->>U: 200 {accessToken, refreshToken, user}

    U->>GW: GET /api/courses/my (Authorization: Bearer accessToken)
    GW->>GW: validate JWT signature & expiry
    GW->>C: forward request (+ X-User-* headers)
    C->>C: validate JWT again, extract userId/role
    C-->>GW: 200 [...courses]
    GW-->>U: 200 [...courses]

    Note over U,A: When accessToken expires
    U->>GW: POST /api/auth/refresh {refreshToken}
    GW->>A: forward request
    A->>A: look up refresh token, check expiry
    A-->>U: 200 {new accessToken, same refreshToken}
```

## 11. Docker

Every service ships a multi-stage `Dockerfile` (Maven build → slim JRE
runtime for the Java services; Node build → Nginx for the frontend). The
root [`docker-compose.yml`](docker-compose.yml) starts MySQL, all four
backend services, and the frontend together, wired on a single bridge
network with a named volume for MySQL data.

```bash
cp .env.example .env      # then edit JWT_SECRET / MYSQL_ROOT_PASSWORD
docker compose up --build
```

| Service              | Container port | Host port |
|------------------------|-----------------|-----------|
| MySQL                   | 3306            | 3306      |
| Auth Service             | 8081            | 8081      |
| Course Service            | 8082            | 8082      |
| Notification Service      | 8083            | 8083      |
| API Gateway                | 8080            | 8080      |
| Frontend (Nginx)             | 80              | 3000      |

## 12. AWS Deployment

See [`deployment/aws-deployment.md`](deployment/aws-deployment.md) for a
full, free-tier-friendly walkthrough: launching an EC2 instance, installing
Docker/Git, cloning the repo, configuring `.env`, running
`docker compose up --build`, and opening the right Security Group ports.

## 13. Testing

Each Java service has JUnit 5 + Mockito unit tests covering its core
business logic:

- **Auth Service**: registration (including duplicate-email rejection),
  login (success and wrong-password), Spring context load.
- **Course Service**: course creation (including the Feign call to resolve
  the instructor's name), not-found handling, ownership authorization
  (instructor vs. admin vs. unrelated user), Spring context load.
- **Notification Service**: notification creation triggers an email send
  and persists a record, Spring context load.
- **API Gateway**: Spring context load with the routing/JWT configuration
  active.

Run tests per service:

```bash
cd auth-service && ./mvnw test
cd course-service && ./mvnw test
cd notification-service && ./mvnw test
cd api-gateway && ./mvnw test
```

(No Maven wrapper is bundled in this archive — use a locally installed
Maven, e.g. `mvn test`, or generate the wrapper with `mvn -N
wrapper:wrapper`.)

## 14. Screenshots

_Add screenshots here after running the platform locally, e.g.:_

- Home page / course catalog
- Student dashboard with progress bars
- Instructor "Manage Modules" screen
- Admin statistics page
- Swagger UI for Course Service

## 15. Future Scope

- Database-per-service (separate MySQL schemas/instances per
  microservice) for true data ownership.
- Service discovery (Eureka/Consul) and a circuit breaker
  (Resilience4j) around the Feign/RestClient calls for resilience at
  scale.
- Asynchronous notifications via a message broker (Kafka/RabbitMQ)
  instead of a synchronous REST call from Course Service.
- Payment integration for paid courses.
- Video/file upload and streaming for module content.
- Kubernetes manifests for production-grade orchestration.

## 16. Conclusion

Lumen demonstrates the full lifecycle of a microservices-based system: a
Spring Cloud Gateway front door, independently deployable Spring Boot
services communicating over REST/Feign, a MySQL-backed relational schema,
JWT-secured role-based access control, a modern React frontend, complete
Docker Compose orchestration, and a path to production on AWS EC2 — all
implemented with real, working code suitable for both an MSc final-year
submission and a technical interview walkthrough.
