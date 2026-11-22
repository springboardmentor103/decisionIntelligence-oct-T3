package com.infosys.backend;

public class TopDecisionDTO {

    private Long id;
    private String title;
    private String category;
    private String status;
    private String choiceType;
    private long totalVotes;
    private double consensusScore;
    private String consensusRating;
    private String createdAt;

    public TopDecisionDTO() {
    }

    public TopDecisionDTO(Long id, String title, String category, String status,
                          String choiceType, long totalVotes, double consensusScore,
                          String consensusRating, String createdAt) {
        this.id = id;
        this.title = title;
        this.category = category;
        this.status = status;
        this.choiceType = choiceType;
        this.totalVotes = totalVotes;
        this.consensusScore = consensusScore;
        this.consensusRating = consensusRating;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getChoiceType() {
        return choiceType;
    }

    public void setChoiceType(String choiceType) {
        this.choiceType = choiceType;
    }

    public long getTotalVotes() {
        return totalVotes;
    }

    public void setTotalVotes(long totalVotes) {
        this.totalVotes = totalVotes;
    }

    public double getConsensusScore() {
        return consensusScore;
    }

    public void setConsensusScore(double consensusScore) {
        this.consensusScore = consensusScore;
    }

    public String getConsensusRating() {
        return consensusRating;
    }

    public void setConsensusRating(String consensusRating) {
        this.consensusRating = consensusRating;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }
}
