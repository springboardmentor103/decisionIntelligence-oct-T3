package com.infosys.backend;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {

    boolean existsByDecision_IdAndUser_Id(Long decisionId, Long userId);

    boolean existsByDecisionIdAndUserId(Long decisionId, Long userId);

    Optional<Vote> findFirstByDecision_IdAndUser_Id(Long decisionId, Long userId);

    List<Vote> findByDecision_IdAndUser_Id(Long decisionId, Long userId);

    List<Vote> findAllByDecision_IdAndUser_IdOrderByIdAsc(
            Long decisionId, Long userId);

    List<Vote> findByDecisionId(Long decisionId);

    List<Vote> findByDecision_Id(Long decisionId);

    long countByDecision_Id(Long decisionId);

    long countByOption_Id(Long optionId);

    @Query("""
            SELECT COUNT(DISTINCT v.user.id)
            FROM Vote v
            WHERE v.decision.id = :decisionId
            """)
    long countDistinctVotersByDecision_Id(
            @Param("decisionId") Long decisionId);

    @Query("""
            SELECT COUNT(v)
            FROM Vote v
            WHERE v.decision.id = :decisionId
              AND v.option.id = :optionId
            """)
    long countVotesForOption(
            @Param("decisionId") Long decisionId,
            @Param("optionId") Long optionId);

    @Query("""
            SELECT v.option.id AS optionId, COUNT(v.id) AS voteCount
            FROM Vote v
            WHERE v.decision.id = :decisionId
            GROUP BY v.option.id
            """)
    List<OptionVoteCount> countVotesByOption(
            @Param("decisionId") Long decisionId);

    @Query("SELECT COUNT(DISTINCT v.user.id) FROM Vote v")
    long countDistinctVoters();

    List<Vote> findAllByOrderByVotedAtAsc();

    List<Vote> findByDecision_IdOrderByVotedAtAsc(Long decisionId);
}
