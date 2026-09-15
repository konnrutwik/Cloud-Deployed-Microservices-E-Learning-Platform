package com.elearning.course;

import com.elearning.course.client.AuthServiceClient;
import com.elearning.course.dto.CourseRequest;
import com.elearning.course.dto.CourseResponse;
import com.elearning.course.dto.UserSummary;
import com.elearning.course.entity.Course;
import com.elearning.course.exception.ResourceNotFoundException;
import com.elearning.course.exception.UnauthorizedActionException;
import com.elearning.course.repository.CategoryRepository;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.EnrollmentRepository;
import com.elearning.course.service.impl.CourseServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CourseServiceImplTest {

    @Mock
    private CourseRepository courseRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private AuthServiceClient authServiceClient;

    private CourseServiceImpl courseService;

    @BeforeEach
    void setUp() {
        courseService = new CourseServiceImpl(courseRepository, categoryRepository, enrollmentRepository, authServiceClient);
    }

    @Test
    void createCourse_shouldPersistAndResolveInstructorName() {
        CourseRequest request = new CourseRequest("Spring Boot 101", "Learn Spring Boot", null, BigDecimal.TEN, null, true);
        when(authServiceClient.getUserById(eq(1L), any())).thenReturn(new UserSummary(1L, "Ian", "Instructor", "ian@test.com", "INSTRUCTOR"));
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> {
            Course c = inv.getArgument(0);
            c.setId(10L);
            return c;
        });
        when(enrollmentRepository.countByCourseId(10L)).thenReturn(0L);

        CourseResponse response = courseService.createCourse(request, 1L, "Bearer token");

        assertEquals("Spring Boot 101", response.getTitle());
        assertEquals("Ian Instructor", response.getInstructorName());
        verify(courseRepository, times(1)).save(any(Course.class));
    }

    @Test
    void getCourseById_shouldThrow_whenCourseDoesNotExist() {
        when(courseRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> courseService.getCourseById(99L, null));
    }

    @Test
    void updateCourse_shouldThrow_whenNotOwnerOrAdmin() {
        Course course = Course.builder().id(5L).instructorId(1L).title("X").description("Y").build();
        when(courseRepository.findById(5L)).thenReturn(Optional.of(course));

        CourseRequest request = new CourseRequest("New title", "New desc", null, BigDecimal.ONE, null, true);

        assertThrows(UnauthorizedActionException.class,
                () -> courseService.updateCourse(5L, request, 2L, "INSTRUCTOR"));
    }

    @Test
    void updateCourse_shouldSucceed_whenAdmin() {
        Course course = Course.builder().id(5L).instructorId(1L).title("X").description("Y")
                .price(BigDecimal.ONE).published(true).build();
        when(courseRepository.findById(5L)).thenReturn(Optional.of(course));
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));
        when(enrollmentRepository.countByCourseId(5L)).thenReturn(0L);

        CourseRequest request = new CourseRequest("New title", "New desc", null, BigDecimal.TEN, null, true);

        CourseResponse response = courseService.updateCourse(5L, request, 999L, "ADMIN");

        assertEquals("New title", response.getTitle());
    }
}
