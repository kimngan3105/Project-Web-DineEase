package com.dineease.order;

import com.dineease.audit.AuditService;
import com.dineease.auth.AuthUser;
import com.dineease.auth.CurrentUser;
import com.dineease.common.ApiException;
import com.dineease.common.PageResponse;
import com.dineease.common.Paging;
import com.dineease.common.SearchText;
import com.dineease.menu.Category;
import com.dineease.menu.CategoryRepository;
import com.dineease.menu.MenuItem;
import com.dineease.menu.MenuItemRepository;
import com.dineease.table.DiningTable;
import com.dineease.table.DiningTableRepository;
import com.dineease.table.TableStatus;
import com.dineease.user.RoleName;
import com.dineease.user.User;
import com.dineease.voucher.OrderType;
import com.dineease.voucher.Voucher;
import com.dineease.voucher.VoucherRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final BigDecimal VAT_RATE = new BigDecimal("0.10");
    public static final Duration PENDING_LIMIT = Duration.ofMinutes(30);

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final DateTimeFormatter CODE_DAY = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZONE);
    private static final Map<String, String> SORTS = Map.of("createdAt", "createdAt", "orderCode", "orderCode", "total", "total", "status",
            "status");
    private static final Set<OrderStatus> KITCHEN = EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.READY);

    private final OrderRepository orders;
    private final PaymentRepository payments;
    private final MenuItemRepository menuItems;
    private final CategoryRepository categories;
    private final DiningTableRepository tables;
    private final VoucherRepository vouchers;
    private final VoucherRules voucherRules;
    private final StockLedger stock;
    private final OrderViews views;
    private final OrderEvents events;
    private final AuditService audit;

    public OrderService(OrderRepository orders, PaymentRepository payments, MenuItemRepository menuItems, CategoryRepository categories,
            DiningTableRepository tables, VoucherRepository vouchers, VoucherRules voucherRules, StockLedger stock, OrderViews views,
            OrderEvents events, AuditService audit) {
        this.orders = orders;
        this.payments = payments;
        this.menuItems = menuItems;
        this.categories = categories;
        this.tables = tables;
        this.vouchers = vouchers;
        this.voucherRules = voucherRules;
        this.stock = stock;
        this.views = views;
        this.events = events;
        this.audit = audit;
    }

    public record Filter(String q, String status, OrderType orderType, PaymentMethod paymentMethod, LocalDate from, LocalDate to) {
    }

    public record VoucherQuote(String code, String title, BigDecimal discount) {
    }

    @Transactional
    public OrderView create(OrderRequests.Create body) {
        AuthUser user = CurrentUser.get();
        Map<Long, Integer> wanted = new LinkedHashMap<>();
        body.items().forEach(line -> wanted.merge(line.menuItemId(), line.quantity(), Integer::sum));
        if (wanted.values().stream().anyMatch(q -> q > 50)) {
            throw ApiException.invalidField("items", "At most 50 of the same dish per order");
        }

        Map<Long, MenuItem> found = menuItems.findAllById(wanted.keySet()).stream().collect(Collectors.toMap(MenuItem::getId, Function.identity()));
        Map<Long, Category> sections = categories.findAll().stream().collect(Collectors.toMap(Category::getId, Function.identity()));
        Map<MenuItem, Integer> lines = new LinkedHashMap<>();
        for (Map.Entry<Long, Integer> line : wanted.entrySet()) {
            MenuItem item = found.get(line.getKey());
            Category category = item == null ? null : sections.get(item.getCategoryId());
            if (item == null || !item.isActive() || !item.isAvailable() || category == null || !category.isActive()) {
                throw new ApiException(HttpStatus.CONFLICT, "ITEM_UNAVAILABLE", (item == null ? "A dish" : item.getName()) + " is no longer available.");
            }
            lines.put(item, line.getValue());
        }

        Long tableId = null;
        if (body.orderType() == OrderType.DINE_IN) {
            if (body.tableId() == null) throw ApiException.invalidField("tableId", "Please choose a table");
            DiningTable table = tables.lock(body.tableId()).filter(DiningTable::isActive)
                    .orElseThrow(() -> ApiException.invalidField("tableId", "This table does not exist"));
            boolean mine = orders.customerHasOpenOrderAt(table.getId(), user.getId());
            if (table.getStatus() != TableStatus.AVAILABLE && !mine) {
                throw new ApiException(HttpStatus.CONFLICT, "TABLE_TAKEN", "Table " + table.getCode() + " is taken. Please choose another table.");
            }
            table.setStatus(TableStatus.OCCUPIED);
            tableId = table.getId();
        }

        BigDecimal subtotal = lines.entrySet().stream().map(e -> e.getKey().getPrice().multiply(BigDecimal.valueOf(e.getValue())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Voucher voucher = null;
        BigDecimal discount = BigDecimal.ZERO;
        if (body.voucherCode() != null && !body.voucherCode().isBlank()) {
            voucher = vouchers.lockByCode(body.voucherCode().trim().toUpperCase()).orElse(null);
            voucherRules.check(voucher, subtotal, body.orderType(), user.getId());
            discount = voucher.discountFor(subtotal);
        }
        BigDecimal vat = subtotal.subtract(discount).multiply(VAT_RATE).setScale(0, RoundingMode.HALF_UP).setScale(2);

        stock.take(lines);

        Order order = new Order();
        order.setOrderCode("TMP-" + UUID.randomUUID().toString().substring(0, 20));
        order.setCustomerId(user.getId());
        order.setOrderType(body.orderType());
        order.setTableId(tableId);
        order.setPaymentMethod(body.paymentMethod() == null ? PaymentMethod.CASH : body.paymentMethod());
        order.setVoucherId(voucher == null ? null : voucher.getId());
        order.setAmounts(subtotal.setScale(2), discount, vat);
        order.setNote(body.note() == null || body.note().isBlank() ? null : body.note().trim());
        lines.forEach((item, quantity) -> order.getItems().add(new OrderItem(order, item.getId(), item.getName(), quantity, item.getPrice())));
        orders.saveAndFlush(order);
        order.setOrderCode("DE-" + CODE_DAY.format(order.getCreatedAt()) + "-" + String.format("%04d", order.getId()));
        orders.flush();

        events.publish(order, "CREATED");
        audit.record("CREATE_ORDER", "ORDER", order.getId(), Map.of("total", order.getTotal(), "items", lines.size()));
        log.info("order {} placed by user {} total {}", order.getOrderCode(), user.getId(), order.getTotal());
        return views.of(order);
    }

    @Transactional(readOnly = true)
    public VoucherQuote quote(OrderRequests.ValidateVoucher body) {
        Voucher voucher = vouchers.findByCode(body.code().trim().toUpperCase()).orElse(null);
        Long customerId = CurrentUser.find().map(AuthUser::getId).orElse(null);
        OrderType type = body.orderType() == null ? OrderType.TAKEAWAY : body.orderType();
        voucherRules.check(voucher, body.subtotal(), type, customerId);
        return new VoucherQuote(voucher.getCode(), voucher.getTitle(), voucher.discountFor(body.subtotal()));
    }

    @Transactional(readOnly = true)
    public List<OrderView> mine(String scope) {
        Long me = CurrentUser.id();
        return views.of(orders.findByCustomerIdOrderByCreatedAtDesc(me).stream()
                .filter(o -> scope == null || scope.isBlank() || ("active".equals(scope) == o.getStatus().isOpen()))
                .toList());
    }

    @Transactional(readOnly = true)
    public List<OrderView> kitchen() {
        return views.of(orders.findByStatusInOrderByCreatedAtAsc(KITCHEN));
    }

    @Transactional(readOnly = true)
    public OrderView get(Long id) {
        Order order = orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
        AuthUser user = CurrentUser.get();
        if (user.getRole() == RoleName.CUSTOMER && !order.getCustomerId().equals(user.getId())) {
            throw ApiException.notFound("Order");
        }
        return views.of(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderView> search(Filter f, int page, int size, String sort) {
        Specification<Order> spec = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (f.status() != null && !f.status().isBlank()) {
                List<OrderStatus> statuses = Arrays.stream(f.status().split(",")).map(String::trim).filter(s -> !s.isEmpty()).map(s -> {
                    try {
                        return OrderStatus.valueOf(s);
                    } catch (IllegalArgumentException ex) {
                        throw ApiException.badRequest("BAD_STATUS", "Unknown order status: " + s);
                    }
                }).toList();
                if (!statuses.isEmpty()) where.add(root.get("status").in(statuses));
            }
            if (f.orderType() != null) where.add(cb.equal(root.get("orderType"), f.orderType()));
            if (f.paymentMethod() != null) where.add(cb.equal(root.get("paymentMethod"), f.paymentMethod()));
            if (f.from() != null) where.add(cb.greaterThanOrEqualTo(root.get("createdAt"), f.from().atStartOfDay(ZONE).toInstant()));
            if (f.to() != null) where.add(cb.lessThan(root.get("createdAt"), f.to().plusDays(1).atStartOfDay(ZONE).toInstant()));
            if (f.q() != null && !f.q().isBlank()) {
                String pattern = SearchText.pattern(f.q());
                Subquery<Long> customers = query.subquery(Long.class);
                var user = customers.from(User.class);
                customers.select(user.get("id")).where(cb.like(SearchText.of(cb, user.get("fullName")), pattern));
                Subquery<Long> seats = query.subquery(Long.class);
                var table = seats.from(DiningTable.class);
                seats.select(table.get("id")).where(cb.like(cb.lower(table.get("code")), "%" + f.q().trim().toLowerCase() + "%"));
                where.add(cb.or(cb.like(cb.lower(root.get("orderCode")), "%" + f.q().trim().toLowerCase() + "%"),
                        root.get("customerId").in(customers), root.get("tableId").in(seats)));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
        Page<Order> found = orders.findAll(spec, Paging.of(page, size, sort, SORTS, "createdAt,desc"));
        List<OrderView> content = views.of(found.getContent());
        return new PageResponse<>(content, found.getNumber(), found.getSize(), found.getTotalElements(), Math.max(1, found.getTotalPages()));
    }

    @Transactional
    public OrderView changeStatus(Long id, OrderRequests.ChangeStatus body) {
        AuthUser user = CurrentUser.get();
        Order order = orders.lock(id).orElseThrow(() -> ApiException.notFound("Order"));
        if (user.getRole() == RoleName.CUSTOMER && !order.getCustomerId().equals(user.getId())) {
            throw ApiException.notFound("Order");
        }
        OrderStatus next = body.status();
        if (!order.getStatus().canMoveTo(next)) {
            throw ApiException.conflict("INVALID_TRANSITION", "An order that is " + order.getStatus().name().toLowerCase() + " cannot move to "
                    + next.name().toLowerCase() + ".");
        }
        if (!order.getStatus().allows(next, user.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Your role cannot make this change.");
        }
        OrderStatus previous = order.getStatus();
        order.setStatus(next);
        Instant now = Instant.now();
        if (next == OrderStatus.CONFIRMED) order.setConfirmedAt(now);
        if (next == OrderStatus.CANCELLED) {
            String reason = body.reason() == null || body.reason().isBlank()
                    ? (user.getRole() == RoleName.CUSTOMER ? "Cancelled by customer" : "Cancelled by staff") : body.reason().trim();
            cancel(order, reason, now);
        }
        orders.flush();
        events.publish(order, "STATUS");
        audit.record("UPDATE_ORDER_STATUS", "ORDER", id, Map.of("from", previous.name(), "to", next.name()));
        return views.of(order);
    }

    @Transactional
    public OrderView pay(Long id, OrderRequests.Pay body) {
        AuthUser user = CurrentUser.get();
        Order order = orders.lock(id).orElseThrow(() -> ApiException.notFound("Order"));
        if (order.getStatus() != OrderStatus.SERVED) {
            throw ApiException.conflict("INVALID_TRANSITION", "Only served orders can be paid.");
        }
        PaymentMethod method = body.method() == null ? order.getPaymentMethod() : body.method();
        BigDecimal received = method == PaymentMethod.CASH ? body.receivedAmount() : order.getTotal();
        if (received == null || received.compareTo(order.getTotal()) < 0) {
            throw ApiException.invalidField("receivedAmount", "Amount received is less than the total");
        }
        Instant now = Instant.now();
        payments.save(new Payment(order.getId(), method, order.getTotal(), received.setScale(2, RoundingMode.HALF_UP),
                body.reference() == null || body.reference().isBlank() ? null : body.reference().trim(), user.getId(), now));
        order.setStatus(OrderStatus.PAID);
        order.setPaymentMethod(method);
        order.setPaidAt(now);
        releaseTable(order);
        orders.flush();
        events.publish(order, "PAID");
        audit.record("RECORD_PAYMENT", "ORDER", id, Map.of("method", method.name(), "amount", order.getTotal()));
        log.info("order {} paid by {} via {}", order.getOrderCode(), user.getId(), method);
        return views.of(order);
    }

    @Transactional
    public int expireStalePending() {
        List<Long> stale = orders.findStalePending(Instant.now().minus(PENDING_LIMIT));
        int cancelled = 0;
        for (Long id : stale) {
            Order order = orders.lock(id).orElse(null);
            if (order == null || order.getStatus() != OrderStatus.PENDING) continue;
            cancel(order, "Not confirmed within 30 minutes", Instant.now());
            events.publish(order, "EXPIRED");
            audit.record(null, "AUTO_CANCEL_ORDER", "ORDER", id, null);
            cancelled++;
        }
        if (cancelled > 0) log.info("auto-cancelled {} pending orders", cancelled);
        return cancelled;
    }

    private void cancel(Order order, String reason, Instant now) {
        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelledAt(now);
        order.setCancelReason(reason.length() > 255 ? reason.substring(0, 255) : reason);
        stock.giveBack(order);
        releaseTable(order);
    }

    private void releaseTable(Order order) {
        if (order.getTableId() == null) return;
        if (orders.tableStillUsed(order.getTableId(), order.getId())) return;
        tables.lock(order.getTableId()).filter(t -> t.getStatus() == TableStatus.OCCUPIED).ifPresent(t -> t.setStatus(TableStatus.AVAILABLE));
    }
}
