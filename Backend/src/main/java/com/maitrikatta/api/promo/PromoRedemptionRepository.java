package com.maitrikatta.api.promo;

import org.springframework.data.jpa.repository.JpaRepository;

interface PromoRedemptionRepository extends JpaRepository<PromoRedemption, Long> {

    long deleteByOrderId(Long orderId);
}
