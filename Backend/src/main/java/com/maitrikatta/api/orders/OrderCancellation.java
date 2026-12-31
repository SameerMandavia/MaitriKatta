package com.maitrikatta.api.orders;

import com.maitrikatta.api.menu.DishRepository;
import com.maitrikatta.api.promo.PromoCodeService;
import com.maitrikatta.api.stock.StockService;
import java.time.Clock;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** What cancelling an order undoes, whoever cancels it. The caller has locked the order and checked its status. */
@Component
class OrderCancellation {

    private final DishRepository dishes;
    private final StockService stock;
    private final PromoCodeService promoCodes;
    private final Clock clock;

    OrderCancellation(DishRepository dishes, StockService stock, PromoCodeService promoCodes, Clock clock) {
        this.dishes = dishes;
        this.stock = stock;
        this.promoCodes = promoCodes;
        this.clock = clock;
    }

    /** {@code reason} is null when customers cancel their own order. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void cancel(CustomerOrder order, String reason, boolean returnToStock, Long userId) {
        if (returnToStock) {
            returnToStock(order);
        }
        if (order.getPromoCode() != null) {
            promoCodes.release(order.getPromoCode(), order.getId());
        }
        order.cancel(reason, userId, clock.instant());
    }

    /** Locks dishes in the order of their ids, as placing an order does. Deleted dishes have no stock to fix. */
    private void returnToStock(CustomerOrder order) {
        Map<Long, Integer> quantities = new TreeMap<>();
        order.getItems().stream().map(OrderItem::toLine)
                .forEach(line -> quantities.merge(line.dishId(), line.quantity(), Integer::sum));
        quantities.forEach((dishId, quantity) -> dishes.findForUpdate(dishId)
                .ifPresent(dish -> stock.returnFromOrder(dish, quantity, order.getId())));
    }
}
