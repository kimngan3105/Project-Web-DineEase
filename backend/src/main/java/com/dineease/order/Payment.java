package com.dineease.order;

import com.dineease.common.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "payments")
public class Payment extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false)
    private Long orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentMethod method;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "received_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal receivedAmount;

    @Column(name = "change_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal changeAmount;

    @Column(length = 100)
    private String reference;

    @Column(name = "cashier_id")
    private Long cashierId;

    @Column(name = "paid_at", nullable = false)
    private Instant paidAt;

    protected Payment() {
    }

    public Payment(Long orderId, PaymentMethod method, BigDecimal amount, BigDecimal receivedAmount, String reference, Long cashierId, Instant paidAt) {
        this.orderId = orderId;
        this.method = method;
        this.amount = amount;
        this.receivedAmount = receivedAmount;
        this.changeAmount = receivedAmount.subtract(amount);
        this.reference = reference;
        this.cashierId = cashierId;
        this.paidAt = paidAt;
    }

    public Long getId() {
        return id;
    }

    public Long getOrderId() {
        return orderId;
    }

    public PaymentMethod getMethod() {
        return method;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public BigDecimal getReceivedAmount() {
        return receivedAmount;
    }

    public BigDecimal getChangeAmount() {
        return changeAmount;
    }

    public String getReference() {
        return reference;
    }

    public Long getCashierId() {
        return cashierId;
    }

    public Instant getPaidAt() {
        return paidAt;
    }
}
