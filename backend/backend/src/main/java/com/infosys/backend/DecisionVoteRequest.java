package com.infosys.backend;

import java.util.List;

public record DecisionVoteRequest(Long optionId, List<Long> optionIds) {
}
