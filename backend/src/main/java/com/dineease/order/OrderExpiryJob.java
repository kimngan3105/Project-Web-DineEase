package com.dineease.order;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class OrderExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(OrderExpiryJob.class);

    private final OrderService orders;

    public OrderExpiryJob(OrderService orders) {
        this.orders = orders;
    }

    @Scheduled(fixedDelayString = "${dineease.orders.expiry-check-ms:60000}", initialDelayString = "${dineease.orders.expiry-check-ms:60000}")
    public void cancelStalePendingOrders() {
        try {
            orders.expireStalePending();
        } catch (RuntimeException ex) {
            log.error("could not auto-cancel pending orders", ex);
        }
    }
}
