package com.dineease.order;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    List<Order> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<Order> findByStatusInOrderByCreatedAtAsc(Collection<OrderStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> lock(@Param("id") Long id);

    @Query("select o.id from Order o where o.status = com.dineease.order.OrderStatus.PENDING and o.createdAt < :before")
    List<Long> findStalePending(@Param("before") Instant before);

    @Query("select count(o) > 0 from Order o where o.tableId = :tableId and o.id <> :orderId and o.status not in "
            + "(com.dineease.order.OrderStatus.PAID, com.dineease.order.OrderStatus.CANCELLED)")
    boolean tableStillUsed(@Param("tableId") Long tableId, @Param("orderId") Long orderId);

    @Query("select count(o) > 0 from Order o where o.tableId = :tableId and o.customerId = :customerId and o.status not in "
            + "(com.dineease.order.OrderStatus.PAID, com.dineease.order.OrderStatus.CANCELLED)")
    boolean customerHasOpenOrderAt(@Param("tableId") Long tableId, @Param("customerId") Long customerId);

    @Query("select count(o) from Order o where o.voucherId = :voucherId and o.status <> com.dineease.order.OrderStatus.CANCELLED")
    long countVoucherUses(@Param("voucherId") Long voucherId);

    @Query("select count(o) from Order o where o.voucherId = :voucherId and o.customerId = :customerId "
            + "and o.status <> com.dineease.order.OrderStatus.CANCELLED")
    long countVoucherUsesBy(@Param("voucherId") Long voucherId, @Param("customerId") Long customerId);

    boolean existsByCustomerIdAndStatusNot(Long customerId, OrderStatus status);
}
