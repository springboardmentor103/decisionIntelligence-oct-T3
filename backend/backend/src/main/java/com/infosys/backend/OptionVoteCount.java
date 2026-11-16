package com.infosys.backend;

/**
 * Projection for the "votes per option" aggregate query.
 */
public interface OptionVoteCount {
    Long getOptionId();

    Long getVoteCount();
}
