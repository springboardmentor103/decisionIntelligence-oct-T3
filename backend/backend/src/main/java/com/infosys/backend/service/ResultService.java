package com.infosys.backend.service;

import com.infosys.backend.dto.DecisionResultDTO;
import com.infosys.backend.dto.OptionResultDTO;
import com.infosys.backend.entity.Decision;
import com.infosys.backend.entity.Option;
import com.infosys.backend.exception.ResourceNotFoundException;
import com.infosys.backend.repository.DecisionRepository;
import com.infosys.backend.repository.OptionRepository;
import com.infosys.backend.repository.VoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class ResultService {

    private final DecisionRepository decisionRepository;
    private final OptionRepository optionRepository;
    private final VoteRepository voteRepository;

    public ResultService(DecisionRepository decisionRepository, OptionRepository optionRepository, VoteRepository voteRepository) {
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
    }

    /**
     * Calculates the voting results for a decision including total votes, option vote counts,
     * and percentage distributions. Safely handles zero-vote and empty-option scenarios.
     */
    @Transactional(readOnly = true)
    public DecisionResultDTO getDecisionResults(Long decisionId) {
        if (decisionId == null) {
            throw new IllegalArgumentException("Decision ID cannot be null");
        }

        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResourceNotFoundException("Decision with ID " + decisionId + " not found"));

        List<Option> options = optionRepository.findByDecisionIdOrderByIdAsc(decisionId);

        // Calculate individual option vote counts
        // Supports both individual Vote entity records and Bhanu's Option.voteCount tally
        List<OptionResultDTO> optionResults = new ArrayList<>();
        long calculatedTotalVotes = 0;

        for (Option option : options) {
            long individualVoteRecords = voteRepository.countVotesForOption(decisionId, option.getId());
            // If individual Vote records exist, use that count; otherwise use option.getVoteCount()
            long effectiveVoteCount = individualVoteRecords > 0 ? individualVoteRecords : (option.getVoteCount() != null ? option.getVoteCount() : 0);
            calculatedTotalVotes += effectiveVoteCount;

            optionResults.add(new OptionResultDTO(
                    option.getId(),
                    option.getOptionText(),
                    effectiveVoteCount,
                    0.0 // percentage will be computed below once total is known
            ));
        }

        // Compute percentage for each option
        for (OptionResultDTO opt : optionResults) {
            double percentage = calculatePercentage(opt.getVoteCount(), calculatedTotalVotes);
            opt.setPercentage(percentage);
        }

        String communityName = decision.getCommunity() != null ? decision.getCommunity().getName() : "General";
        String category = decision.getCommunity() != null ? decision.getCommunity().getCategory() : "General";

        return new DecisionResultDTO(
                decision.getId(),
                decision.getTitle(),
                decision.getDescription(),
                decision.getStatus(),
                communityName,
                category,
                calculatedTotalVotes,
                optionResults
        );
    }

    /**
     * Percentage formula: (Option Vote Count / Total Vote Count) * 100
     * Rounded to 1 decimal place. Never divides by zero.
     */
    public double calculatePercentage(long optionVotes, long totalVotes) {
        if (totalVotes <= 0 || optionVotes <= 0) {
            return 0.0;
        }
        double percentage = ((double) optionVotes / (double) totalVotes) * 100.0;
        return Math.round(percentage * 10.0) / 10.0;
    }
}
