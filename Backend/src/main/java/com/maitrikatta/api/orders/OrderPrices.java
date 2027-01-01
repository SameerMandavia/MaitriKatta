package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.Money;
import java.math.BigDecimal;

/**
 * What an order costs after staff changed it. Money off comes off the total, after tax, and never makes
 * it negative.
 */
public record OrderPrices(long subtotalPaise, long discountPaise, long moneyOffPaise, BigDecimal distanceKm,
                          long deliveryFeePaise, long gstPaise, long totalPaise) {

    static OrderPrices of(long subtotal, long discount, long moneyOff, BigDecimal distanceKm, long deliveryFee,
                          BigDecimal gstRate) {
        long gst = Money.percentOf(subtotal - discount, gstRate);
        long beforeMoneyOff = subtotal - discount + gst + deliveryFee;
        long off = Math.min(moneyOff, beforeMoneyOff);
        return new OrderPrices(subtotal, discount, off, distanceKm, deliveryFee, gst, beforeMoneyOff - off);
    }
}
