package com.skillbridge.course.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "quiz_questions")
public class QuizQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String topic;

    @Column(nullable = false, length = 600)
    private String question;

    @Column(name = "option_a", nullable = false, length = 250)
    private String optionA;

    @Column(name = "option_b", nullable = false, length = 250)
    private String optionB;

    @Column(name = "option_c", nullable = false, length = 250)
    private String optionC;

    @Column(name = "option_d", nullable = false, length = 250)
    private String optionD;

    @Column(name = "correct_index", nullable = false)
    private int correctIndex;

    @Column(length = 600)
    private String explanation;

    public Long getId() { return id; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }
    public String getOptionA() { return optionA; }
    public void setOptionA(String optionA) { this.optionA = optionA; }
    public String getOptionB() { return optionB; }
    public void setOptionB(String optionB) { this.optionB = optionB; }
    public String getOptionC() { return optionC; }
    public void setOptionC(String optionC) { this.optionC = optionC; }
    public String getOptionD() { return optionD; }
    public void setOptionD(String optionD) { this.optionD = optionD; }
    public int getCorrectIndex() { return correctIndex; }
    public void setCorrectIndex(int correctIndex) { this.correctIndex = correctIndex; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
}
