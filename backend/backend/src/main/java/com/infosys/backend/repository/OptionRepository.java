package com.infosys.backend.repository;

import com.infosys.backend.entity.Option;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OptionRepository extends JpaRepository<Option, Long> {

    List<Option> findByDecisionIdOrderByIdAsc(Long decisionId);

    long countByDecisionId(Long decisionId);
}
