package com.dineease.menu;

import com.dineease.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/menu-items")
@Tag(name = "Menu")
public class MenuItemController {

    private final MenuItemService service;

    public MenuItemController(MenuItemService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "The public menu: dishes in visible categories, with live availability")
    public List<MenuItemService.MenuItemView> menu(@RequestParam(required = false) String q, @RequestParam(required = false) Long categoryId) {
        return service.publicMenu(q, categoryId);
    }

    @GetMapping("/manage")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Search dishes with filters, sorting and paging; status=DELETED lists removed dishes")
    public PageResponse<MenuItemService.MenuItemView> manage(@RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId, @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice, @RequestParam(required = false) Boolean available,
            @RequestParam(required = false) String status, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size, @RequestParam(required = false) String sort) {
        return service.manage(new MenuItemService.ManageFilter(q, categoryId, minPrice, maxPrice, available, "DELETED".equals(status)), page,
                size, sort);
    }

    @GetMapping("/{id}")
    @Operation(summary = "One dish")
    public MenuItemService.MenuItemView get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Add a dish with its recipe")
    public MenuItemService.MenuItemView create(@Valid @RequestBody MenuItemService.MenuItemRequest body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Change a dish and its recipe")
    public MenuItemService.MenuItemView update(@PathVariable Long id, @Valid @RequestBody MenuItemService.MenuItemRequest body) {
        return service.update(id, body);
    }

    @PatchMapping("/{id}/availability")
    @PreAuthorize("hasRole('COOK')")
    @Operation(summary = "Turn a dish on or off for today")
    public MenuItemService.MenuItemView availability(@PathVariable Long id, @Valid @RequestBody MenuItemService.AvailabilityRequest body) {
        return service.setAvailable(id, body.available());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Remove a dish from the menu (it can be restored)")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @PatchMapping("/{id}/restore")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Bring a removed dish back")
    public MenuItemService.MenuItemView restore(@PathVariable Long id) {
        return service.restore(id);
    }
}
