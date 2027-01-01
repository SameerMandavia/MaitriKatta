package com.maitrikatta.api.user;

/** ADMIN is the owner, and the only one who decides about staff. What each role may do is in SecurityConfig. */
public enum RoleName {
    CUSTOMER, ADMIN, MANAGER, KITCHEN, DELIVERY;

    public boolean isStaff() {
        return this != CUSTOMER;
    }
}
