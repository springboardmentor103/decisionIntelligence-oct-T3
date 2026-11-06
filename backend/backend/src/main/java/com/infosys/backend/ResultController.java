
package com.infosys.backend;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/decisions")
public class ResultController {

    private final ResultService resultService;
    private final CommunityService communityService;

    public ResultController(
            ResultService resultService,
            CommunityService communityService) {

        this.resultService = resultService;
        this.communityService = communityService;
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
            @RequestBody Map<String, Long> request) {

        Long optionId = request.get("optionId");

        if (optionId == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Option ID is required"));
        }

        communityService.castVote(decisionId, optionId);

        return ResponseEntity.ok(
                Map.of("message", "Vote submitted successfully")
        );
    }
}
