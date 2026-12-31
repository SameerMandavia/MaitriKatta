package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.content.TestimonialService;
import com.maitrikatta.api.delivery.DeliveryAddress;
import com.maitrikatta.api.delivery.Geocoder;
import com.maitrikatta.api.delivery.Geocoder.Location;
import com.maitrikatta.api.delivery.GeoPoint;
import com.maitrikatta.api.menu.Dish;
import com.maitrikatta.api.menu.DishRepository;
import com.maitrikatta.api.promo.PromoCode;
import com.maitrikatta.api.promo.PromoCodeService;
import com.maitrikatta.api.settings.SettingsService;
import com.maitrikatta.api.stock.StockService;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class OrderService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "placedAt", "totalPaise");

    private final OrderRepository orders;
    private final ReviewRepository reviews;
    private final TestimonialService testimonials;
    private final UserRepository users;
    private final DishRepository dishes;
    private final PromoCodeService promoCodes;
    private final StockService stock;
    private final OrderCancellation cancellation;
    private final SettingsService settings;
    private final Geocoder geocoder;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final TransactionTemplate transaction;
    private final TransactionTemplate readOnly;

    OrderService(OrderRepository orders, ReviewRepository reviews, TestimonialService testimonials,
                 UserRepository users, DishRepository dishes, PromoCodeService promoCodes, StockService stock,
                 OrderCancellation cancellation, SettingsService settings, Geocoder geocoder,
                 ApplicationEventPublisher events, Clock clock, PlatformTransactionManager transactionManager) {
        this.orders = orders;
        this.reviews = reviews;
        this.testimonials = testimonials;
        this.users = users;
        this.dishes = dishes;
        this.promoCodes = promoCodes;
        this.stock = stock;
        this.cancellation = cancellation;
        this.settings = settings;
        this.geocoder = geocoder;
        this.events = events;
        this.clock = clock;
        this.transaction = new TransactionTemplate(transactionManager);
        this.readOnly = new TransactionTemplate(transactionManager);
        this.readOnly.setReadOnly(true);
    }

    /** {@code created} is false when the idempotency key belongs to an order that was already placed. */
    public record Placement(OrderResponse order, boolean created) {
    }

    public QuoteResponse quote(QuoteRequest request) {
        Optional<Location> location = request.address() == null ? null : locate(request.address());
        Map<Long, Integer> quantities = quantities(request.items());
        String promoCode = blankToNull(request.promoCode());
        return readOnly.execute(tx -> {
            Map<Long, Dish> found = new HashMap<>();
            dishes.findAllById(quantities.keySet()).forEach(dish -> found.put(dish.getId(), dish));
            return QuoteCalculator.calculate(new QuoteCalculator.Input(quantities, found, promoCode,
                    promoCode == null ? Optional.empty() : promoCodes.find(promoCode), location,
                    request.scheduledFor(), settings.ordering(), clock.instant()));
        });
    }

    public Placement place(Long userId, String idempotencyKey, PlaceOrderRequest request) {
        String phone = PhoneNumbers.normalize(request.phone()).orElseThrow(() -> ApiException.validation(
                Map.of("phone", "Enter a valid 10-digit Indian mobile number.")));
        Optional<Placement> earlier = readOnly.execute(tx -> findEarlier(userId, idempotencyKey));
        if (earlier.isPresent()) {
            return earlier.get();
        }
        // Looked up before the transaction, so that a slow map service never holds database locks.
        Optional<Location> location = locate(request.address());
        return transaction.execute(tx -> placeLocked(userId, idempotencyKey, request, phone, location));
    }

    private Placement placeLocked(Long userId, String idempotencyKey, PlaceOrderRequest request, String phone,
                                  Optional<Location> location) {
        // Makes one customer's orders wait for each other. The second tap of a double-tap then finds the
        // first order, even if that order took the last portion.
        users.lockById(userId).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED",
                "Please log in to continue."));
        Optional<Placement> earlier = findEarlier(userId, idempotencyKey);
        if (earlier.isPresent()) {
            return earlier.get();
        }

        Map<Long, Integer> quantities = quantities(request.items());
        // The map is sorted by id: orders that share dishes lock them in the same order and cannot deadlock.
        Map<Long, Dish> locked = new HashMap<>();
        quantities.keySet().forEach(id -> dishes.findForUpdate(id).ifPresent(dish -> locked.put(id, dish)));
        String enteredPromo = blankToNull(request.promoCode());
        Optional<PromoCode> promo = enteredPromo == null ? Optional.empty() : promoCodes.findForOrder(enteredPromo);

        Instant now = clock.instant();
        QuoteResponse quote = QuoteCalculator.calculate(new QuoteCalculator.Input(quantities, locked, enteredPromo,
                promo, location, request.scheduledFor(), settings.ordering(), now));
        requirePlaceable(quote, request.expectedTotalPaise());

        String notes = request.notes() == null ? null : blankToNull(TextSanitizer.multiLine(request.notes()));
        CustomerOrder order = orders.save(CustomerOrder.place(freeOrderNumber(now), userId, idempotencyKey,
                new CustomerOrder.Contact(TextSanitizer.singleLine(request.name()), phone,
                        request.address().singleLine(), notes),
                location.orElseThrow().point(), quote, request.scheduledFor(), now));
        quantities.forEach((id, quantity) -> stock.takeForOrder(locked.get(id), quantity, order.getId()));
        if (quote.promoCode() != null) {
            promoCodes.redeem(promo.orElseThrow(), order.getId(), userId, quote.discountPaise());
        }
        OrderResponse response = OrderMapper.toResponse(order);
        events.publishEvent(OrderAlert.of(OrderAlert.Kind.PLACED, response));
        return new Placement(response, true);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> listOwn(Long userId, Pageable pageable) {
        return PageResponse.of(orders.findByUserId(userId, SafeSort.restrict(pageable, SORT_FIELDS)),
                OrderMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOwn(Long userId, String orderNumber) {
        return orders.findByOrderNumberAndUserId(orderNumber, userId).map(OrderMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound("This order does not exist."));
    }

    /** Free, until the kitchen starts. Cancelling a cancelled order changes nothing, so a retry is safe. */
    @Transactional
    public OrderResponse cancel(Long userId, String orderNumber) {
        CustomerOrder order = lockOwn(userId, orderNumber);
        if (order.getStatus() == OrderStatus.PLACED) {
            cancellation.cancel(order, null, true, userId);
            events.publishEvent(OrderAlert.of(OrderAlert.Kind.CANCELLED, OrderMapper.toResponse(order)));
        } else if (order.getStatus() != OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "ORDER_IN_PROGRESS", order.getStatus() == OrderStatus.DELIVERED
                    ? "This order has already been delivered."
                    : "We have already started on this order, so it can no longer be cancelled here. Please call us.");
        }
        return OrderMapper.toResponse(order);
    }

    @Transactional
    public OrderResponse review(Long userId, String orderNumber, ReviewRequest request) {
        // Locked, so that a double tap cannot create two reviews
        CustomerOrder order = lockOwn(userId, orderNumber);
        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new ApiException(HttpStatus.CONFLICT, "ORDER_NOT_DELIVERED",
                    "You can rate an order once it has been delivered.");
        }
        order.review(request.rating(),
                request.comment() == null ? null : blankToNull(TextSanitizer.multiLine(request.comment())));
        reviews.flush();
        // The old words no longer stand, and the new ones need an approval
        testimonials.removeReview(order.getReview().orElseThrow().getId());
        return OrderMapper.toResponse(order);
    }

    /** Whether the customer has an order that is neither delivered nor cancelled. */
    @Transactional(readOnly = true)
    public boolean hasOpenOrders(Long userId) {
        return orders.existsByUserIdAndStatusIn(userId,
                Arrays.stream(OrderStatus.values()).filter(status -> status.next().isPresent()).toList());
    }

    /** Leaves the dishes, prices and stars, but nothing that tells who ordered. */
    @Transactional
    public void removePersonalDetails(Long userId) {
        orders.removePersonalDetails(userId, User.DELETED_NAME);
        reviews.deleteCommentsOf(userId); // first, so that nobody can approve one in between
        reviews.deleteTestimonialsOf(userId);
    }

    private CustomerOrder lockOwn(Long userId, String orderNumber) {
        return orders.findForUpdate(orderNumber).filter(order -> order.belongsTo(userId))
                .orElseThrow(() -> ApiException.notFound("This order does not exist."));
    }

    private static void requirePlaceable(QuoteResponse quote, long expectedTotalPaise) {
        if (!quote.problems().isEmpty()) {
            QuoteResponse.Problem first = quote.problems().get(0);
            throw new ApiException(HttpStatus.CONFLICT, first.code().name(), first.message());
        }
        if (quote.totalPaise() != expectedTotalPaise) {
            throw new ApiException(HttpStatus.CONFLICT, "TOTAL_CHANGED", "Prices or fees have changed. The total is now "
                    + Money.format(quote.totalPaise()) + ". Please review your cart.");
        }
    }

    private Optional<Placement> findEarlier(Long userId, String idempotencyKey) {
        return orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey)
                .map(order -> new Placement(OrderMapper.toResponse(order), false));
    }

    /** Empty when the address is unknown, or when the restaurant's own location has not been set yet. */
    private Optional<Location> locate(DeliveryAddress address) {
        GeoPoint restaurant = settings.ordering().restaurantLocation();
        return restaurant == null ? Optional.empty() : geocoder.locate(address, restaurant);
    }

    private String freeOrderNumber(Instant now) {
        String number;
        do {
            number = OrderNumbers.random(now);
        } while (orders.existsByOrderNumber(number));
        return number;
    }

    /** Sorted by dish id, with repeated dishes added together. */
    private static Map<Long, Integer> quantities(List<CartItem> items) {
        Map<Long, Integer> quantities = new TreeMap<>();
        items.forEach(item -> quantities.merge(item.dishId(), item.quantity(), Integer::sum));
        return quantities;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
