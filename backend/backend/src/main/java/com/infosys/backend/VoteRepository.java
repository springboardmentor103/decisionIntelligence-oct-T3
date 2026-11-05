package com.infosys.backend;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {

    boolean existsByDecisionIdAndUserId(Long decisionId, Long userId);

    List<Vote> findByDecisionId(Long decisionId);

    /**
     * Counts votes per option for one poll. Options with no votes are not
     * returned, callers should treat missing entries as zero.
     */
    @Query("""
            select v.option.id as optionId, count(v.id) as voteCount
            from Vote v
            where v.decision.id = :decisionId
            group by v.option.id
            """)
    List<OptionVoteCount> countVotesByOption(@Param("decisionId") Long decisionId);
}
