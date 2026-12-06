
package com.infosys.backend;

import java.time.LocalDateTime;

public class NotificationResponse {

    private Long id;
    private Long decisionId;
    private String decisionTitle;
    private String title;
    private String message;
    private String type;
    private boolean isRead;
    private LocalDateTime createdAt;

    public NotificationResponse(
            Long id,
            Long decisionId,
            String decisionTitle,
            String title,
            String message,
            String type,
            boolean isRead,
            LocalDateTime createdAt) {

        this.id = id;
        this.decisionId = decisionId;
        this.decisionTitle = decisionTitle;
        this.title = title;
        this.message = message;
        this.type = type;
        this.isRead = isRead;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getDecisionId() {
        return decisionId;
    }

    public String getDecisionTitle() {
        return decisionTitle;
    }

    public String getTitle() {
        return title;
    }

    public String getMessage() {
        return message;
    }

    public String getType() {
        return type;
    }

    public boolean isRead() {
        return isRead;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
