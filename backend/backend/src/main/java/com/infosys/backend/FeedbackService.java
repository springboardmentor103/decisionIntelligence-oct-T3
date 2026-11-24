
package com.infosys.backend;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            UserRepository userRepository) {

        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
    }

    public FeedbackResponse createFeedback(
            Long userId,
            Integer rating,
            String message) {

        if (rating == null || rating < 1 || rating > 5) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Rating must be between 1 and 5");
        }

        if (message == null || message.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Feedback message cannot be empty");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        Feedback feedback = new Feedback(
                user,
                rating,
                message.trim());

        Feedback savedFeedback = feedbackRepository.save(feedback);

        return toResponse(savedFeedback);
    }

    public List<FeedbackResponse> getUserFeedback(Long userId) {

        return feedbackRepository
                .findByUser_IdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private FeedbackResponse toResponse(Feedback feedback) {

        return new FeedbackResponse(
                feedback.getId(),
                feedback.getRating(),
                feedback.getMessage(),
                feedback.getCreatedAt());
    }
}
