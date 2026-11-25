package com.infosys.backend;

import java.util.List;

public class DecisionAnalyticsDTO {

    private Long decisionId;
    private String title;
    private String description;
    private String category;
    private String communityName;
    private String status;
    private String choiceType;
    private String createdAt;
    private String deadline;
    private long totalVotes;
    private long uniqueVoters;
    private double consensusScore;
    private String consensusRating;
    private List<OptionAnalyticsDTO> optionsBreakdown;
    private List<VoteVelocityDTO> dailyTrends;

    public DecisionAnalyticsDTO() {
    }

    public DecisionAnalyticsDTO(Long decisionId, String title, String description,
                                String category, String communityName, String status,
                                String choiceType, String createdAt, String deadline,
                                long totalVotes, long uniqueVoters, double consensusScore,
                                String consensusRating, List<OptionAnalyticsDTO> optionsBreakdown,
                                List<VoteVelocityDTO> dailyTrends) {
        this.decisionId = decisionId;
        this.title = title;
        this.description = description;
        this.category = category;
        this.communityName = communityName;
        this.status = status;
        this.choiceType = choiceType;
        this.createdAt = createdAt;
        this.deadline = deadline;
        this.totalVotes = totalVotes;
        this.uniqueVoters = uniqueVoters;
        this.consensusScore = consensusScore;
        this.consensusRating = consensusRating;
        this.optionsBreakdown = optionsBreakdown;
        this.dailyTrends = dailyTrends;
    }

    public Long getDecisionId() {
        return decisionId;
    }

    public void setDecisionId(Long decisionId) {
        this.decisionId = decisionId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getCommunityName() {
        return communityName;
    }

    public void setCommunityName(String communityName) {
        this.communityName = communityName;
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

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public String getDeadline() {
        return deadline;
    }

    public void setDeadline(String deadline) {
        this.deadline = deadline;
    }

    public long getTotalVotes() {
        return totalVotes;
    }

    public void setTotalVotes(long totalVotes) {
        this.totalVotes = totalVotes;
    }

    public long getUniqueVoters() {
        return uniqueVoters;
    }

    public void setUniqueVoters(long uniqueVoters) {
        this.uniqueVoters = uniqueVoters;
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

    public List<OptionAnalyticsDTO> getOptionsBreakdown() {
        return optionsBreakdown;
    }

    public void setOptionsBreakdown(List<OptionAnalyticsDTO> optionsBreakdown) {
        this.optionsBreakdown = optionsBreakdown;
    }

    public List<VoteVelocityDTO> getDailyTrends() {
        return dailyTrends;
    }

    public void setDailyTrends(List<VoteVelocityDTO> dailyTrends) {
        this.dailyTrends = dailyTrends;
    }
}
