package com.infosys.backend.controller;

import com.infosys.backend.dto.DecisionResultDTO;
import com.infosys.backend.service.CommunityService;
import com.infosys.backend.service.ResultService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/decisions")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"})
public class ResultController {

    private final ResultService resultService;
    private final CommunityService communityService;

    public ResultController(ResultService resultService, CommunityService communityService) {
        this.resultService = resultService;
        this.communityService = communityService;
    }

    /**
     * Proposed Result Tracking API:
     * GET /api/decisions/{decisionId}/results
     * Returns total votes, individual option vote counts, and percentage distributions.
     */
    @GetMapping("/{decisionId}/results")
    public ResponseEntity<DecisionResultDTO> getDecisionResults(@PathVariable("decisionId") Long decisionId) {
        DecisionResultDTO result = resultService.getDecisionResults(decisionId);
        return ResponseEntity.ok(result);
    }

    /**
     * Integration endpoint to cast a vote and immediately return updated results.
     * POST /api/decisions/{decisionId}/vote
     * Body: { "optionId": 1, "userEmail": "alex@example.com" }
     */
    @PostMapping("/{decisionId}/vote")
    public ResponseEntity<?> castVote(
            @PathVariable("decisionId") Long decisionId,
            @RequestBody Map<String, Object> body) {
        if (!body.containsKey("optionId")) {
            return ResponseEntity.badRequest().body(Map.of("message", "optionId is required"));
        }

        Long optionId = Long.valueOf(body.get("optionId").toString());
        String userEmail = body.containsKey("userEmail") ? (String) body.get("userEmail") : null;

        try {
            communityService.castVote(decisionId, optionId, userEmail);
            DecisionResultDTO updatedResult = resultService.getDecisionResults(decisionId);
            return ResponseEntity.ok(updatedResult);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
