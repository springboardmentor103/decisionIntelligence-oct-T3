package com.infosys.backend;

import java.util.List;

/**
 * Request body for POST /api/polls/{pollId}/votes. The voter is always taken
 * from the JWT, never from this payload.
 */
public record VoteRequest(List<Long> optionIds) {
}
