
package com.infosys.backend;

import java.util.List;
import java.util.Map;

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
    private final VoteService voteService;
    private final UserRepository userRepository;

    public ResultController(
            ResultService resultService,
            VoteService voteService,
            UserRepository userRepository) {

        this.resultService = resultService;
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
            @RequestBody VoteRequest request,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in to vote"
            );
        }

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        List<Long> optionIds;

        if (request.getOptionIds() != null
                && request.getOptionId() != null) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "Provide either optionId or optionIds, not both"
                    ));

        } else if (request.getOptionIds() != null) {

            optionIds = request.getOptionIds();

        } else if (request.getOptionId() != null) {

            optionIds = List.of(request.getOptionId());

        } else {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Option ID is required"));
        }

        voteService.castVote(decisionId, user.getId(), optionIds);

        return ResponseEntity.ok(
                Map.of("message", "Vote submitted successfully")
        );
    }

    @GetMapping("/{decisionId}/my-vote")
    public ResponseEntity<MyVoteDTO> getMyVote(
            @PathVariable Long decisionId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in to view your vote"
            );
        }

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        MyVoteDTO myVote =
                voteService.getMyVote(user.getId(), decisionId);

        return ResponseEntity.ok(myVote);
    }
}
