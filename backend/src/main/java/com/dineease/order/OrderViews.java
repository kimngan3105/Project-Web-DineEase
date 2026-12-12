package com.dineease.order;

import com.dineease.table.DiningTable;
import com.dineease.table.DiningTableRepository;
import com.dineease.user.User;
import com.dineease.user.UserRepository;
import com.dineease.voucher.Voucher;
import com.dineease.voucher.VoucherRepository;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class OrderViews {

    private final UserRepository users;
    private final DiningTableRepository tables;
    private final VoucherRepository vouchers;
    private final PaymentRepository payments;

    public OrderViews(UserRepository users, DiningTableRepository tables, VoucherRepository vouchers, PaymentRepository payments) {
        this.users = users;
        this.tables = tables;
        this.vouchers = vouchers;
        this.payments = payments;
    }

    public OrderView of(Order order) {
        return of(List.of(order)).get(0);
    }

    public List<OrderView> of(Collection<Order> orders) {
        if (orders.isEmpty()) return List.of();
        Map<Long, User> people = users.findAllById(ids(orders, Order::getCustomerId)).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        Map<Long, DiningTable> seats = tables.findAllById(ids(orders, Order::getTableId)).stream()
                .collect(Collectors.toMap(DiningTable::getId, Function.identity()));
        Map<Long, Voucher> codes = vouchers.findAllById(ids(orders, Order::getVoucherId)).stream()
                .collect(Collectors.toMap(Voucher::getId, Function.identity()));
        List<Long> paidIds = orders.stream().filter(o -> o.getStatus() == OrderStatus.PAID).map(Order::getId).toList();
        Map<Long, Payment> paid = paidIds.isEmpty() ? Map.of()
                : payments.findByOrderIdIn(paidIds).stream().collect(Collectors.toMap(Payment::getOrderId, Function.identity()));
        return orders.stream().map(o -> {
            User customer = people.get(o.getCustomerId());
            DiningTable table = o.getTableId() == null ? null : seats.get(o.getTableId());
            Voucher voucher = o.getVoucherId() == null ? null : codes.get(o.getVoucherId());
            Payment payment = paid.get(o.getId());
            List<OrderView.Item> items = o.getItems().stream()
                    .map(i -> new OrderView.Item(i.getId(), i.getMenuItemId(), i.getName(), i.getQuantity(), i.getUnitPrice(), i.getLineTotal()))
                    .toList();
            OrderView.PaymentView paymentView = payment == null ? null
                    : new OrderView.PaymentView(payment.getId(), payment.getMethod(), payment.getAmount(), payment.getReceivedAmount(),
                            payment.getChangeAmount(), payment.getReference(), payment.getCashierId(), payment.getPaidAt());
            return new OrderView(o.getId(), o.getOrderCode(), o.getCustomerId(), customer == null ? null : customer.getFullName(),
                    customer == null ? null : customer.getPhone(), o.getOrderType(), o.getTableId(), table == null ? null : table.getCode(),
                    o.getStatus(), o.getPaymentMethod(), o.getVoucherId(), voucher == null ? null : voucher.getCode(), o.getSubtotal(),
                    o.getDiscount(), o.getVat(), o.getTotal(), o.getNote() == null ? "" : o.getNote(), o.getCancelReason(), items,
                    o.getCreatedAt(), o.getUpdatedAt(), o.getConfirmedAt(), o.getPaidAt(), o.getCancelledAt(), paymentView);
        }).toList();
    }

    private static List<Long> ids(Collection<Order> orders, Function<Order, Long> field) {
        return orders.stream().map(field).filter(Objects::nonNull).distinct().toList();
    }
}
