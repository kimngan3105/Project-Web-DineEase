package com.dineease.order;

import com.dineease.voucher.OrderType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public final class OrderRequests {

    private OrderRequests() {
    }

    public record Line(@NotNull(message = "Choose a dish") Long menuItemId,
            @NotNull(message = "Enter a quantity") @Min(value = 1, message = "At least 1") @Max(value = 50, message = "At most 50 per dish") Integer quantity) {
    }

    public record Create(
            @NotNull(message = "Choose dine-in or takeaway") OrderType orderType,
            Long tableId,
            @NotEmpty(message = "Your order has no dishes") @Size(max = 30, message = "At most 30 different dishes") List<@Valid Line> items,
            @Size(max = 30, message = "Codes are at most 30 characters") String voucherCode,
            PaymentMethod paymentMethod,
            @Size(max = 500, message = "Keep the note under 500 characters") String note) {
    }

    public record ChangeStatus(@NotNull(message = "Choose a status") OrderStatus status,
            @Size(max = 255, message = "Keep the reason under 255 characters") String reason) {
    }

    public record Pay(PaymentMethod method,
            @DecimalMin(value = "0", message = "Cannot be negative") BigDecimal receivedAmount,
            @Size(max = 100, message = "Keep the reference under 100 characters") String reference) {
    }

    public record ValidateVoucher(@NotNull(message = "Enter a code") String code,
            @NotNull(message = "Missing order subtotal") @DecimalMin(value = "0", message = "Cannot be negative") BigDecimal subtotal,
            OrderType orderType) {
    }
}
