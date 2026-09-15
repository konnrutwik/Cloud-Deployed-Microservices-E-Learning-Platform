package com.elearning.course.service;

import com.elearning.course.dto.CourseRequest;
import com.elearning.course.dto.CourseResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface CourseService {
    Page<CourseResponse> getAllCourses(Pageable pageable, String search, Long categoryId);
    CourseResponse getCourseById(Long id, Long currentUserId);
    CourseResponse createCourse(CourseRequest request, Long instructorId, String authorizationHeader);
    CourseResponse updateCourse(Long id, CourseRequest request, Long instructorId, String role);
    void deleteCourse(Long id, Long instructorId, String role);
    List<CourseResponse> getCoursesByInstructor(Long instructorId);
}
