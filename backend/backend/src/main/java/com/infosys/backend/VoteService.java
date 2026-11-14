package com.infosys.backend;

<<<<<<< HEAD
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
=======
import java.time.LocalDateTime;
>>>>>>> origin/develop
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
<<<<<<< HEAD
import java.util.stream.Collectors;

=======
import java.util.LinkedHashSet;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

>>>>>>> origin/develop
@Service
public class VoteService {

    private final DecisionRepository decisionRepository;
<<<<<<< HEAD
    private final DecisionOptionRepository optionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;

    public VoteService(DecisionRepository decisionRepository,
                       DecisionOptionRepository optionRepository,
                       VoteRepository voteRepository,
                       UserRepository userRepository) {
=======
    private final OptionRepository optionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;

    public VoteService(
            DecisionRepository decisionRepository,
            OptionRepository optionRepository,
            VoteRepository voteRepository,
            UserRepository userRepository) {

>>>>>>> origin/develop
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
    }

<<<<<<< HEAD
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

        Map<Long, Long> counts = voteRepository.countVotesByOption(pollId).stream()
                .collect(Collectors.toMap(OptionVoteCount::getOptionId, OptionVoteCount::getVoteCount));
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

    /**
     * Casts one submission for the poll. The decision row is locked so the
=======
    /**
     * Casts one voting submission. The decision row is locked first so the
>>>>>>> origin/develop
     * "already voted" check and the inserts cannot interleave with another
     * submission from the same user.
     */
    @Transactional
<<<<<<< HEAD
    public VoteResponse castVote(Long pollId, Long userId, List<Long> optionIds) {
        Decision decision = decisionRepository.findByIdForUpdate(pollId)
                .orElseThrow(() -> ApiException.notFound("Poll not found"));

        ensureVotingOpen(decision);
        List<Long> selectedOptionIds = normalizeOptionIds(optionIds);

        List<DecisionOption> options = optionRepository.findByDecisionIdOrderByIdAsc(pollId);
        Map<Long, DecisionOption> optionsById = options.stream()
                .collect(Collectors.toMap(DecisionOption::getId, option -> option));

        for (Long optionId : selectedOptionIds) {
            if (!optionsById.containsKey(optionId)) {
                throw ApiException.badRequest("Option " + optionId + " does not belong to this poll");
            }
        }

        if (decision.getChoiceType() == ChoiceType.SINGLE && selectedOptionIds.size() != 1) {
            throw ApiException.badRequest("Single-choice polls accept exactly one option");
        }

        if (voteRepository.existsByDecisionIdAndUserId(pollId, userId)) {
            throw ApiException.conflict("You have already voted on this poll");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Unauthorized"));

        for (Long optionId : selectedOptionIds) {
            DecisionOption option = optionsById.get(optionId);
            voteRepository.save(new Vote(user, decision, option));
            option.incrementVoteCount();
        }

        return new VoteResponse("Vote submitted successfully", pollId, true);
    }

    private Decision findDecision(Long pollId) {
        return decisionRepository.findById(pollId)
                .orElseThrow(() -> ApiException.notFound("Poll not found"));
    }

    private void ensureVotingOpen(Decision decision) {
        if (decision.getStatus() != DecisionStatus.ACTIVE) {
            throw ApiException.conflict("This poll is closed and no longer accepting votes");
        }
        if (decision.getDeadline() != null && !decision.getDeadline().isAfter(LocalDateTime.now())) {
            throw ApiException.conflict("The voting deadline for this poll has passed");
        }
    }

    private List<Long> normalizeOptionIds(List<Long> optionIds) {
        if (optionIds == null || optionIds.isEmpty()) {
            throw ApiException.badRequest("optionIds must not be empty");
        }
        if (optionIds.stream().anyMatch(Objects::isNull)) {
            throw ApiException.badRequest("optionIds must not contain null values");
        }
        Set<Long> unique = new LinkedHashSet<>(optionIds);
        if (unique.size() != optionIds.size()) {
            throw ApiException.badRequest("optionIds must not contain duplicates");
        }
        return new ArrayList<>(unique);
    }

    private PollResponse toPollResponse(Decision decision, Long userId) {
        List<OptionResponse> options = optionRepository.findByDecisionIdOrderByIdAsc(decision.getId()).stream()
                .map(option -> new OptionResponse(option.getId(), option.getOptionText(), option.getVoteCount()))
                .toList();

        boolean hasVoted = userId != null
                && voteRepository.existsByDecisionIdAndUserId(decision.getId(), userId);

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
=======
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
>>>>>>> origin/develop
    }
}
