package com.dineease.user;

public enum RoleName {
    CUSTOMER,
    COOK,
    CASHIER,
    MANAGER;

    public static final String[] STAFF = { "COOK", "CASHIER", "MANAGER" };

    public short id() {
        return (short) (ordinal() + 1);
    }

    public static RoleName fromId(Number id) {
        return id == null ? CUSTOMER : values()[id.intValue() - 1];
    }
}
