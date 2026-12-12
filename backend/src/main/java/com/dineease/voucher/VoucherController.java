package com.dineease.voucher;

import com.dineease.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/vouchers")
@Tag(name = "Vouchers")
public class VoucherController {

    private final VoucherService service;

    public VoucherController(VoucherService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Promo codes customers can see: running now or starting soon")
    public List<VoucherService.VoucherView> list() {
        return service.publicList();
    }

    @GetMapping("/manage")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Search every promo code with its status and how often it was used")
    public PageResponse<VoucherService.VoucherView> manage(@RequestParam(required = false) String q,
            @RequestParam(required = false) VoucherStatus status, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size, @RequestParam(required = false) String sort) {
        return service.manage(q, status, page, size, sort);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Create a promo code")
    public VoucherService.VoucherView create(@Valid @RequestBody VoucherService.VoucherRequest body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Change a promo code")
    public VoucherService.VoucherView update(@PathVariable Long id, @Valid @RequestBody VoucherService.VoucherRequest body) {
        return service.update(id, body);
    }
}
