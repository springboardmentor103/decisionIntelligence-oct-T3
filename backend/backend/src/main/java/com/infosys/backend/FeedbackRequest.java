
package com.infosys.backend;

public class FeedbackRequest {

    private Integer rating;
    private String message;

    public FeedbackRequest() {
    }

    public Integer getRating() {
        return rating;
    }

    public void setRating(Integer rating) {
        this.rating = rating;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
