package com.dineease.order;

import com.dineease.voucher.OrderType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderView(Long id, String orderCode, Long customerId, String customerName, String customerPhone, OrderType orderType,
        Long tableId, String tableCode, OrderStatus status, PaymentMethod paymentMethod, Long voucherId, String voucherCode,
        BigDecimal subtotal, BigDecimal discount, BigDecimal vat, BigDecimal total, String note, String cancelReason, List<Item> items,
        Instant createdAt, Instant updatedAt, Instant confirmedAt, Instant paidAt, Instant cancelledAt, PaymentView payment) {

    public record Item(Long id, Long menuItemId, String name, int quantity, BigDecimal unitPrice, BigDecimal lineTotal) {
    }

    public record PaymentView(Long id, PaymentMethod method, BigDecimal amount, BigDecimal receivedAmount, BigDecimal changeAmount,
            String reference, Long cashierId, Instant paidAt) {
    }
}
