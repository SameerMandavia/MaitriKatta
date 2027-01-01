package com.maitrikatta.api.menu;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface DishRepository extends JpaRepository<Dish, Long>, JpaSpecificationExecutor<Dish> {

    /**
     * Locks the row until the transaction ends. Use it before every change to a dish, so that menu
     * edits and stock changes queue up instead of overwriting each other.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Dish d where d.id = :id and d.deletedAt is null")
    Optional<Dish> findForUpdate(Long id);

    @Override
    @EntityGraph(attributePaths = "category")
    Page<Dish> findAll(Specification<Dish> filter, Pageable pageable);

    @Query("select d.id from Dish d where d.popular = true and d.deletedAt is null")
    List<Long> findPopularIds();

    List<Dish> findByPopularTrueAndDeletedAtIsNullOrderByPopularPositionAscCategoryDisplayOrderAscIdAsc();

    boolean existsByCategoryId(Long categoryId);
}
