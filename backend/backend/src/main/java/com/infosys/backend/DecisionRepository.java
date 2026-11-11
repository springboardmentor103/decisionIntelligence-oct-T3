
package com.infosys.backend;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DecisionRepository extends JpaRepository<Decision, Long> {

    List<Decision> findByCreatorId(Long creatorId);

    long countByCommunity_IdAndVisibilityIgnoreCase(
            Long communityId,
            String visibility
    );
}
