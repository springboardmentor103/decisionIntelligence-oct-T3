package com.infosys.backend;

/**
 * One selectable option in a poll response.
 */
public record OptionResponse(
        Long id,
        String optionText,
        int voteCount
) {
}
