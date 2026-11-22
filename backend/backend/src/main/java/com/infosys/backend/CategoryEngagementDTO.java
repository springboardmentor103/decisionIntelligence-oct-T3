package com.infosys.backend;

public class CategoryEngagementDTO {

    private String category;
    private long decisionCount;
    private long voteCount;
    private double percentage;

    public CategoryEngagementDTO() {
    }

    public CategoryEngagementDTO(String category, long decisionCount, long voteCount, double percentage) {
        this.category = category;
        this.decisionCount = decisionCount;
        this.voteCount = voteCount;
        this.percentage = percentage;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public long getDecisionCount() {
        return decisionCount;
    }

    public void setDecisionCount(long decisionCount) {
        this.decisionCount = decisionCount;
    }

    public long getVoteCount() {
        return voteCount;
    }

    public void setVoteCount(long voteCount) {
        this.voteCount = voteCount;
    }

    public double getPercentage() {
        return percentage;
    }

    public void setPercentage(double percentage) {
        this.percentage = percentage;
    }
}
