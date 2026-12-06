
package com.infosys.backend;

public class OptionResultDTO {

    private Long optionId;
    private String optionName;
    private long voteCount;
    private double percentage;

    public OptionResultDTO() {
    }

    public OptionResultDTO(
            Long optionId,
            String optionName,
            long voteCount,
            double percentage) {

        this.optionId = optionId;
        this.optionName = optionName;
        this.voteCount = voteCount;
        this.percentage = percentage;
    }

    public Long getOptionId() {
        return optionId;
    }

    public void setOptionId(Long optionId) {
        this.optionId = optionId;
    }

    public String getOptionName() {
        return optionName;
    }

    public void setOptionName(String optionName) {
        this.optionName = optionName;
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
