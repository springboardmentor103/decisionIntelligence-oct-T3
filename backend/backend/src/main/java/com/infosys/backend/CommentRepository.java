package com.infosys.backend;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByDecision_IdOrderByCreatedAtAsc(Long decisionId);

    List<Comment> findByDecision_IdAndParentIsNullOrderByCreatedAtAsc(Long decisionId);

    List<Comment> findByParent_IdOrderByCreatedAtAsc(Long parentId);

    boolean existsByIdAndDecision_Id(Long id, Long decisionId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Comment c set c.parent = null where c.decision.id = :decisionId")
    void clearParentsByDecisionId(@Param("decisionId") Long decisionId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Comment c where c.decision.id = :decisionId")
    void deleteByDecisionId(@Param("decisionId") Long decisionId);
}
