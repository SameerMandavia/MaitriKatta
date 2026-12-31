package com.maitrikatta.api.content;

import jakarta.validation.constraints.NotNull;
import java.util.List;

/** The ids of all testimonials, first one first. */
public record TestimonialOrderRequest(@NotNull(message = "Give the new order.") List<@NotNull Long> ids) {
}
