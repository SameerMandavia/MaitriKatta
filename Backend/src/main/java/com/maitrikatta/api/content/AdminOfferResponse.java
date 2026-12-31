package com.maitrikatta.api.content;

import java.time.Instant;

public record AdminOfferResponse(Long id, String title, String description, String discountText, Long pricePaise,
                                 String imageUrl, Instant startsAt, Instant endsAt, boolean active) {
}
