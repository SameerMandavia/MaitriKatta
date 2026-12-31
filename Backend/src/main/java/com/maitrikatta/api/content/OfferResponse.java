package com.maitrikatta.api.content;

import java.time.Instant;

/** {@code discountText} (such as "20% off"), {@code pricePaise} and {@code imageUrl} can each be null. */
public record OfferResponse(Long id, String title, String description, String discountText, Long pricePaise,
                            String imageUrl, Instant endsAt) {
}
