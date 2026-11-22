package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class CommentResponse {

    private Long id;
    private Long decisionId;
    private Long parentId;
    private Long authorId;
    private String authorName;
    private String content;
    private boolean hidden;
    private boolean deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<CommentResponse> replies = new ArrayList<>();

    public CommentResponse(
            Long id,
            Long decisionId,
            Long parentId,
            Long authorId,
            String authorName,
            String content,
            boolean hidden,
            boolean deleted,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {

        this.id = id;
        this.decisionId = decisionId;
        this.parentId = parentId;
        this.authorId = authorId;
        this.authorName = authorName;
        this.content = content;
        this.hidden = hidden;
        this.deleted = deleted;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getDecisionId() {
        return decisionId;
    }

    public Long getParentId() {
        return parentId;
    }

    public Long getAuthorId() {
        return authorId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public String getContent() {
        return content;
    }

    public boolean isHidden() {
        return hidden;
    }

    public boolean isDeleted() {
        return deleted;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public List<CommentResponse> getReplies() {
        return replies;
    }
}
