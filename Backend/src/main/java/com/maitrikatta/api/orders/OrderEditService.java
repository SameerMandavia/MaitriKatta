package com.maitrikatta.api.orders;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.delivery.DeliveryAddress;
import com.maitrikatta.api.delivery.DeliveryFee;
import com.maitrikatta.api.delivery.GeoPoint;
import com.maitrikatta.api.delivery.Geocoder;
import com.maitrikatta.api.menu.Dish;
import com.maitrikatta.api.menu.DishRepository;
import com.maitrikatta.api.payment.PaymentStatus;
import com.maitrikatta.api.promo.PromoCodeService;
import com.maitrikatta.api.settings.OrderingSettings;
import com.maitrikatta.api.settings.SettingsService;
import com.maitrikatta.api.stock.StockService;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/** Puts an order right after it was placed. The server works out every new total. */
@Service
public class OrderEditService {

    private final AdminOrderService admin;
    private final OrderRepository orders;
    private final DishRepository dishes;
    private final StockService stock;
    private final PromoCodeService promoCodes;
    private final SettingsService settings;
    private final Geocoder geocoder;
    private final AuditService audit;
    private final Clock clock;
    private final TransactionTemplate transaction;

    OrderEditService(AdminOrderService admin, OrderRepository orders, DishRepository dishes, StockService stock,
                     PromoCodeService promoCodes, SettingsService settings, Geocoder geocoder, AuditService audit,
                     Clock clock, PlatformTransactionManager transactionManager) {
        this.admin = admin;
        this.orders = orders;
        this.dishes = dishes;
        this.stock = stock;
        this.promoCodes = promoCodes;
        this.settings = settings;
        this.geocoder = geocoder;
        this.audit = audit;
        this.clock = clock;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    private record DishPlan(List<QuoteResponse.Line> lines, OrderPrices prices) {
    }

    private record Place(GeoPoint point, BigDecimal distanceKm, long deliveryFeePaise) {
    }

    @Transactional(readOnly = true)
    public OrderPrices previewDishes(String orderNumber, OrderEditRequests.DishesPreview request) {
        CustomerOrder order = orders.findByOrderNumber(orderNumber).orElseThrow(AdminOrderService::notFound);
        requireDishesCanChange(order);
        Map<Long, Integer> wanted = CartItem.quantities(request.items());
        Map<Long, Dish> found = new HashMap<>();
        dishes.findAllById(wanted.keySet()).forEach(dish -> found.put(dish.getId(), dish));
        return plan(order, wanted, found).prices();
    }

    @Transactional
    public AdminOrderResponse changeDishes(String orderNumber, OrderEditRequests.Dishes request) {
        String reason = reason(request.reason(), "Say why the dishes change.");
        CustomerOrder order = admin.lock(orderNumber);
        requireDishesCanChange(order);
        requireVersion(order, request.version());

        Map<Long, Integer> wanted = CartItem.quantities(request.items());
        Map<Long, Integer> had = order.quantities();
        if (wanted.equals(had)) {
            throw conflict("NOTHING_CHANGED", "These are the dishes that the order already has.");
        }
        // Portions that the order needs on top of what it has. Sorted by id, as placing an order locks them.
        Map<Long, Integer> extra = new TreeMap<>(wanted);
        had.forEach((id, quantity) -> extra.merge(id, -quantity, Integer::sum));
        extra.values().removeIf(change -> change == 0);
        Map<Long, Dish> locked = new HashMap<>();
        extra.keySet().forEach(id -> dishes.findForUpdate(id).ifPresent(dish -> locked.put(id, dish)));

        DishPlan plan = plan(order, wanted, locked);
        requireTotal(plan.prices(), request.expectedTotalPaise());
        String before = describe(order);
        extra.forEach((id, change) -> {
            if (change > 0) {
                stock.takeForChangedOrder(locked.get(id), change, order.getId());
            } else if (request.returnToStock() && locked.containsKey(id)) { // deleted dishes have no stock
                stock.returnFromChangedOrder(locked.get(id), -change, order.getId());
            }
        });
        order.changeDishes(plan.lines(), plan.prices(), reason, clock.instant());
        if (order.getPromoCode() != null) {
            promoCodes.changeDiscount(order.getId(), plan.prices().discountPaise());
        }
        audit.record(AuditAction.ORDER_DISHES_CHANGED, "Order", orderNumber, before, describe(order) + ". " + reason);
        return admin.saved(order);
    }

    public OrderPrices previewPlace(String orderNumber, OrderEditRequests.PlacePreview request) {
        Place place = locate(request.place());
        return transaction.execute(tx -> {
            CustomerOrder order = orders.findByOrderNumber(orderNumber).orElseThrow(AdminOrderService::notFound);
            requireOpen(order);
            requireCashDue(order);
            return prices(order, place);
        });
    }

    public AdminOrderResponse changeDelivery(String orderNumber, OrderEditRequests.Delivery request) {
        String name = TextSanitizer.singleLine(request.name());
        String phone = PhoneNumbers.normalize(request.phone()).orElseThrow(() -> ApiException.validation(
                Map.of("phone", "Enter a valid 10-digit Indian mobile number.")));
        String text = request.address() == null ? "" : TextSanitizer.singleLine(request.address());
        if (name.isEmpty()) {
            throw ApiException.validation(Map.of("name", "Enter the name."));
        }
        if (request.place() == null && text.isEmpty()) {
            throw ApiException.validation(Map.of("address", "Enter the address."));
        }
        // Looked up before the transaction, so that a slow map service never holds database locks
        Place place = request.place() == null ? null : locate(request.place());
        return transaction.execute(tx -> {
            CustomerOrder order = admin.lock(orderNumber);
            requireOpen(order);
            requireVersion(order, request.version());
            String address = place == null ? text : request.place().singleLine();
            List<String> changed = new ArrayList<>(); // what it was stays out of the log
            if (!order.getCustomerName().equals(name)) {
                changed.add("name");
            }
            if (!order.getCustomerPhone().equals(phone)) {
                changed.add("phone number");
            }
            if (!order.getDeliveryAddress().equals(address)) {
                changed.add("address");
            }
            String fee = "";
            if (place != null) {
                requireCashDue(order);
                OrderPrices prices = prices(order, place);
                requireTotal(prices, request.expectedTotalPaise());
                fee = ", delivery fee " + Money.format(order.getDeliveryFeePaise()) + " to "
                        + Money.format(prices.deliveryFeePaise());
                order.moveTo(place.point(), prices);
            }
            if (!changed.isEmpty()) {
                order.changeContact(name, phone, address);
                audit.record(AuditAction.ORDER_DELIVERY_CHANGED, "Order", orderNumber, null,
                        "Changed: " + String.join(", ", changed) + fee);
            }
            return admin.saved(order);
        });
    }

    @Transactional
    public AdminOrderResponse giveMoneyOff(String orderNumber, OrderEditRequests.MoneyOff request) {
        long amount = request.amountPaise();
        String reason = amount == 0 ? null : reason(request.reason(), "Say why the customer gets money off.");
        CustomerOrder order = admin.lock(orderNumber);
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw conflict("ORDER_STATUS_CHANGED", "This order is cancelled, so there is nothing to pay.");
        }
        requireCashDue(order);
        requireVersion(order, request.version());
        long most = order.getTotalPaise() + order.getMoneyOffPaise();
        if (amount > most) {
            throw ApiException.validation(Map.of("amountPaise",
                    "The customer pays " + Money.format(most) + ", so you cannot take off more."));
        }
        String before = Money.format(order.getMoneyOffPaise());
        order.giveMoneyOff(amount, reason);
        audit.record(AuditAction.ORDER_MONEY_OFF_CHANGED, "Order", orderNumber, before,
                Money.format(amount) + (reason == null ? "" : ". " + reason));
        return admin.saved(order);
    }

