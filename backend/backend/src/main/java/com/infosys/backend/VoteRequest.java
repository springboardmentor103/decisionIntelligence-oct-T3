
package com.infosys.backend;

import java.util.List;

/**
 * Voting request.
 * Accepts either optionIds or the legacy single optionId.
 */
public class VoteRequest {

    private List<Long> optionIds;
    private Long optionId;

    public VoteRequest() {
    }

    public List<Long> getOptionIds() {
        return optionIds;
    }

    public void setOptionIds(List<Long> optionIds) {
        this.optionIds = optionIds;
    }

    public Long getOptionId() {
        return optionId;
    }

    public void setOptionId(Long optionId) {
        this.optionId = optionId;
    }

    // Compatibility with code that previously used a Java record.
    public List<Long> optionIds() {
        return optionIds;
    }
}
