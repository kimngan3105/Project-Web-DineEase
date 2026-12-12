package com.dineease.dashboard;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
@Tag(name = "Dashboard")
public class DashboardController {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final List<String> STATUSES = List.of("PENDING", "CONFIRMED", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED");

    private final JdbcTemplate jdbc;

    public DashboardController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record DayRevenue(LocalDate date, BigDecimal revenue, long orders) {
    }

    public record TopItem(String name, long quantity) {
    }

    public record Summary(BigDecimal revenueToday, long ordersToday, BigDecimal revenueRange, BigDecimal averageOrderValue, long lowStockCount,
            long activeOrders, List<DayRevenue> revenueByDay, List<TopItem> topItems, Map<String, Long> ordersByStatus) {
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('MANAGER')")
    @Transactional(readOnly = true)
    @Operation(summary = "Revenue, order counts, best sellers and low stock for the last N days (1 to 31)")
    public Summary summary(@RequestParam(defaultValue = "7") int days) {
        int span = Math.max(1, Math.min(31, days));
        LocalDate today = LocalDate.now(ZONE);
        LocalDate first = today.minusDays(span - 1L);
        Instant rangeStart = first.atStartOfDay(ZONE).toInstant();
        Instant todayStart = today.atStartOfDay(ZONE).toInstant();
        Instant tomorrow = today.plusDays(1).atStartOfDay(ZONE).toInstant();

        Map<LocalDate, DayRevenue> byDay = new LinkedHashMap<>();
        for (LocalDate d = first; !d.isAfter(today); d = d.plusDays(1)) {
            byDay.put(d, new DayRevenue(d, BigDecimal.ZERO, 0));
        }
        jdbc.query("""
                select (paid_at at time zone 'Asia/Ho_Chi_Minh')::date as day, sum(total) as revenue, count(*) as orders
                from orders where status = 'PAID' and paid_at >= ? and paid_at < ? group by 1
                """, rs -> {
            LocalDate day = rs.getObject("day", LocalDate.class);
            byDay.put(day, new DayRevenue(day, rs.getBigDecimal("revenue"), rs.getLong("orders")));
        }, Timestamp.from(rangeStart), Timestamp.from(tomorrow));

        List<DayRevenue> series = new ArrayList<>(byDay.values());
        BigDecimal revenueRange = series.stream().map(DayRevenue::revenue).reduce(BigDecimal.ZERO, BigDecimal::add);
        long paidInRange = series.stream().mapToLong(DayRevenue::orders).sum();
        BigDecimal average = paidInRange == 0 ? BigDecimal.ZERO : revenueRange.divide(BigDecimal.valueOf(paidInRange), 0, RoundingMode.HALF_UP);

        List<TopItem> top = jdbc.query("""
                select i.item_name, sum(i.quantity) as qty from order_items i join orders o on o.id = i.order_id
                where o.status = 'PAID' and o.paid_at >= ? and o.paid_at < ?
                group by i.item_name order by qty desc, i.item_name limit 5
                """, (rs, n) -> new TopItem(rs.getString(1), rs.getLong(2)), Timestamp.from(rangeStart), Timestamp.from(tomorrow));

        Map<String, Long> byStatus = new LinkedHashMap<>();
        STATUSES.forEach(s -> byStatus.put(s, 0L));
        jdbc.query("select status, count(*) from orders where created_at >= ? and created_at < ? group by status",
                rs -> {
                    byStatus.put(rs.getString(1), rs.getLong(2));
                }, Timestamp.from(todayStart), Timestamp.from(tomorrow));
        long ordersToday = byStatus.values().stream().mapToLong(Long::longValue).sum();

        Long lowStock = jdbc.queryForObject("select count(*) from ingredients where is_active and stock_quantity < reorder_level", Long.class);
        Long active = jdbc.queryForObject("select count(*) from orders where status not in ('PAID', 'CANCELLED')", Long.class);

        return new Summary(byDay.get(today).revenue(), ordersToday, revenueRange, average, lowStock == null ? 0 : lowStock,
                active == null ? 0 : active, series, top, byStatus);
    }
}
