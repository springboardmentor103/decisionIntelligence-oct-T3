package com.infosys.backend;

import java.util.List;

/**
 * The current user's vote on a decision: whether they have voted and, if so,
 * which option ids they selected.
 */
public class MyVoteDTO {

    private boolean hasVoted;
    private List<Long> optionIds;

    public MyVoteDTO() {
    }

    public MyVoteDTO(boolean hasVoted, List<Long> optionIds) {
        this.hasVoted = hasVoted;
        this.optionIds = optionIds;
    }

    public boolean isHasVoted() {
        return hasVoted;
    }

    public boolean hasVoted() {
        return hasVoted;
    }

    public void setHasVoted(boolean hasVoted) {
        this.hasVoted = hasVoted;
    }

    public List<Long> getOptionIds() {
        return optionIds;
    }

    public List<Long> optionIds() {
        return optionIds;
    }

    public void setOptionIds(List<Long> optionIds) {
        this.optionIds = optionIds;
    }
}
