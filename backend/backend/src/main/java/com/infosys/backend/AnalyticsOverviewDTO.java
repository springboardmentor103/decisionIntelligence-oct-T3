package com.infosys.backend;

import java.util.List;

public class AnalyticsOverviewDTO {

    private long totalDecisions;
    private long totalVotes;
    private long totalUsers;
    private double participationRate;
    private double averageConsensusScore;
    private List<VoteVelocityDTO> voteVelocity;
    private List<CategoryEngagementDTO> categoryBreakdown;
    private List<TopDecisionDTO> topDecisions;
    private List<ConsensusDistributionDTO> consensusDistribution;

    public AnalyticsOverviewDTO() {
    }

    public AnalyticsOverviewDTO(long totalDecisions, long totalVotes, long totalUsers,
                                double participationRate, double averageConsensusScore,
                                List<VoteVelocityDTO> voteVelocity,
                                List<CategoryEngagementDTO> categoryBreakdown,
                                List<TopDecisionDTO> topDecisions) {
        this(totalDecisions, totalVotes, totalUsers, participationRate, averageConsensusScore,
                voteVelocity, categoryBreakdown, topDecisions, List.of());
    }

    public AnalyticsOverviewDTO(long totalDecisions, long totalVotes, long totalUsers,
                                double participationRate, double averageConsensusScore,
                                List<VoteVelocityDTO> voteVelocity,
                                List<CategoryEngagementDTO> categoryBreakdown,
                                List<TopDecisionDTO> topDecisions,
                                List<ConsensusDistributionDTO> consensusDistribution) {
        this.totalDecisions = totalDecisions;
        this.totalVotes = totalVotes;
        this.totalUsers = totalUsers;
        this.participationRate = participationRate;
        this.averageConsensusScore = averageConsensusScore;
        this.voteVelocity = voteVelocity;
        this.categoryBreakdown = categoryBreakdown;
        this.topDecisions = topDecisions;
        this.consensusDistribution = consensusDistribution;
    }

    public long getTotalDecisions() {
        return totalDecisions;
    }

    public void setTotalDecisions(long totalDecisions) {
        this.totalDecisions = totalDecisions;
    }

    public long getTotalVotes() {
        return totalVotes;
    }

    public void setTotalVotes(long totalVotes) {
        this.totalVotes = totalVotes;
    }

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public double getParticipationRate() {
        return participationRate;
    }

    public void setParticipationRate(double participationRate) {
        this.participationRate = participationRate;
    }

    public double getAverageConsensusScore() {
        return averageConsensusScore;
    }

    public void setAverageConsensusScore(double averageConsensusScore) {
        this.averageConsensusScore = averageConsensusScore;
    }

    public List<VoteVelocityDTO> getVoteVelocity() {
        return voteVelocity;
    }

    public void setVoteVelocity(List<VoteVelocityDTO> voteVelocity) {
        this.voteVelocity = voteVelocity;
    }

    public List<CategoryEngagementDTO> getCategoryBreakdown() {
        return categoryBreakdown;
    }

    public void setCategoryBreakdown(List<CategoryEngagementDTO> categoryBreakdown) {
        this.categoryBreakdown = categoryBreakdown;
    }

    public List<TopDecisionDTO> getTopDecisions() {
        return topDecisions;
    }

    public void setTopDecisions(List<TopDecisionDTO> topDecisions) {
        this.topDecisions = topDecisions;
    }

    public List<ConsensusDistributionDTO> getConsensusDistribution() {
        return consensusDistribution;
    }

    public void setConsensusDistribution(List<ConsensusDistributionDTO> consensusDistribution) {
        this.consensusDistribution = consensusDistribution;
    }
}
