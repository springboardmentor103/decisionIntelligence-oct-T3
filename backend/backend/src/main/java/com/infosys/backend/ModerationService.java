package com.infosys.backend;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ModerationService {

    private final ModerationAuthorization moderationAuthorization;
    private final CommentService commentService;
    private final DecisionRepository decisionRepository;

    public ModerationService(
            ModerationAuthorization moderationAuthorization,
            CommentService commentService,
            DecisionRepository decisionRepository) {

        this.moderationAuthorization = moderationAuthorization;
        this.commentService = commentService;
        this.decisionRepository = decisionRepository;
    }

    @Transactional
    public CommentResponse hideComment(Long commentId, UserPrincipal principal) {
        moderationAuthorization.requireModerator(principal);
        return commentService.hideComment(commentId, principal);
    }

    @Transactional
    public Map<String, Object> flagDecision(
            Long decisionId,
            UserPrincipal principal) {

        moderationAuthorization.requireModerator(principal);

        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> ApiException.notFound("Decision not found"));

        decision.setFlagged(true);
        decisionRepository.save(decision);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", decision.getId());
        response.put("flagged", decision.isFlagged());
        response.put("message", "Decision flagged successfully");

        return response;
    }
}
