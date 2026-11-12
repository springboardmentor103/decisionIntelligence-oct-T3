package com.infosys.backend;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DecisionOptionRepository extends JpaRepository<DecisionOption, Long> {

    List<DecisionOption> findByDecisionIdOrderByIdAsc(Long decisionId);
}
