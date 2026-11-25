
package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

@Repository
public interface DecisionRepository extends JpaRepository<Decision, Long> {

    List<Decision> findByCreatorId(Long creatorId);

    long countByCommunity_IdAndVisibilityIgnoreCase(
            Long communityId, String visibility);

    List<Decision> findByCommunity_IdAndVisibilityIgnoreCaseOrderByCreatedAtDesc(
            Long communityId, String visibility);

    List<Decision> findByVisibilityIgnoreCaseOrderByCreatedAtDesc(
            String visibility);

    List<Decision> findAllByOrderByCreatedAtDesc();

    // Used by NotificationService to find polls whose deadline is approaching.
    List<Decision> findByStatusAndDeadlineBetween(
            DecisionStatus status,
            LocalDateTime start,
            LocalDateTime end);

    /**
     * Row-level lock used while casting a vote. It serialises concurrent
     * submissions for the same decision so the "already voted" check and the
     * inserts happen atomically.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Decision d where d.id = :id")
    Optional<Decision> findByIdForUpdate(@Param("id") Long id);
}
