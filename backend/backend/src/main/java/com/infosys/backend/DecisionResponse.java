package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.List;

public record DecisionResponse(
        Long id,
        String title,
        String description,
        Long creatorId,
        String creatorName,
        Long communityId,
        String communityName,
        String category,
        String visibility,
        String choiceType,
        LocalDateTime deadline,
        String status,
        boolean flagged,
        LocalDateTime createdAt,
        List<OptionResponse> options) {

    public static DecisionResponse from(Decision decision, List<DecisionOption> options) {
        return new DecisionResponse(
                decision.getId(),
                decision.getTitle(),
                decision.getDescription(),
                decision.getCreator().getId(),
                decision.getCreator().getName(),
                decision.getCommunityId(),
                decision.getCommunity() == null ? null : decision.getCommunity().getName(),
                decision.getCategory() == null ? null : decision.getCategory().getName(),
                decision.getVisibility(),
                decision.getChoiceType() == null ? ChoiceType.SINGLE.name() : decision.getChoiceType().name(),
                decision.getDeadline(),
                decision.getStatus().name(),
                decision.isFlagged(),
                decision.getCreatedAt(),
                options.stream()
                        .map(option -> new OptionResponse(
                                option.getId(),
                                option.getOptionText(),
                                option.getVoteCount()))
                        .toList()
        );
    }

    public record OptionResponse(Long id, String optionText, Integer voteCount) {
    }
}
