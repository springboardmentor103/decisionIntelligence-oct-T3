package com.infosys.backend.repository;

import com.infosys.backend.entity.Community;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CommunityRepository extends JpaRepository<Community, Long> {

    Optional<Community> findByName(String name);

    List<Community> findByIsPublicTrue();

    @Query("SELECT DISTINCT c.category FROM Community c WHERE c.category IS NOT NULL ORDER BY c.category ASC")
    List<String> findDistinctCategories();

    @Query("SELECT c FROM Community c WHERE c.isPublic = true " +
           "AND (:category IS NULL OR LOWER(c.category) = LOWER(:category)) " +
           "AND (:search IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(c.description) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(c.tags) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY c.memberCount DESC, c.name ASC")
    List<Community> searchCommunities(@Param("category") String category, @Param("search") String search);
}
