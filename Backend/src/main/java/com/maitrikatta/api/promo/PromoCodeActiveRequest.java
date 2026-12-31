package com.maitrikatta.api.promo;

import jakarta.validation.constraints.NotNull;

public record PromoCodeActiveRequest(@NotNull(message = "Say whether the code is active.") Boolean active) {
}
