package com.skillbridge.course.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "lesson_progress",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_progress_student_module", columnNames = {"student_email", "module_id"})
    }
)
public class LessonProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_email", nullable = false, length = 150)
    private String studentEmail;

    @Column(name = "module_id", nullable = false)
    private Long moduleId;

    @Column(name = "completed_at", nullable = false)
    private Instant completedAt;

    @PrePersist
    protected void onCreate() {
        this.completedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getStudentEmail() { return studentEmail; }
    public void setStudentEmail(String studentEmail) { this.studentEmail = studentEmail; }
    public Long getModuleId() { return moduleId; }
    public void setModuleId(Long moduleId) { this.moduleId = moduleId; }
    public Instant getCompletedAt() { return completedAt; }
}
