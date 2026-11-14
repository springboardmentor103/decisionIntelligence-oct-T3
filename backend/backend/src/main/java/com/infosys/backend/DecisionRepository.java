package com.infosys.backend;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface DecisionRepository extends JpaRepository<Decision, Long> {

    List<Decision> findByCreatorId(Long creatorId);

<<<<<<< HEAD
    long countByCommunity_IdAndVisibilityIgnoreCase(Long communityId, String visibility);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Decision d where d.id = :id")
    Optional<Decision> findByIdForUpdate(@Param("id") Long id);

    List<Decision> findAllByOrderByCreatedAtDesc();
=======
    List<Decision> findByCommunity_IdAndVisibilityIgnoreCaseOrderByCreatedAtDesc(
            Long communityId,
            String visibility
    );

    List<Decision> findByVisibilityIgnoreCaseOrderByCreatedAtDesc(
            String visibility
    );

    long countByCommunity_IdAndVisibilityIgnoreCase(
            Long communityId,
            String visibility
    );

    /**
     * Row-level lock used while casting a vote. It serialises concurrent
     * submissions for the same decision so the "already voted" check and the
     * inserts happen atomically.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Decision d where d.id = :id")
    Optional<Decision> findByIdForUpdate(@Param("id") Long id);
>>>>>>> origin/develop
}
