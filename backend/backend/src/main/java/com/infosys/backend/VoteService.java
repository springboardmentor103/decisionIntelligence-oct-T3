package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.LinkedHashSet;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class VoteService {

    private final DecisionRepository decisionRepository;
    private final OptionRepository optionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;

    public VoteService(
            DecisionRepository decisionRepository,
            OptionRepository optionRepository,
            VoteRepository voteRepository,
            UserRepository userRepository) {

        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
    }

    /**
     * Casts one voting submission. The decision row is locked first so the
     * "already voted" check and the inserts cannot interleave with another
     * submission from the same user.
     */
    @Transactional
    public void castVote(Long userId, Long decisionId, List<Long> optionIds) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Authenticated user not found"));

        // Lock the decision row before any validation or writes.
        Decision decision = decisionRepository.findByIdForUpdate(decisionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Decision not found"));

        if (decision.getStatus() == null
                || !decision.getStatus().equalsIgnoreCase("ACTIVE")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Voting is closed for this decision");
        }

        if (decision.getDeadline() != null
                && LocalDateTime.now().isAfter(decision.getDeadline())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Voting deadline has passed");
        }

        if (optionIds == null || optionIds.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "optionIds must not be empty");
        }
        if (optionIds.stream().anyMatch(Objects::isNull)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "optionIds must not contain null values");
        }
        Set<Long> unique = new LinkedHashSet<>(optionIds);
        if (unique.size() != optionIds.size()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "optionIds must not contain duplicates");
        }

        List<Option> options = optionRepository.findByDecisionId(decisionId);
        Map<Long, Option> optionsById = options.stream()
                .collect(Collectors.toMap(Option::getId, option -> option));

        for (Long optionId : unique) {
            if (!optionsById.containsKey(optionId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Option " + optionId + " does not belong to this decision");
            }
        }

        String choiceType = decision.getChoiceType() == null
                ? "SINGLE"
                : decision.getChoiceType();
        if (!"SINGLE".equalsIgnoreCase(choiceType)
                && !"MULTIPLE".equalsIgnoreCase(choiceType)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid choice type");
        }
        if ("SINGLE".equalsIgnoreCase(choiceType) && unique.size() > 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Single-choice decisions accept exactly one option");
        }

        boolean alreadyVoted = voteRepository.existsByDecision_IdAndUser_Id(
                decisionId, user.getId());
        if (alreadyVoted) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You have already voted on this decision");
        }

        for (Long optionId : unique) {
            Option option = optionsById.get(optionId);
            voteRepository.save(new Vote(decision, option, user));
            option.incrementVoteCount();
            optionRepository.save(option);
        }
    }

    @Transactional(readOnly = true)
    public MyVoteDTO getMyVote(Long userId, Long decisionId) {

        userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Authenticated user not found"));

        decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Decision not found"));

        List<Vote> votes = voteRepository.findByDecision_IdAndUser_Id(decisionId, userId);
        List<Long> optionIds = votes.stream()
                .map(vote -> vote.getOption().getId())
                .collect(Collectors.toList());

        return new MyVoteDTO(!optionIds.isEmpty(), optionIds);
    }
}
