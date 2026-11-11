package com.infosys.backend;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface CommunityRepository extends
        JpaRepository<Community, Long>,
        JpaSpecificationExecutor<Community> {

    Optional<Community> findByName(String name);

    List<Community> findByIsPublicTrue();
}