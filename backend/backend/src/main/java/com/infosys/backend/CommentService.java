package com.infosys.backend;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private static final int MAX_CONTENT_LENGTH = 5000;
    private static final String DELETED_PLACEHOLDER = "This comment was deleted.";
    private static final String HIDDEN_PLACEHOLDER =
            "This comment has been hidden by a moderator.";

    private final CommentRepository commentRepository;
    private final DecisionRepository decisionRepository;
    private final UserRepository userRepository;
    private final ModerationAuthorization moderationAuthorization;
    private final NotificationService notificationService;

    public CommentService(
            CommentRepository commentRepository,
            DecisionRepository decisionRepository,
            UserRepository userRepository,
            ModerationAuthorization moderationAuthorization,
            NotificationService notificationService) {

        this.commentRepository = commentRepository;
        this.decisionRepository = decisionRepository;
        this.userRepository = userRepository;
        this.moderationAuthorization = moderationAuthorization;
        this.notificationService = notificationService;
    }

    @Transactional
    public CommentResponse createComment(
            Long decisionId,
            UserPrincipal principal,
            CommentRequest request) {

        Long userId = moderationAuthorization.requireUserId(principal);

        if (request == null
                || request.getContent() == null
                || request.getContent().isBlank()) {
            throw ApiException.badRequest("Comment content is required");
        }

        String content = request.getContent().trim();
        if (content.length() > MAX_CONTENT_LENGTH) {
            throw ApiException.badRequest(
                    "Comment content must be at most 5000 characters");
        }

        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> ApiException.notFound("Decision not found"));

        Comment parent = null;
        if (request.getParentId() != null) {
            parent = commentRepository.findById(request.getParentId())
                    .orElseThrow(() -> ApiException.notFound("Parent comment not found"));

            if (!Objects.equals(parent.getDecision().getId(), decisionId)) {
                throw ApiException.badRequest(
                        "Parent comment does not belong to this decision");
            }

            if (parent.isDeleted()) {
                throw ApiException.badRequest(
                        "Cannot reply to a deleted comment");
            }
        }

        User author = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Unauthorized"));

        Comment comment = commentRepository.save(
                new Comment(decision, author, parent, content));

        if (parent == null) {
            User decisionCreator = decision.getCreator();
            if (decisionCreator != null
                    && !Objects.equals(decisionCreator.getId(), author.getId())) {
                notificationService.createNotification(
                        decisionCreator.getId(),
                        decision,
                        "New comment on your decision",
                        author.getName() + " commented on \"" + decision.getTitle() + "\".",
                        NotificationType.COMMENT);
            }
        } else {
            User parentAuthor = parent.getAuthor();
            if (parentAuthor != null
                    && !Objects.equals(parentAuthor.getId(), author.getId())) {
                notificationService.createNotification(
                        parentAuthor.getId(),
                        decision,
                        "New reply to your comment",
                        author.getName() + " replied to your comment on \""
                                + decision.getTitle() + "\".",
                        NotificationType.REPLY);
            }
        }

        return toResponse(comment);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> getComments(Long decisionId) {
        if (!decisionRepository.existsById(decisionId)) {
            throw ApiException.notFound("Decision not found");
        }

        List<Comment> comments =
                commentRepository.findByDecision_IdOrderByCreatedAtAsc(decisionId);

        Map<Long, CommentResponse> responses = new LinkedHashMap<>();
        List<CommentResponse> roots = new ArrayList<>();

        for (Comment comment : comments) {
            responses.put(comment.getId(), toResponse(comment));
        }

        for (Comment comment : comments) {
            CommentResponse current = responses.get(comment.getId());
            Comment parent = comment.getParent();
            Long parentId = parent == null ? null : parent.getId();

            if (parentId != null && responses.containsKey(parentId)) {
                responses.get(parentId).getReplies().add(current);
            } else {
                roots.add(current);
            }
        }

        return roots;
    }

    @Transactional
    public void deleteComment(Long commentId, UserPrincipal principal) {
        Long userId = moderationAuthorization.requireUserId(principal);

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> ApiException.notFound("Comment not found"));

        boolean isOwner = comment.getAuthor() != null
                && Objects.equals(comment.getAuthor().getId(), userId);

        if (!isOwner && !moderationAuthorization.isModerator(principal)) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to delete this comment");
        }

        // Soft delete only this comment. Child replies stay in the thread.
        comment.setDeleted(true);
        commentRepository.save(comment);
    }

    @Transactional
    public CommentResponse hideComment(Long commentId, UserPrincipal principal) {
        moderationAuthorization.requireModerator(principal);

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> ApiException.notFound("Comment not found"));

        comment.setHidden(true);

        return toResponse(commentRepository.save(comment));
    }

    private CommentResponse toResponse(Comment comment) {
        Comment parent = comment.getParent();
        Long parentId = parent == null ? null : parent.getId();

        String visibleContent = comment.getContent();
        if (comment.isDeleted()) {
            visibleContent = DELETED_PLACEHOLDER;
        } else if (comment.isHidden()) {
            visibleContent = HIDDEN_PLACEHOLDER;
        }

        return new CommentResponse(
                comment.getId(),
                comment.getDecision().getId(),
                parentId,
                comment.getAuthor() == null ? null : comment.getAuthor().getId(),
                comment.getAuthor() == null ? null : comment.getAuthor().getName(),
                visibleContent,
                comment.isHidden(),
                comment.isDeleted(),
                comment.getCreatedAt(),
                comment.getUpdatedAt());
    }
}
