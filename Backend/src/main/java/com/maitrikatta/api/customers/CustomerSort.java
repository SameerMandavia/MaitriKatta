package com.maitrikatta.api.customers;

public enum CustomerSort {
    LATEST_ORDER("last_order_at DESC, u.id DESC"),
    MOST_SPENT("spent_paise DESC, u.id DESC"),
    NEWEST("u.id DESC");

    private final String sql;

    CustomerSort(String sql) {
        this.sql = sql;
    }

    String sql() {
        return sql;
    }
}
