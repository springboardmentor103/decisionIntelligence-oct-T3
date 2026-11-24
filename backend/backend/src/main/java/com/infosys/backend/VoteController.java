package com.infosys.backend;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/polls")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175"
})
public class VoteController {

    private final VoteService voteService;

    public VoteController(VoteService voteService) {
        this.voteService = voteService;
    }

    @GetMapping
    public List<PollResponse> listPolls(@AuthenticationPrincipal UserPrincipal principal) {
        return voteService.listPolls(currentUserId(principal));
    }

    @GetMapping("/{pollId}")
    public PollResponse getPoll(@PathVariable Long pollId,
                                @AuthenticationPrincipal UserPrincipal principal) {
        return voteService.getPoll(pollId, currentUserId(principal));
    }

    @PostMapping("/{pollId}/votes")
    public ResponseEntity<VoteResponse> castVote(@PathVariable Long pollId,
                                                 @RequestBody(required = false) VoteRequest request,
                                                 @AuthenticationPrincipal UserPrincipal principal) {
        List<Long> optionIds = request != null ? request.optionIds() : null;
        VoteResponse response = voteService.castVote(pollId, currentUserId(principal), optionIds);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{pollId}/results")
    public ResultsResponse getResults(@PathVariable Long pollId) {
        return voteService.getResults(pollId);
    }

    private Long currentUserId(UserPrincipal principal) {
        if (principal == null || principal.getId() == null) {
            throw ApiException.unauthorized("Unauthorized");
        }
        return principal.getId();
    }
}
