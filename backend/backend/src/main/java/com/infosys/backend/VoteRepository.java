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

    Optional<Vote> findByDecision_IdAndUser_Id(Long decisionId, Long userId);

    List<Vote> findAllByDecision_IdAndUser_IdOrderByIdAsc(Long decisionId, Long userId);

    long countByDecision_Id(Long decisionId);

    long countByOption_Id(Long optionId);

    List<Vote> findByDecisionId(Long decisionId);

    @Query("""
            select count(v)
            from Vote v
            where v.decision.id = :decisionId and v.option.id = :optionId
            """)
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
