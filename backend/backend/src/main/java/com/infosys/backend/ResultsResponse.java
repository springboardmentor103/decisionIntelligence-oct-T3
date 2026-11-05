package com.infosys.backend;

import java.util.List;

/**
 * Results returned by GET /api/polls/{pollId}/results.
 */
public record ResultsResponse(
        Long pollId,
        String title,
        long totalVotes,
        List<OptionResult> options
) {
}
