package com.infosys.backend;

/**
 * Vote counts for a single option.
 */
public record OptionResult(
        Long optionId,
        String optionText,
        long voteCount,
        double percentage
) {
}
