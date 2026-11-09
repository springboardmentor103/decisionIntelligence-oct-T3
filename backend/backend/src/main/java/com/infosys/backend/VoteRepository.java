package com.infosys.backend;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {

    boolean existsByDecision_IdAndUser_Id(Long decisionId, Long userId);

    Optional<Vote> findByDecision_IdAndUser_Id(Long decisionId, Long userId);

    long countByDecision_Id(Long decisionId);

    long countByOption_Id(Long optionId);

    @Query("SELECT COUNT(v) FROM Vote v WHERE v.decision.id = :decisionId AND v.option.id = :optionId")
    long countVotesForOption(
            @Param("decisionId") Long decisionId,
            @Param("optionId") Long optionId
    );
}