
package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private static final Set<Long> VOTE_MILESTONES =
            Set.of(5L, 10L, 25L, 50L, 100L);

    private static final String DEADLINE_TITLE =
            "Your poll deadline is approaching";

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final DecisionRepository decisionRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            DecisionRepository decisionRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.decisionRepository = decisionRepository;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotifications(Long userId) {
        return notificationRepository
                .findByUser_IdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUser_IdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, Long userId) {

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() -> ApiException.notFound(
                        "Notification not found"));

        if (!notification.getUser().getId().equals(userId)) {
            throw ApiException.notFound("Notification not found");
        }

        notification.setRead(true);

        return toResponse(notification);
    }

    @Transactional
    public void markAllAsRead(Long userId) {

        List<Notification> notifications = notificationRepository
                .findByUser_IdAndIsReadFalseOrderByCreatedAtDesc(userId);

        notifications.forEach(notification -> notification.setRead(true));
    }

    @Transactional
    public void createNotification(
            Long userId,
            Decision decision,
            String title,
            String message,
            NotificationType type) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));

        Notification notification = new Notification(
                user, decision, title, message, type);

        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyVoteMilestone(
            Decision decision,
            long voterCount) {

        if (!VOTE_MILESTONES.contains(voterCount)) {
            return;
        }

        if (decision.getCreator() == null) {
            return;
        }

        Long creatorId = decision.getCreator().getId();

        String title = "Your poll reached " + voterCount + " votes";

        boolean alreadyNotified =
                notificationRepository
                        .existsByUser_IdAndDecision_IdAndTypeAndTitle(
                                creatorId,
                                decision.getId(),
                                NotificationType.VOTE_MILESTONE,
                                title);

        if (alreadyNotified) {
            return;
        }

        String message = "Your poll \"" + decision.getTitle()
                + "\" has received " + voterCount + " unique votes.";

        createNotification(
                creatorId,
                decision,
                title,
                message,
                NotificationType.VOTE_MILESTONE);
    }

    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void sendDeadlineReminders() {

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime next24Hours = now.plusHours(24);

        List<Decision> upcomingDecisions =
                decisionRepository.findByStatusAndDeadlineBetween(
                        DecisionStatus.ACTIVE,
                        now,
                        next24Hours);

        for (Decision decision : upcomingDecisions) {

            if (decision.getCreator() == null) {
                continue;
            }

            Long creatorId = decision.getCreator().getId();

            boolean alreadyNotified =
                    notificationRepository
                            .existsByUser_IdAndDecision_IdAndTypeAndTitle(
                                    creatorId,
                                    decision.getId(),
                                    NotificationType.DEADLINE,
                                    DEADLINE_TITLE);

            if (alreadyNotified) {
                continue;
            }

            String message = "Your poll \"" + decision.getTitle()
                    + "\" is approaching its deadline: "
                    + decision.getDeadline() + ".";

            createNotification(
                    creatorId,
                    decision,
                    DEADLINE_TITLE,
                    message,
                    NotificationType.DEADLINE);
        }
    }

    private NotificationResponse toResponse(Notification notification) {

        Decision decision = notification.getDecision();

        return new NotificationResponse(
                notification.getId(),
                decision != null ? decision.getId() : null,
                decision != null ? decision.getTitle() : null,
                notification.getTitle(),
                notification.getMessage(),
                notification.getType().name(),
                notification.isRead(),
                notification.getCreatedAt());
    }
}
