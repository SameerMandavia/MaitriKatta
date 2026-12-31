package com.maitrikatta.api.promo;

final class PromoCodeMapper {

    private PromoCodeMapper() {
    }

    static PromoCodeResponse toResponse(PromoCode promo) {
        return new PromoCodeResponse(promo.getId(), promo.getCode(), promo.getDiscountType(), promo.getPercentOff(),
                promo.getFlatOffPaise(), promo.getMinOrderPaise(), promo.getUsageLimit(), promo.getUsedCount(),
                promo.getExpiresAt(), promo.isActive());
    }
}