    /** One step back. What the customer's page then shows is as if the step never happened; the audit log keeps it. */
    @Transactional
    public AdminOrderResponse undo(String orderNumber, OrderEditRequests.Undo request) {
        CustomerOrder order = admin.lock(orderNumber);
        OrderStatus from = order.getStatus();
        if (from != request.status()) {
            throw conflict("ORDER_STATUS_CHANGED", "This order is now " + from.label() + ". Check it again.");
        }
        OrderStatus to = from.previous().orElseThrow(() -> conflict("ORDER_STATUS_CHANGED",
                "There is no step to undo: this order is " + from.label() + "."));
        requireCashDue(order);
        if (order.getReview().isPresent()) {
            throw conflict("ORDER_REVIEWED", "The customer has already rated this order, so it was delivered.");
        }
        order.undoLastStep(to);
        audit.record(AuditAction.ORDER_STEP_UNDONE, "Order", orderNumber, from.name(), to.name());
        return admin.saved(order);
    }

    @Transactional
    public AdminOrderResponse addNote(String orderNumber, OrderEditRequests.Note request, Long adminId) {
        String text = TextSanitizer.multiLine(request.text());
        if (text.isEmpty()) {
            throw ApiException.validation(Map.of("text", "Write something first."));
        }
        CustomerOrder order = admin.lock(orderNumber);
        order.addNote(text, adminId, clock.instant());
        audit.record(AuditAction.ORDER_NOTE_ADDED, "Order", orderNumber, null, null);
        return admin.saved(order);
    }

