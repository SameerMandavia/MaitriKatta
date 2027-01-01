package com.maitrikatta.api.promo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface PromoRedemptionRepository extends JpaRepository<PromoRedemption, Long> {

    long deleteByOrderId(Long orderId);

    @Modifying
    @Query("update PromoRedemption r set r.discountPaise = :discountPaise where r.orderId = :orderId")
    void changeDiscount(Long orderId, long discountPaise);
}
