package com.maitrikatta.api.orders;

/** Something the restaurant did that the customer should hear about. Published within the transaction that does it. */
public record OrderUpdate(Kind kind, String orderNumber, String phone) {

    public enum Kind {
        ON_ITS_WAY, CANCELLED
    }

    /** The phone number must not end up in a log. */
    @Override
    public String toString() {
        return "OrderUpdate[" + kind + ", " + orderNumber + "]";
    }
}
