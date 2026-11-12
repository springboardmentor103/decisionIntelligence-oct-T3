package com.infosys.backend;

/**
 * Response for a successful vote submission.
 */
public record VoteResponse(
        String message,
        Long pollId,
        boolean hasVoted
) {
}
