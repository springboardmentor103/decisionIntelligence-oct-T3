
package com.infosys.backend;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResultService {

    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository optionRepository;
    private final VoteRepository voteRepository;

    public ResultService(
            DecisionRepository decisionRepository,
            DecisionOptionRepository optionRepository,
            VoteRepository voteRepository) {

        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
    }

    @Transactional(readOnly = true)
    public DecisionResultDTO getDecisionResults(Long decisionId) {

        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Decision not found"
                ));

        List<DecisionOption> decisionOptions =
                optionRepository.findByDecisionIdOrderByIdAsc(decisionId);

        long totalVotes = voteRepository.countDistinctVotersByDecision_Id(decisionId);

        List<OptionResultDTO> optionResults = decisionOptions.stream()
                .map(option -> {

                    long optionVotes =
                            voteRepository.countByOption_Id(option.getId());

                    double percentage = totalVotes == 0
                            ? 0.0
                            : Math.round((optionVotes * 10000.0) / totalVotes) / 100.0;

                    return new OptionResultDTO(
                            option.getId(),
                            option.getOptionText(),
                            optionVotes,
                            percentage
                    );
                })
                .toList();

        String communityName = decision.getCommunity() == null
                ? null
                : decision.getCommunity().getName();

        String categoryName = decision.getCategory() == null
                ? null
                : decision.getCategory().getName();

        return new DecisionResultDTO(
                decision.getId(),
                decision.getTitle(),
                decision.getDescription(),
                decision.getStatus().name(),
                communityName,
                categoryName,
                totalVotes,
                optionResults
        );
    }
}
