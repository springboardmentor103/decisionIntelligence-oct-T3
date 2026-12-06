
package com.infosys.backend;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification> findByUser_IdOrderByCreatedAtDesc(Long userId);

    List<Notification> findByUser_IdAndIsReadFalseOrderByCreatedAtDesc(
            Long userId);

    long countByUser_IdAndIsReadFalse(Long userId);

    boolean existsByUser_IdAndDecision_IdAndTypeAndTitle(
            Long userId,
            Long decisionId,
            NotificationType type,
            String title);
}
