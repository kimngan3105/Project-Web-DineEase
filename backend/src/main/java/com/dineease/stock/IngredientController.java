package com.dineease.stock;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/v1/ingredients")
@Tag(name = "Stock")
public class IngredientController {

    private final IngredientService service;

    public IngredientController(IngredientService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasRole('COOK')")
    @Operation(summary = "List ingredients; all=true returns the full list without paging")
    public Object list(@RequestParam(required = false) String q, @RequestParam(required = false) Unit unit,
            @RequestParam(required = false) Boolean lowStock, @RequestParam(defaultValue = "false") boolean all,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size, @RequestParam(required = false) String sort) {
        return all ? service.all(q, unit, lowStock) : service.page(q, unit, lowStock, page, size, sort);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Add an ingredient")
    public IngredientService.IngredientView create(@Valid @RequestBody IngredientService.IngredientRequest body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Change an ingredient")
    public IngredientService.IngredientView update(@PathVariable Long id, @Valid @RequestBody IngredientService.IngredientRequest body) {
        return service.update(id, body);
    }

    @PostMapping("/{id}/restock")
    @PreAuthorize("hasRole('COOK')")
    @Operation(summary = "Record a delivery and add it to the stock")
    public IngredientService.IngredientView restock(@PathVariable Long id, @Valid @RequestBody IngredientService.RestockRequest body) {
        return service.restock(id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Remove an ingredient that no dish uses")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
