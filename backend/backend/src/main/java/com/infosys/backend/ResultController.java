package com.infosys.backend;

import java.util.List;
import java.util.Map;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/decisions")
public class ResultController {

    private final ResultService resultService;
    private final CommunityService communityService;
    private final VoteService voteService;
    private final UserRepository userRepository;

    public ResultController(
            ResultService resultService,
            CommunityService communityService,
            VoteService voteService,
            UserRepository userRepository) {

        this.resultService = resultService;
        this.communityService = communityService;
        this.voteService = voteService;
        this.userRepository = userRepository;
    }

    @GetMapping("/{decisionId}/results")
    public ResponseEntity<DecisionResultDTO> getDecisionResults(
            @PathVariable Long decisionId) {

        DecisionResultDTO results =
                resultService.getDecisionResults(decisionId);

        return ResponseEntity.ok(results);
    }

    @PostMapping("/{decisionId}/vote")
    public ResponseEntity<?> castVote(
            @PathVariable Long decisionId,
<<<<<<< HEAD
            @RequestBody DecisionVoteRequest request) {

        List<Long> optionIds = request.optionIds();
        if (optionIds == null && request.optionId() != null) {
            optionIds = List.of(request.optionId());
        }

        if (optionIds == null || optionIds.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Option IDs are required"));
        }

        communityService.castVotes(decisionId, optionIds);
=======
            @RequestBody VoteRequest request,
            Authentication authentication) {

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Authenticated user not found"));

        List<Long> optionIds;
        if (request.getOptionIds() != null && request.getOptionId() != null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Provide either optionId or optionIds, not both"));
        }
        if (request.getOptionIds() != null) {
            optionIds = request.getOptionIds();
        } else if (request.getOptionId() != null) {
            optionIds = List.of(request.getOptionId());
        } else {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Option ID is required"));
        }

        voteService.castVote(user.getId(), decisionId, optionIds);
>>>>>>> origin/develop

        return ResponseEntity.ok(
                Map.of("message", "Vote submitted successfully")
        );
    }

    @GetMapping("/{decisionId}/my-vote")
<<<<<<< HEAD
    public ResponseEntity<Map<String, List<Long>>> getMyVote(
            @PathVariable Long decisionId) {
        return ResponseEntity.ok(Map.of(
                "optionIds", communityService.getMyVoteOptionIds(decisionId)
        ));
=======
    public ResponseEntity<MyVoteDTO> getMyVote(
            @PathVariable Long decisionId,
            Authentication authentication) {

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Authenticated user not found"));

        MyVoteDTO myVote = voteService.getMyVote(user.getId(), decisionId);
        return ResponseEntity.ok(myVote);
>>>>>>> origin/develop
    }
}
