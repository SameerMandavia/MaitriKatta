package com.maitrikatta.api.promo;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface PromoCodeRepository extends JpaRepository<PromoCode, Long> {

    Optional<PromoCode> findByCode(String code);

    boolean existsByCode(String code);

    /** Locks the code until the transaction ends, so its usage limit cannot be passed by parallel orders. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PromoCode p where p.code = :code")
    Optional<PromoCode> findByCodeForUpdate(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PromoCode p where p.id = :id")
    Optional<PromoCode> findForUpdate(Long id);

    @Query("select p from PromoCode p where (:pattern is null or lower(p.code) like :pattern escape '!') "
            + "and (:active is null or p.active = :active)")
    Page<PromoCode> search(String pattern, Boolean active, Pageable pageable);
}
