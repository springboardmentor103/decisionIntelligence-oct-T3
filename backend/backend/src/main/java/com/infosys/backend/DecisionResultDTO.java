
package com.infosys.backend;

import java.util.List;

public class DecisionResultDTO {

    private Long decisionId;
    private String decisionTitle;
    private String description;
    private String status;
    private String communityName;
    private String category;
    private long totalVotes;
    private List<OptionResultDTO> options;

    public DecisionResultDTO() {
    }

    public DecisionResultDTO(
            Long decisionId,
            String decisionTitle,
            String description,
            String status,
            String communityName,
            String category,
            long totalVotes,
            List<OptionResultDTO> options) {

        this.decisionId = decisionId;
        this.decisionTitle = decisionTitle;
        this.description = description;
        this.status = status;
        this.communityName = communityName;
        this.category = category;
        this.totalVotes = totalVotes;
        this.options = options;
    }

    public Long getDecisionId() {
        return decisionId;
    }

    public void setDecisionId(Long decisionId) {
        this.decisionId = decisionId;
    }

    public String getDecisionTitle() {
        return decisionTitle;
    }

    public void setDecisionTitle(String decisionTitle) {
        this.decisionTitle = decisionTitle;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCommunityName() {
        return communityName;
    }

    public void setCommunityName(String communityName) {
        this.communityName = communityName;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public long getTotalVotes() {
        return totalVotes;
    }

    public void setTotalVotes(long totalVotes) {
        this.totalVotes = totalVotes;
    }

    public List<OptionResultDTO> getOptions() {
        return options;
    }

    public void setOptions(List<OptionResultDTO> options) {
        this.options = options;
    }
}
