package com.infosys.backend;

public class ConsensusDistributionDTO {

    private String rating;
    private long count;
    private double percentage;

    public ConsensusDistributionDTO() {
    }

    public ConsensusDistributionDTO(String rating, long count, double percentage) {
        this.rating = rating;
        this.count = count;
        this.percentage = percentage;
    }

    public String getRating() {
        return rating;
    }

    public void setRating(String rating) {
        this.rating = rating;
    }

    public long getCount() {
        return count;
    }

    public void setCount(long count) {
        this.count = count;
    }

    public double getPercentage() {
        return percentage;
    }

    public void setPercentage(double percentage) {
        this.percentage = percentage;
    }
}
