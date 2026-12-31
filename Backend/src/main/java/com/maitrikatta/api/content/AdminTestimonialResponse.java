package com.maitrikatta.api.content;

/** With a {@code reviewId} the words are a customer's own. Take it down through the review. */
public record AdminTestimonialResponse(Long id, Long reviewId, String authorName, String content, Integer rating,
                                       boolean visible) {
}
