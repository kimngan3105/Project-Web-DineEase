package com.dineease.order;

import com.dineease.user.RoleName;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum OrderStatus {
    PENDING, CONFIRMED, PREPARING, READY, SERVED, PAID, CANCELLED;

    private static final Map<OrderStatus, Map<OrderStatus, Set<RoleName>>> TRANSITIONS = Map.of(
            PENDING, Map.of(CONFIRMED, EnumSet.of(RoleName.CASHIER, RoleName.MANAGER),
                    CANCELLED, EnumSet.of(RoleName.CUSTOMER, RoleName.CASHIER, RoleName.MANAGER)),
            CONFIRMED, Map.of(PREPARING, EnumSet.of(RoleName.COOK, RoleName.MANAGER),
                    CANCELLED, EnumSet.of(RoleName.CASHIER, RoleName.MANAGER)),
            PREPARING, Map.of(READY, EnumSet.of(RoleName.COOK, RoleName.MANAGER)),
            READY, Map.of(SERVED, EnumSet.of(RoleName.CASHIER, RoleName.MANAGER)));

    public boolean canMoveTo(OrderStatus next) {
        return TRANSITIONS.getOrDefault(this, Map.of()).containsKey(next);
    }

    public boolean allows(OrderStatus next, RoleName role) {
        return TRANSITIONS.getOrDefault(this, Map.of()).getOrDefault(next, Set.of()).contains(role);
    }

    public boolean isOpen() {
        return this != PAID && this != CANCELLED;
    }
}
