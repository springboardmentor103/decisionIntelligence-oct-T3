package com.infosys.backend;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * A poll. Called "decision" throughout the domain and schema.
 */
@Entity
@Table(name = "decisions")
public class Decision {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String description;

    private LocalDateTime deadline;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DecisionStatus status = DecisionStatus.ACTIVE;

    /**
     * SINGLE = exactly one option may be selected, MULTIPLE = one or more.
     * Not part of the original schema, added for the voting module.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "choice_type", nullable = false, length = 20)
    private ChoiceType choiceType = ChoiceType.SINGLE;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Decision() {
    }

    public Decision(String title, String description, LocalDateTime deadline,
                    ChoiceType choiceType, User creator) {
        this.title = title;
        this.description = description;
        this.deadline = deadline;
        this.choiceType = choiceType;
        this.creator = creator;
        this.status = DecisionStatus.ACTIVE;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getDeadline() { return deadline; }
    public void setDeadline(LocalDateTime deadline) { this.deadline = deadline; }
    public DecisionStatus getStatus() { return status; }
    public void setStatus(DecisionStatus status) { this.status = status; }
    public ChoiceType getChoiceType() { return choiceType; }
    public void setChoiceType(ChoiceType choiceType) { this.choiceType = choiceType; }
    public User getCreator() { return creator; }
    public void setCreator(User creator) { this.creator = creator; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
