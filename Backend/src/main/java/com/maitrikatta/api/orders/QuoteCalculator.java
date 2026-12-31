package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.config.ClockConfig;
import com.maitrikatta.api.delivery.DeliveryFee;
import com.maitrikatta.api.delivery.Geocoder.Location;
import com.maitrikatta.api.menu.Dish;
import com.maitrikatta.api.orders.QuoteResponse.Line;
import com.maitrikatta.api.orders.QuoteResponse.Problem;
import com.maitrikatta.api.orders.QuoteResponse.ProblemCode;
import com.maitrikatta.api.promo.PromoCode;
import com.maitrikatta.api.settings.OrderingSettings;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Prices a cart and checks every ordering rule. Quotes and order placement both use it, so what the
 * customer is shown and what is charged follow the same rules.
 */
final class QuoteCalculator {

    private static final DateTimeFormatter OPENING_TIME =
            DateTimeFormatter.ofPattern("EEE d MMM, h:mm a", Locale.ENGLISH).withZone(ClockConfig.INDIA);

    /**
     * @param quantities   dish id to quantity
     * @param dishes       the dishes that exist, by id
     * @param enteredPromo the promo code as typed, or null
     * @param promo        the matching promo code, if there is one
     * @param location     null when no address was given, empty when it could not be found
     */
    record Input(Map<Long, Integer> quantities, Map<Long, Dish> dishes, String enteredPromo,
                 Optional<PromoCode> promo, Optional<Location> location, Instant scheduledFor,
                 OrderingSettings settings, Instant now) {
    }

    private final Input in;
    private final OrderingSettings settings;
    private final List<Problem> problems = new ArrayList<>();

    private QuoteCalculator(Input input) {
        this.in = input;
        this.settings = input.settings();
    }

    static QuoteResponse calculate(Input input) {
        return new QuoteCalculator(input).run();
    }

    private QuoteResponse run() {
        boolean open = settings.isOpen(in.now());
        Instant nextOpening = open ? null : settings.nextOpening(in.now()).orElse(null);
        checkTime(open, nextOpening);

        List<Line> lines = priceLines();
        long subtotal = lines.stream().mapToLong(Line::lineTotalPaise).sum();
        long toMinimum = Math.max(0, settings.minOrderValuePaise() - subtotal);
        if (toMinimum > 0) {
            problem(ProblemCode.BELOW_MINIMUM, "Add dishes worth " + Money.format(toMinimum)
                    + " more to reach the minimum order of " + Money.format(settings.minOrderValuePaise()) + ".");
        }

        long discount = discount(subtotal);
        BigDecimal distance = distance();
        Long deliveryFee = distance == null ? null : DeliveryFee.calculate(distance,
                settings.freeDeliveryRadiusKm(), settings.deliveryFeePerKmPaise());
        long gst = Money.percentOf(subtotal - discount, settings.gstRatePercent());
        long total = subtotal - discount + gst + (deliveryFee == null ? 0 : deliveryFee);

        return new QuoteResponse(lines, subtotal, discount > 0 ? in.promo().orElseThrow().getCode() : null, discount,
                distance, distance == null ? null : in.location().orElseThrow().approximate(), deliveryFee,
                settings.gstRatePercent(), gst, total, settings.minOrderValuePaise(), toMinimum,
                settings.estimatedDeliveryMinutes(), nextOpening, List.copyOf(problems));
    }

    private void checkTime(boolean open, Instant nextOpening) {
        if (in.scheduledFor() != null) {
            if (!settings.deliverySlots(in.now()).contains(in.scheduledFor())) {
                problem(ProblemCode.SLOT_UNAVAILABLE, settings.scheduledOrdersEnabled()
                        ? "This delivery time is no longer available. Please choose another."
                        : "Scheduled orders are not available at the moment.");
            }
        } else if (!open && settings.isPaused(in.now())) {
            problem(ProblemCode.PAUSED, "We are not taking new orders right now." + (nextOpening == null
                    ? "" : " You can order again from " + OPENING_TIME.format(nextOpening) + "."));
        } else if (!open) {
            problem(ProblemCode.CLOSED, nextOpening == null
                    ? "The restaurant is closed at the moment."
                    : "The restaurant is closed. It opens next on " + OPENING_TIME.format(nextOpening) + ".");
        }
    }

    private List<Line> priceLines() {
        List<Line> lines = new ArrayList<>();
        in.quantities().forEach((dishId, quantity) -> {
            Dish dish = in.dishes().get(dishId);
            if (dish == null || !dish.isOnMenu()) {
                problems.add(new Problem(ProblemCode.DISH_UNAVAILABLE,
                        (dish == null ? "A dish in your cart" : dish.getName()) + " is no longer available.", dishId));
                return;
            }
            if (dish.getStockQuantity() < quantity) {
                problems.add(new Problem(ProblemCode.INSUFFICIENT_STOCK, dish.getStockQuantity() == 0
                        ? dish.getName() + " is sold out."
                        : "Only " + dish.getStockQuantity() + " of " + dish.getName() + " left.", dishId));
            } else if (quantity > settings.maxQuantityPerItem()) {
                problems.add(new Problem(ProblemCode.QUANTITY_LIMIT, "You can order at most "
                        + settings.maxQuantityPerItem() + " of " + dish.getName() + ".", dishId));
            }
            lines.add(new Line(dishId, dish.getName(), dish.isVeg(), dish.getPricePaise(), quantity,
                    Math.multiplyExact(dish.getPricePaise(), (long) quantity)));
        });
        return lines;
    }

    private long discount(long subtotal) {
        if (in.enteredPromo() == null) {
            return 0;
        }
        Optional<String> reason = in.promo().isEmpty()
                ? Optional.of("This promo code is not valid.")
                : in.promo().get().problemFor(subtotal, in.now());
        reason.ifPresent(message -> problem(ProblemCode.PROMO_INVALID, message));
        return reason.isPresent() ? 0 : in.promo().get().discountFor(subtotal);
    }

    /** Null when it cannot be worked out. */
    private BigDecimal distance() {
        if (settings.restaurantLocation() == null) {
            problem(ProblemCode.ORDERING_NOT_SET_UP, "Online ordering is not available yet.");
            return null;
        }
        if (in.location() == null) {
            return null;
        }
        if (in.location().isEmpty()) {
            problem(ProblemCode.ADDRESS_NOT_FOUND,
                    "We could not find this address. Check the street and area, or add a well-known landmark.");
            return null;
        }
        BigDecimal distance = settings.restaurantLocation().distanceKmTo(in.location().get().point());
        if (distance.compareTo(settings.maxDeliveryRadiusKm()) > 0) {
            problem(ProblemCode.OUT_OF_RANGE, "This address is " + distance.toPlainString()
                    + " km away. We deliver up to " + settings.maxDeliveryRadiusKm().stripTrailingZeros().toPlainString()
                    + " km.");
        }
        return distance;
    }

    private void problem(ProblemCode code, String message) {
        problems.add(new Problem(code, message, null));
    }
}
