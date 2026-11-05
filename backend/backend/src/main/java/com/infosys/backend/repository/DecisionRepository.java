package com.infosys.backend.repository;

import com.infosys.backend.entity.Decision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DecisionRepository extends JpaRepository<Decision, Long> {

    List<Decision> findByCommunityIdAndIsPublicTrueOrderByCreatedAtDesc(Long communityId);

    List<Decision> findByIsPublicTrueOrderByCreatedAtDesc();

    @Query("SELECT d FROM Decision d JOIN d.community c WHERE d.isPublic = true " +
           "AND (:category IS NULL OR LOWER(c.category) = LOWER(:category)) " +
           "AND (:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(d.description) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY d.createdAt DESC")
    List<Decision> searchPublicDecisions(@Param("category") String category, @Param("search") String search);
}
