package com.skillbridge.course.service;

import com.skillbridge.course.client.NotificationClient;
import com.skillbridge.course.dto.CourseResponse;
import com.skillbridge.course.dto.CreateCourseRequest;
import com.skillbridge.course.entity.*;
import com.skillbridge.course.exception.DuplicateResourceException;
import com.skillbridge.course.exception.ResourceNotFoundException;
import com.skillbridge.course.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ModuleDoubtRepository doubtRepository;
    private final LessonProgressRepository progressRepository;
    private final QuizQuestionRepository quizQuestionRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final NotificationClient notificationClient;

    public CourseService(
        CourseRepository courseRepository,
        EnrollmentRepository enrollmentRepository,
        ModuleDoubtRepository doubtRepository,
        LessonProgressRepository progressRepository,
        QuizQuestionRepository quizQuestionRepository,
        QuizAttemptRepository quizAttemptRepository,
        NotificationClient notificationClient
    ) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.doubtRepository = doubtRepository;
        this.progressRepository = progressRepository;
        this.quizQuestionRepository = quizQuestionRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.notificationClient = notificationClient;
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getPublishedCourses() {
        return courseRepository.findByStatus(CourseStatus.PUBLISHED).stream()
            .map(this::toCourseResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long id) {
        Course course = courseRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        return toCourseResponse(course);
    }

    @Transactional
    public CourseResponse createCourse(CreateCourseRequest request, String createdByEmail) {
        if (courseRepository.existsByTitleIgnoreCase(request.title().trim())) {
            throw new DuplicateResourceException("A course with this title already exists");
        }

        Course course = new Course();
        course.setTitle(request.title().trim());
        course.setDescription(request.description().trim());
        course.setLevel(request.level().trim());
        course.setStatus(request.status() != null ? request.status() : CourseStatus.PUBLISHED);
        course.setCreatedByEmail(createdByEmail);

        if (request.modules() != null) {
            for (CreateCourseRequest.ModuleInput modInput : request.modules()) {
                CourseModule module = new CourseModule();
                module.setTitle(modInput.title().trim());
                module.setOrderIndex(modInput.orderIndex());
                module.setSummary(modInput.summary());
                module.setVideoUrl(modInput.videoUrl());
                course.addModule(module);
            }
        }

        return toCourseResponse(courseRepository.save(course));
    }

    @Transactional
    public CourseResponse enrollStudent(Long courseId, String studentEmail, String authHeader) {
        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        String normalizedEmail = studentEmail.toLowerCase().trim();
        if (enrollmentRepository.existsByStudentEmailAndCourseId(normalizedEmail, courseId)) {
            throw new DuplicateResourceException("Student is already enrolled in this course");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setCourse(course);
        enrollment.setStudentEmail(normalizedEmail);
        enrollmentRepository.save(enrollment);

        notificationClient.sendNotification(
            authHeader,
            normalizedEmail,
            "Course Enrollment Confirmed",
            "You are enrolled in " + course.getTitle() + ". Start watching modules in Classroom Player."
        );

        return toCourseResponse(course);
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getEnrolledCourses(String studentEmail) {
        String normalizedEmail = studentEmail.toLowerCase().trim();
        return enrollmentRepository.findByStudentEmail(normalizedEmail).stream()
            .map(Enrollment::getCourse)
            .map(this::toCourseResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ModuleDoubt> getModuleDoubts(Long moduleId) {
        return doubtRepository.findByModuleIdOrderByCreatedAtDesc(moduleId);
    }

    @Transactional
    public ModuleDoubt askModuleDoubt(Long moduleId, String email, String question) {
        ModuleDoubt doubt = new ModuleDoubt();
        doubt.setModuleId(moduleId);
        doubt.setAskedByEmail(email.toLowerCase().trim());
        doubt.setQuestion(question.trim());
        return doubtRepository.save(doubt);
    }

    @Transactional
    public ModuleDoubt answerModuleDoubt(Long doubtId, String email, String answer, String authHeader) {
        ModuleDoubt doubt = doubtRepository.findById(doubtId)
            .orElseThrow(() -> new ResourceNotFoundException("Doubt not found with id: " + doubtId));
        doubt.setAnswer(answer.trim());
        doubt.setAnsweredByEmail(email.toLowerCase().trim());
        ModuleDoubt saved = doubtRepository.save(doubt);

        notificationClient.sendNotification(
            authHeader,
            saved.getAskedByEmail(),
            "Your Module Doubt Was Answered",
            email + " answered your question: \"" + saved.getQuestion() + "\""
        );
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Long> getCompletedModuleIds(String email) {
        return progressRepository.findByStudentEmail(email.toLowerCase().trim()).stream()
            .map(LessonProgress::getModuleId)
            .toList();
    }

    @Transactional
    public Map<String, Object> toggleModuleComplete(Long moduleId, String email) {
        String normalized = email.toLowerCase().trim();
        Optional<LessonProgress> existing = progressRepository.findByStudentEmailAndModuleId(normalized, moduleId);
        boolean completed;
        if (existing.isPresent()) {
            progressRepository.delete(existing.get());
            completed = false;
        } else {
            LessonProgress lp = new LessonProgress();
            lp.setStudentEmail(normalized);
            lp.setModuleId(moduleId);
            progressRepository.save(lp);
            completed = true;
        }
        return Map.of("moduleId", moduleId, "completed", completed);
    }

    @Transactional(readOnly = true)
    public Map<String, List<Map<String, Object>>> getAllQuizzesGrouped() {
        Map<String, List<Map<String, Object>>> grouped = new LinkedHashMap<>();
        for (QuizQuestion q : quizQuestionRepository.findAllByOrderByIdAsc()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", q.getId());
            item.put("q", q.getQuestion());
            item.put("options", List.of(q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD()));
            item.put("answer", q.getCorrectIndex());
            item.put("exp", q.getExplanation());
            grouped.computeIfAbsent(q.getTopic(), k -> new ArrayList<>()).add(item);
        }
        return grouped;
    }

    @Transactional
    public QuizAttempt submitQuizAttempt(String email, String topic, int score, int total) {
        QuizAttempt attempt = new QuizAttempt();
        attempt.setStudentEmail(email.toLowerCase().trim());
        attempt.setTopic(topic);
        attempt.setScore(score);
        attempt.setTotal(total);
        return quizAttemptRepository.save(attempt);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMyQuizStats(String email) {
        List<QuizAttempt> attempts = quizAttemptRepository.findByStudentEmailOrderByAttemptedAtDesc(email.toLowerCase().trim());
        if (attempts.isEmpty()) {
            return Map.of("attemptsCount", 0, "averagePct", 0);
        }
        double avg = attempts.stream()
            .filter(a -> a.getTotal() > 0)
            .mapToDouble(a -> (a.getScore() * 100.0) / a.getTotal())
            .average()
            .orElse(0.0);
        return Map.of("attemptsCount", attempts.size(), "averagePct", Math.round(avg));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> generateCertificate(Long courseId, String email) {
        String normalized = email.toLowerCase().trim();
        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        Set<Long> doneIds = new HashSet<>(getCompletedModuleIds(normalized));
        List<CourseModule> modules = course.getModules();
        boolean allDone = !modules.isEmpty() && modules.stream().allMatch(m -> doneIds.contains(m.getId()));
        if (!allDone) {
            throw new IllegalStateException("Complete all modules in this course before claiming your certificate.");
        }

        String code = "SB-" + course.getId() + "-" + Math.abs((normalized + course.getTitle()).hashCode());
        Map<String, Object> cert = new LinkedHashMap<>();
        cert.put("certificateCode", code);
        cert.put("studentEmail", normalized);
        cert.put("courseTitle", course.getTitle());
        cert.put("level", course.getLevel());
        cert.put("modulesCount", modules.size());
        cert.put("issuedAt", Instant.now());
        return cert;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAdminOverview() {
        List<Course> allCourses = courseRepository.findAll();
        long totalEnrollments = enrollmentRepository.count();
        long totalDoubts = doubtRepository.count();

        List<Map<String, Object>> courseRosters = allCourses.stream().map(c -> {
            List<Map<String, Object>> students = enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(c.getId())
                .stream()
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("enrollmentId", e.getId());
                    row.put("studentEmail", e.getStudentEmail());
                    row.put("enrolledAt", e.getEnrolledAt());
                    return row;
                })
                .toList();

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("courseId", c.getId());
            item.put("title", c.getTitle());
            item.put("level", c.getLevel());
            item.put("status", c.getStatus());
            item.put("createdByEmail", c.getCreatedByEmail());
            item.put("enrolledCount", students.size());
            item.put("students", students);
            return item;
        }).toList();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalCourses", allCourses.size());
        summary.put("totalEnrollments", totalEnrollments);
        summary.put("totalDoubts", totalDoubts);
        summary.put("courses", courseRosters);
        return summary;
    }

    @Transactional
    public void removeEnrollment(Long enrollmentId) {
        if (!enrollmentRepository.existsById(enrollmentId)) {
            throw new ResourceNotFoundException("Enrollment not found with id: " + enrollmentId);
        }
        enrollmentRepository.deleteById(enrollmentId);
    }

    @Transactional
    public void deleteCourse(Long courseId) {
        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
        enrollmentRepository.deleteAll(enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId));
        courseRepository.delete(course);
    }

    private CourseResponse toCourseResponse(Course course) {
        List<CourseResponse.ModuleItem> moduleItems = course.getModules() == null
            ? Collections.emptyList()
            : course.getModules().stream()
                .map(m -> new CourseResponse.ModuleItem(
                    m.getId(), m.getTitle(), m.getOrderIndex(), m.getSummary(), m.getVideoUrl()
                ))
                .toList();

        return new CourseResponse(
            course.getId(),
            course.getTitle(),
            course.getDescription(),
            course.getLevel(),
            course.getStatus(),
            course.getCreatedByEmail(),
            moduleItems,
            course.getCreatedAt()
        );
    }
}
