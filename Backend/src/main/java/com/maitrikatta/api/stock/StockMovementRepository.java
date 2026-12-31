package com.maitrikatta.api.stock;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    @EntityGraph(attributePaths = {"dish", "changedBy"})
    @Query("select m from StockMovement m where (:dishId is null or m.dish.id = :dishId) "
            + "and (:reason is null or m.reason = :reason)")
    Page<StockMovement> search(Long dishId, StockReason reason, Pageable pageable);
}
