package com.dineease.order;

import com.dineease.common.PageResponse;
import com.dineease.voucher.OrderType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.dineease.auth.CurrentUser;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Orders")
public class OrderController {

    private final OrderService service;
    private final OrderEvents events;

    public OrderController(OrderService service, OrderEvents events) {
        this.service = service;
        this.events = events;
    }

    @GetMapping(value = "/orders/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Live order changes as server-sent events; staff get every order, guests only their own")
    public SseEmitter stream(HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-cache");
        response.setHeader("X-Accel-Buffering", "no");
        return events.subscribe(CurrentUser.get());
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Place an order; stock is taken from the recipes and VAT 10% is added")
    public OrderView create(@Valid @RequestBody OrderRequests.Create body) {
        return service.create(body);
    }

    @GetMapping("/orders/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "The signed-in guest's orders; scope=active or scope=past")
    public List<OrderView> mine(@RequestParam(required = false) String scope) {
        return service.mine(scope);
    }

    @GetMapping("/orders/kitchen")
    @PreAuthorize("hasAnyRole('COOK', 'CASHIER')")
    @Operation(summary = "Orders the kitchen is working on, oldest first")
    public List<OrderView> kitchen() {
        return service.kitchen();
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('COOK', 'CASHIER')")
    @Operation(summary = "Search orders; status accepts a comma separated list")
    public PageResponse<OrderView> search(@RequestParam(required = false) String q, @RequestParam(required = false) String status,
            @RequestParam(required = false) OrderType orderType, @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String sort) {
        return service.search(new OrderService.Filter(q, status, orderType, paymentMethod, from, to), page, size, sort);
    }

    @GetMapping("/orders/{id}")
    @Operation(summary = "One order; guests only see their own")
    public OrderView get(@PathVariable Long id) {
        return service.get(id);
    }

    @PatchMapping("/orders/{id}/status")
    @Operation(summary = "Move an order to the next status; who may do what depends on the role")
    public OrderView changeStatus(@PathVariable Long id, @Valid @RequestBody OrderRequests.ChangeStatus body) {
        return service.changeStatus(id, body);
    }

    @PostMapping("/orders/{id}/payment")
    @PreAuthorize("hasRole('CASHIER')")
    @Operation(summary = "Record the payment of a served order")
    public OrderView pay(@PathVariable Long id, @Valid @RequestBody OrderRequests.Pay body) {
        return service.pay(id, body);
    }

    @PostMapping("/vouchers/validate")
    @Operation(summary = "Check a promo code against a cart and return the discount")
    public OrderService.VoucherQuote validate(@Valid @RequestBody OrderRequests.ValidateVoucher body) {
        return service.quote(body);
    }
}
