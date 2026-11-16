package com.infosys.backend;

import jakarta.persistence.*;

/**
 * A selectable answer belonging to a decision.
 */
@Entity
@Table(name = "options")
public class DecisionOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "decision_id", nullable = false)
    private Decision decision;

    @Column(name = "option_text", nullable = false)
    private String optionText;

    @Column(name = "vote_count", nullable = false)
    private int voteCount = 0;

    public DecisionOption() {
    }

    public DecisionOption(Decision decision, String optionText) {
        this.decision = decision;
        this.optionText = optionText;
        this.voteCount = 0;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Decision getDecision() { return decision; }
    public void setDecision(Decision decision) { this.decision = decision; }
    public String getOptionText() { return optionText; }
    public void setOptionText(String optionText) { this.optionText = optionText; }
    public int getVoteCount() { return voteCount; }
    public void setVoteCount(int voteCount) { this.voteCount = voteCount; }

    public void incrementVoteCount() {
        this.voteCount++;
    }
}
