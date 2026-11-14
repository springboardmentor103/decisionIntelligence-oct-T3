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

<<<<<<< HEAD
    boolean existsByDecisionIdAndUserId(Long decisionId, Long userId);

    Optional<Vote> findByDecision_IdAndUser_Id(Long decisionId, Long userId);
=======
    List<Vote> findByDecision_IdAndUser_Id(Long decisionId, Long userId);
>>>>>>> origin/develop

    List<Vote> findAllByDecision_IdAndUser_IdOrderByIdAsc(Long decisionId, Long userId);

    long countByDecision_Id(Long decisionId);

    long countByOption_Id(Long optionId);

<<<<<<< HEAD
    List<Vote> findByDecisionId(Long decisionId);

    @Query("""
            select count(v)
            from Vote v
            where v.decision.id = :decisionId and v.option.id = :optionId
            """)
=======
    @Query("SELECT COUNT(DISTINCT v.user.id) FROM Vote v WHERE v.decision.id = :decisionId")
    long countDistinctVotersByDecision_Id(
            @Param("decisionId") Long decisionId
    );

    @Query("SELECT COUNT(v) FROM Vote v WHERE v.decision.id = :decisionId AND v.option.id = :optionId")
>>>>>>> origin/develop
    long countVotesForOption(
            @Param("decisionId") Long decisionId,
            @Param("optionId") Long optionId
    );

    @Query("""
            select v.option.id as optionId, count(v.id) as voteCount
            from Vote v
            where v.decision.id = :decisionId
            group by v.option.id
            """)
    List<OptionVoteCount> countVotesByOption(@Param("decisionId") Long decisionId);
}
