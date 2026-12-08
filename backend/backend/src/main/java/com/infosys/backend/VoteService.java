package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VoteService {

    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository optionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public VoteService(DecisionRepository decisionRepository,
                       DecisionOptionRepository optionRepository,
                       VoteRepository voteRepository,
                       UserRepository userRepository,
                       NotificationService notificationService) {
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<PollResponse> listPolls(Long userId) {
        return decisionRepository.findAllByOrderByCreatedAtDesc()
                .stream()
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

        List<DecisionOption> options =
                optionRepository.findByDecisionIdOrderByIdAsc(pollId);

        Map<Long, Long> counts = voteRepository.countVotesByOption(pollId)
                .stream()
                .collect(Collectors.toMap(
                        OptionVoteCount::getOptionId,
                        OptionVoteCount::getVoteCount));

        long totalVotes = counts.values()
                .stream()
                .mapToLong(Long::longValue)
                .sum();

        List<OptionResult> results = options.stream()
                .map(option -> {
                    long count = counts.getOrDefault(option.getId(), 0L);
                    double percentage = totalVotes == 0
                            ? 0.0
                            : Math.round((count * 10000.0) / totalVotes) / 100.0;
                    return new OptionResult(
                            option.getId(), option.getOptionText(), count, percentage);
                })
                .toList();

        return new ResultsResponse(
                decision.getId(), decision.getTitle(), totalVotes, results);
    }

    /**
     * Casts one submission for the poll. The decision row is locked so the
     * "already voted" check and the inserts cannot interleave with another
     * submission from the same user.
     */
    @Transactional
    public VoteResponse castVote(
            Long pollId, Long userId, List<Long> optionIds) {

        Decision decision = decisionRepository.findByIdForUpdate(pollId)
                .orElseThrow(() -> ApiException.notFound("Poll not found"));

        ensureVotingOpen(decision);
        List<Long> selectedOptionIds = normalizeOptionIds(optionIds);

        List<DecisionOption> options =
                optionRepository.findByDecisionIdOrderByIdAsc(pollId);
        Map<Long, DecisionOption> optionsById = options.stream()
                .collect(Collectors.toMap(
                        DecisionOption::getId, option -> option));

        for (Long optionId : selectedOptionIds) {
            if (!optionsById.containsKey(optionId)) {
                throw ApiException.badRequest(
                        "Option " + optionId + " does not belong to this poll");
            }
        }

        ChoiceType choiceType = decision.getChoiceType() == null
                ? ChoiceType.SINGLE
                : decision.getChoiceType();
        if (choiceType == ChoiceType.SINGLE && selectedOptionIds.size() != 1) {
            throw ApiException.badRequest(
                    "Single-choice polls accept exactly one option");
        }

        if (voteRepository.existsByDecision_IdAndUser_Id(pollId, userId)) {
            throw ApiException.conflict("You have already voted on this poll");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Unauthorized"));

        for (Long optionId : selectedOptionIds) {
            DecisionOption option = optionsById.get(optionId);
            voteRepository.save(new Vote(user, decision, option));
            option.incrementVoteCount();
            optionRepository.save(option);
        }

        notificationService.notifyVoteMilestone(
                decision, voteRepository.countDistinctVotersByDecision_Id(pollId));

        return new VoteResponse(
                "Vote submitted successfully", pollId, true);
    }

    @Transactional(readOnly = true)
    public MyVoteDTO getMyVote(Long userId, Long decisionId) {
        userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Unauthorized"));

        findDecision(decisionId);

        List<Vote> votes =
                voteRepository.findByDecision_IdAndUser_Id(decisionId, userId);
        List<Long> optionIds = votes.stream()
                .map(vote -> vote.getOption().getId())
                .toList();

        return new MyVoteDTO(!optionIds.isEmpty(), optionIds);
    }

    private Decision findDecision(Long pollId) {
        return decisionRepository.findById(pollId)
                .orElseThrow(() -> ApiException.notFound("Poll not found"));
    }

    private void ensureVotingOpen(Decision decision) {
        if (decision.getStatus() != DecisionStatus.ACTIVE) {
            throw ApiException.conflict(
                    "This poll is closed and no longer accepting votes");
        }

        if (decision.getDeadline() != null
                && !decision.getDeadline().isAfter(LocalDateTime.now())) {
            throw ApiException.conflict(
                    "The voting deadline for this poll has passed");
        }
    }

    private List<Long> normalizeOptionIds(List<Long> optionIds) {
        if (optionIds == null || optionIds.isEmpty()) {
            throw ApiException.badRequest("optionIds must not be empty");
        }

        if (optionIds.stream().anyMatch(Objects::isNull)) {
            throw ApiException.badRequest(
                    "optionIds must not contain null values");
        }

        Set<Long> unique = new LinkedHashSet<>(optionIds);
        if (unique.size() != optionIds.size()) {
            throw ApiException.badRequest("optionIds must not contain duplicates");
        }

        return new ArrayList<>(unique);
    }

    private PollResponse toPollResponse(Decision decision, Long userId) {
        List<OptionResponse> options =
                optionRepository.findByDecisionIdOrderByIdAsc(decision.getId())
                        .stream()
                        .map(option -> new OptionResponse(
                                option.getId(),
                                option.getOptionText(),
                                option.getVoteCount()))
                        .toList();

        boolean hasVoted = userId != null
                && voteRepository.existsByDecision_IdAndUser_Id(
                        decision.getId(), userId);

        return new PollResponse(
                decision.getId(),
                decision.getTitle(),
                decision.getDescription(),
                decision.getDeadline(),
                decision.getStatus().name(),
                decision.getChoiceType().name(),
                decision.getCreator() != null
                        ? decision.getCreator().getName()
                        : null,
                options,
                hasVoted);
    }
}
