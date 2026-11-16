package com.infosys.backend;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
<<<<<<< HEAD
        name = "votes",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_votes_decision_user_option",
                columnNames = {"decision_id", "user_id", "option_id"}
=======
    name = "votes",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_votes_decision_user_option",
            columnNames = {"decision_id", "user_id", "option_id"}
>>>>>>> origin/develop
        )
)
public class Vote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "decision_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_votes_decision")
    )
    private Decision decision;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "option_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_votes_option")
    )
    private DecisionOption option;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "user_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_votes_user")
    )
    private User user;

    @Column(name = "voted_at", nullable = false, updatable = false)
    private LocalDateTime votedAt;

    public Vote() {
    }

    public Vote(User user, Decision decision, DecisionOption option) {
        this.user = user;
        this.decision = decision;
        this.option = option;
    }

    @PrePersist
    protected void onCreate() {
        if (votedAt == null) {
            votedAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Decision getDecision() {
        return decision;
    }

    public void setDecision(Decision decision) {
        this.decision = decision;
    }

    public DecisionOption getOption() {
        return option;
    }

    public void setOption(DecisionOption option) {
        this.option = option;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public LocalDateTime getVotedAt() {
        return votedAt;
    }

    public void setVotedAt(LocalDateTime votedAt) {
        this.votedAt = votedAt;
    }
}
