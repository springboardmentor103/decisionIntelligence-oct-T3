package com.infosys.backend.repository;

import com.infosys.backend.entity.Vote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {

    long countByDecisionId(Long decisionId);

    long countByOptionId(Long optionId);

    boolean existsByDecisionIdAndUserId(Long decisionId, Long userId);

    Optional<Vote> findByDecisionIdAndUserId(Long decisionId, Long userId);

    @Query("SELECT COUNT(v) FROM Vote v WHERE v.decision.id = :decisionId AND v.option.id = :optionId")
    long countVotesForOption(@Param("decisionId") Long decisionId, @Param("optionId") Long optionId);
}
