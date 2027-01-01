package com.maitrikatta.api.orders;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    private Long dishId;
    private String dishName;
    private boolean veg;
    private long unitPricePaise;
    private int quantity;
    private long lineTotalPaise;

    protected OrderItem() {
    }

    OrderItem(CustomerOrder order, QuoteResponse.Line line) {
        this.order = order;
        this.dishId = line.dishId();
        this.dishName = line.name();
        this.veg = line.veg();
        this.unitPricePaise = line.unitPricePaise();
        this.quantity = line.quantity();
        this.lineTotalPaise = line.lineTotalPaise();
    }

    Long getDishId() {
        return dishId;
    }

    /** At the price that the customer agreed to. */
    void setQuantity(int quantity) {
        this.quantity = quantity;
        this.lineTotalPaise = Math.multiplyExact(unitPricePaise, (long) quantity);
    }

    QuoteResponse.Line toLine() {
        return new QuoteResponse.Line(dishId, dishName, veg, unitPricePaise, quantity, lineTotalPaise);
    }
}
