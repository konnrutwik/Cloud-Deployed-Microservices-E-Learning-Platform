package com.skillbridge.course.service;

import com.skillbridge.course.dto.CourseResponse;
import com.skillbridge.course.dto.CreateCourseRequest;
import com.skillbridge.course.entity.*;
import com.skillbridge.course.exception.DuplicateResourceException;
import com.skillbridge.course.exception.ResourceNotFoundException;
import com.skillbridge.course.repository.CourseRepository;
import com.skillbridge.course.repository.EnrollmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public CourseService(CourseRepository courseRepository, EnrollmentRepository enrollmentRepository) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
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
                course.addModule(module);
            }
        }

        return toCourseResponse(courseRepository.save(course));
    }

    @Transactional
    public CourseResponse enrollStudent(Long courseId, String studentEmail) {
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

    private CourseResponse toCourseResponse(Course course) {
        List<CourseResponse.ModuleItem> moduleItems = course.getModules() == null
            ? Collections.emptyList()
            : course.getModules().stream()
                .map(m -> new CourseResponse.ModuleItem(m.getId(), m.getTitle(), m.getOrderIndex(), m.getSummary()))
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
