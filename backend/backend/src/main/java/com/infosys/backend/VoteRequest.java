package com.infosys.backend;

import java.util.List;

/**
 * Voting request. Accepts either {@code optionIds} (one or more options) or the
 * legacy single {@code optionId}. Providing both is rejected with 400.
 */
public class VoteRequest {

    private List<Long> optionIds;
    private Long optionId;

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
}
