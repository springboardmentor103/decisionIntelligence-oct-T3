package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Poll details returned by GET /api/polls/{pollId}.
 */
public record PollResponse(
        Long id,
        String title,
        String description,
        LocalDateTime deadline,
        String status,
        String choiceType,
        String creatorName,
        List<OptionResponse> options,
        boolean hasVoted
) {
}
