package com.infosys.backend;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DecisionRepository extends JpaRepository<Decision, Long> {

    /**
     * Row-level lock used while casting a vote. It serialises concurrent
     * submissions for the same poll so the "already voted" check and the
     * inserts happen atomically.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Decision d where d.id = :id")
    Optional<Decision> findByIdForUpdate(@Param("id") Long id);

    List<Decision> findAllByOrderByCreatedAtDesc();
}
