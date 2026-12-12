package com.dineease.order;

import com.dineease.common.ApiException;
import com.dineease.voucher.OrderType;
import com.dineease.voucher.Voucher;
import com.dineease.voucher.VoucherStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class VoucherRules {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    private final OrderRepository orders;

    public VoucherRules(OrderRepository orders) {
        this.orders = orders;
    }

    public void check(Voucher v, BigDecimal subtotal, OrderType orderType, Long customerId) {
        if (v == null || !v.isActive()) {
            throw fail("VOUCHER_NOT_FOUND", "This code does not exist or is no longer available.");
        }
        VoucherStatus status = v.statusAt(Instant.now());
        if (status == VoucherStatus.UPCOMING) throw fail("VOUCHER_NOT_STARTED", "This code starts on " + DAY.format(v.getValidFrom()) + ".");
        if (status == VoucherStatus.EXPIRED) throw fail("VOUCHER_EXPIRED", "This code has expired.");
        if (subtotal.compareTo(v.getMinSubtotal()) < 0) {
            throw fail("VOUCHER_MIN_SUBTOTAL", "This code needs an order of at least " + String.format(Locale.US, "%,d", v.getMinSubtotal().longValue())
                    + " VND.");
        }
        if (v.getOrderType() != null && v.getOrderType() != orderType) {
            throw fail("VOUCHER_ORDER_TYPE", v.getOrderType() == OrderType.TAKEAWAY ? "This code is for takeaway orders only."
                    : "This code is for dine-in orders only.");
        }
        if (v.getUsageLimit() != null && orders.countVoucherUses(v.getId()) >= v.getUsageLimit()) {
            throw fail("VOUCHER_USED_UP", "This code has been fully used.");
        }
        if (customerId != null) {
            if (v.isFirstOrderOnly() && orders.existsByCustomerIdAndStatusNot(customerId, OrderStatus.CANCELLED)) {
                throw fail("VOUCHER_FIRST_ORDER", "This code is for your first order only.");
            }
            if (v.getPerUserLimit() != null && orders.countVoucherUsesBy(v.getId(), customerId) >= v.getPerUserLimit()) {
                throw fail("VOUCHER_LIMIT_REACHED", "You have already used this code.");
            }
        }
    }

    private static ApiException fail(String code, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, code, message);
    }
}
