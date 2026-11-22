
package com.infosys.backend;

import java.time.LocalDateTime;

public class FeedbackResponse {

    private Long id;
    private Integer rating;
    private String message;
    private LocalDateTime createdAt;

    public FeedbackResponse(
            Long id,
            Integer rating,
            String message,
            LocalDateTime createdAt) {

        this.id = id;
        this.rating = rating;
        this.message = message;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Integer getRating() {
        return rating;
    }

    public String getMessage() {
        return message;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}

