package com.infosys.backend;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * One row per option selected by a user. For a multiple-choice poll a single
 * submission therefore creates several rows.
 *
 * The unique constraint is the database backstop for "one submission per user
 * per poll"; the service layer enforces the same rule transactionally.
 */
@Entity
@Table(
        name = "votes",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_votes_decision_user_option",
                columnNames = {"decision_id", "user_id", "option_id"}
        )
)
public class Vote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "decision_id", nullable = false)
    private Decision decision;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "option_id", nullable = false)
    private DecisionOption option;

    @Column(name = "voted_at", nullable = false)
    private LocalDateTime votedAt = LocalDateTime.now();

    public Vote() {
    }

    public Vote(User user, Decision decision, DecisionOption option) {
        this.user = user;
        this.decision = decision;
        this.option = option;
        this.votedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Decision getDecision() { return decision; }
    public void setDecision(Decision decision) { this.decision = decision; }
    public DecisionOption getOption() { return option; }
    public void setOption(DecisionOption option) { this.option = option; }
    public LocalDateTime getVotedAt() { return votedAt; }
    public void setVotedAt(LocalDateTime votedAt) { this.votedAt = votedAt; }
}