    /** Dishes that the order already has keep the price that the customer agreed to. */
    private DishPlan plan(CustomerOrder order, Map<Long, Integer> wanted, Map<Long, Dish> found) {
        Map<Long, QuoteResponse.Line> had = order.getItems().stream().map(OrderItem::toLine)
                .collect(Collectors.toMap(QuoteResponse.Line::dishId, line -> line));
        List<QuoteResponse.Line> lines = new ArrayList<>();
        wanted.forEach((id, quantity) -> {
            QuoteResponse.Line old = had.get(id);
            int extra = quantity - (old == null ? 0 : old.quantity());
            Dish dish = found.get(id);
            if (extra > 0) {
                requireAvailable(dish, old, extra);
            }
            String name = old == null ? dish.getName() : old.name();
            long price = old == null ? dish.getPricePaise() : old.unitPricePaise();
            lines.add(new QuoteResponse.Line(id, name, old == null ? dish.isVeg() : old.veg(), price, quantity,
                    Math.multiplyExact(price, (long) quantity)));
        });
        long subtotal = lines.stream().mapToLong(QuoteResponse.Line::lineTotalPaise).sum();
        long discount = order.getPromoCode() == null ? 0 : promoCodes.discountAfterChange(order.getPromoCode(),
                order.getSubtotalPaise(), order.getDiscountPaise(), subtotal);
        return new DishPlan(lines, OrderPrices.of(subtotal, discount, order.getMoneyOffPaise(),
                order.getDistanceKm(), order.getDeliveryFeePaise(), order.getGstRate()));
    }

    private static void requireAvailable(Dish dish, QuoteResponse.Line old, int extra) {
        // A dish that left the menu cannot be added, also not to an order that has it
        if (dish == null || !dish.isOnMenu()) {
            throw conflict("DISH_UNAVAILABLE",
                    (old != null ? old.name() : dish != null ? dish.getName() : "This dish") + " is no longer on the menu.");
        }
        if (dish.getStockQuantity() < extra) {
            throw conflict("INSUFFICIENT_STOCK", dish.getStockQuantity() == 0
                    ? "There is no more " + dish.getName() + " in stock."
                    : "Only " + dish.getStockQuantity() + " more of " + dish.getName() + " in stock.");
        }
    }

    private Place locate(DeliveryAddress address) {
        OrderingSettings now = settings.ordering();
        GeoPoint restaurant = now.restaurantLocation();
        if (restaurant == null) {
            throw conflict("ORDERING_NOT_SET_UP", "Set the place of the restaurant in the settings first.");
        }
        GeoPoint point = geocoder.locate(address, restaurant).orElseThrow(() -> conflict("ADDRESS_NOT_FOUND",
                "This address was not found on the map. Check the street and area, or add a well-known landmark."))
                .point();
        BigDecimal distance = restaurant.distanceKmTo(point);
        if (distance.compareTo(now.maxDeliveryRadiusKm()) > 0) {
            throw conflict("OUT_OF_RANGE", "This address is " + distance.toPlainString() + " km away. You deliver up to "
                    + now.maxDeliveryRadiusKm().stripTrailingZeros().toPlainString() + " km.");
        }
        return new Place(point, distance,
                DeliveryFee.calculate(distance, now.freeDeliveryRadiusKm(), now.deliveryFeePerKmPaise()));
    }

    private static OrderPrices prices(CustomerOrder order, Place place) {
        return OrderPrices.of(order.getSubtotalPaise(), order.getDiscountPaise(), order.getMoneyOffPaise(),
                place.distanceKm(), place.deliveryFeePaise(), order.getGstRate());
    }

    private static void requireDishesCanChange(CustomerOrder order) {
        if (order.getStatus() != OrderStatus.PLACED && order.getStatus() != OrderStatus.PREPARING) {
            throw conflict("ORDER_STATUS_CHANGED", "This order is " + order.getStatus().label()
                    + ", so its dishes can no longer change.");
        }
    }

    private static void requireOpen(CustomerOrder order) {
        if (order.getStatus().next().isEmpty()) {
            throw conflict("ORDER_STATUS_CHANGED", "This order is already " + order.getStatus().label() + ".");
        }
    }

    private static void requireCashDue(CustomerOrder order) {
        if (order.cashPayment().getStatus() == PaymentStatus.COLLECTED) {
            throw conflict("CASH_COLLECTED", "Cash was collected for this order. Mark it as not collected first.");
        }
    }

    private static void requireVersion(CustomerOrder order, long version) {
        if (order.getVersion() != version) {
            throw conflict("ORDER_CHANGED", "This order was changed in the meantime. Close this and open it again.");
        }
    }

    private static void requireTotal(OrderPrices prices, Long expected) {
        if (!Objects.equals(prices.totalPaise(), expected)) {
            throw conflict("TOTAL_CHANGED", "Prices or fees have changed. The total is now "
                    + Money.format(prices.totalPaise()) + ". Close this and open it again.");
        }
    }

    private static String reason(String entered, String missing) {
        String reason = entered == null ? "" : TextSanitizer.singleLine(entered);
        if (reason.isEmpty()) {
            throw ApiException.validation(Map.of("reason", missing));
        }
        return reason;
    }

    private static String describe(CustomerOrder order) {
        return order.getItems().stream().map(OrderItem::toLine).map(line -> line.quantity() + " × " + line.name())
                .collect(Collectors.joining(", ")) + " (" + Money.format(order.getTotalPaise()) + ")";
    }

    private static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message);
    }
}
