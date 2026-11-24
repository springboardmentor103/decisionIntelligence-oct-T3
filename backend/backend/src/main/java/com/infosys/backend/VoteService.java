package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class VoteService {

    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository optionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;

    public VoteService(
            DecisionRepository decisionRepository,
            DecisionOptionRepository optionRepository,
            VoteRepository voteRepository,
            UserRepository userRepository) {

        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<PollResponse> listPolls(Long userId) {
        return decisionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(decision -> toPollResponse(decision, userId))
                .toList();
    }

    @Transactional(readOnly = true)
    public PollResponse getPoll(Long pollId, Long userId) {
        Decision decision = findDecision(pollId);
        return toPollResponse(decision, userId);
    }

    @Transactional(readOnly = true)
    public ResultsResponse getResults(Long pollId) {
        Decision decision = findDecision(pollId);
        List<DecisionOption> options = optionRepository.findByDecisionIdOrderByIdAsc(pollId);

        Map<Long, Long> counts = voteRepository.findByDecision_Id(pollId).stream()
                .collect(Collectors.groupingBy(v -> v.getOption().getId(), Collectors.counting()));
        long totalVotes = counts.values().stream().mapToLong(Long::longValue).sum();

        List<OptionResult> results = options.stream()
                .map(option -> {
                    long count = counts.getOrDefault(option.getId(), 0L);
                    double percentage = totalVotes == 0
                            ? 0.0
                            : Math.round((count * 10000.0) / totalVotes) / 100.0;
                    return new OptionResult(option.getId(), option.getOptionText(), count, percentage);
                })
                .toList();

        return new ResultsResponse(decision.getId(), decision.getTitle(), totalVotes, results);
    }

    @Transactional
    public VoteResponse castVote(Long decisionId, Long userId, List<Long> optionIds) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Authenticated user not found"));

        Decision decision = decisionRepository.findByIdForUpdate(decisionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Decision not found"));

        if (decision.getStatus() != null && decision.getStatus() != DecisionStatus.ACTIVE) {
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

        List<DecisionOption> options = optionRepository.findByDecisionIdOrderByIdAsc(decisionId);
        Map<Long, DecisionOption> optionsById = options.stream()
                .collect(Collectors.toMap(DecisionOption::getId, option -> option));

        for (Long optionId : unique) {
            if (!optionsById.containsKey(optionId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Option " + optionId + " does not belong to this decision");
            }
        }

        ChoiceType choiceType = decision.getChoiceType() == null
                ? ChoiceType.SINGLE
                : decision.getChoiceType();

        if (choiceType == ChoiceType.SINGLE && unique.size() > 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Single-choice decisions accept exactly one option");
        }

        boolean alreadyVoted = voteRepository.existsByDecision_IdAndUser_Id(decisionId, user.getId());
        if (alreadyVoted) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You have already voted on this decision");
        }

        for (Long optionId : unique) {
            DecisionOption option = optionsById.get(optionId);
            voteRepository.save(new Vote(user, decision, option));
            option.incrementVoteCount();
            optionRepository.save(option);
        }

        return new VoteResponse("Vote submitted successfully", decisionId, true);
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

    private Decision findDecision(Long pollId) {
        return decisionRepository.findById(pollId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Poll not found"));
    }

    private PollResponse toPollResponse(Decision decision, Long userId) {
        List<OptionResponse> options = optionRepository.findByDecisionIdOrderByIdAsc(decision.getId()).stream()
                .map(option -> new OptionResponse(option.getId(), option.getOptionText(), option.getVoteCount()))
                .toList();

        boolean hasVoted = userId != null
                && voteRepository.existsByDecision_IdAndUser_Id(decision.getId(), userId);

        return new PollResponse(
                decision.getId(),
                decision.getTitle(),
                decision.getDescription(),
                decision.getDeadline(),
                decision.getStatus().name(),
                decision.getChoiceType().name(),
                decision.getCreator() != null ? decision.getCreator().getName() : null,
                options,
                hasVoted
        );
    }
}
