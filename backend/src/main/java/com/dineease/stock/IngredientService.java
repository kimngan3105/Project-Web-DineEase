package com.dineease.stock;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import com.dineease.common.PageResponse;
import com.dineease.common.Paging;
import com.dineease.common.SearchText;
import com.dineease.menu.RecipeUsage;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IngredientService {

    private static final Map<String, Comparator<IngredientView>> SORTS = Map.of(
            "name", Comparator.comparing(IngredientView::name, String.CASE_INSENSITIVE_ORDER),
            "stock", Comparator.comparing(IngredientView::stock),
            "reorderLevel", Comparator.comparing(IngredientView::reorderLevel),
            "usedIn", Comparator.comparingLong(IngredientView::usedIn));

    private final IngredientRepository ingredients;
    private final RecipeUsage usage;
    private final AuditService audit;

    public IngredientService(IngredientRepository ingredients, RecipeUsage usage, AuditService audit) {
        this.ingredients = ingredients;
        this.usage = usage;
        this.audit = audit;
    }

    public record IngredientRequest(
            @NotBlank(message = "Enter a name") @Size(max = 100, message = "Keep the name under 100 characters") String name,
            @NotNull(message = "Choose a unit") Unit unit,
            @DecimalMin(value = "0", message = "Stock cannot be negative") @DecimalMax(value = "999999999", message = "Stock is too large") BigDecimal stock,
            @DecimalMin(value = "0", message = "Reorder level cannot be negative") @DecimalMax(value = "999999999", message = "Reorder level is too large") BigDecimal reorderLevel) {
    }

    public record RestockRequest(
            @NotNull(message = "Enter a quantity above 0") @DecimalMin(value = "0.001", message = "Enter a quantity above 0")
            @DecimalMax(value = "999999", message = "That amount is too large for one delivery") BigDecimal quantity) {
    }

    public record IngredientView(Long id, String name, Unit unit, BigDecimal stock, BigDecimal reorderLevel, boolean active, boolean lowStock,
            long usedIn) {
    }

    @Transactional(readOnly = true)
    public List<IngredientView> all(String q, Unit unit, Boolean lowStock) {
        Map<Long, Long> used = usage.activeDishesPerIngredient();
        String pattern = q == null || q.isBlank() ? null : SearchText.normalize(q);
        return ingredients.findByActiveTrueOrderByNameAsc().stream()
                .filter(i -> pattern == null || SearchText.normalize(i.getName()).contains(pattern))
                .filter(i -> unit == null || i.getUnit() == unit)
                .filter(i -> !Boolean.TRUE.equals(lowStock) || i.isLowStock())
                .map(i -> view(i, used.getOrDefault(i.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<IngredientView> page(String q, Unit unit, Boolean lowStock, int page, int size, String sort) {
        List<IngredientView> sorted = all(q, unit, lowStock).stream().sorted(Paging.comparator(sort, SORTS, "name,asc")).toList();
        return PageResponse.slice(sorted, page, size);
    }

    @Transactional
    public IngredientView create(IngredientRequest body) {
        Ingredient ingredient = new Ingredient();
        apply(ingredient, body);
        ingredients.saveAndFlush(ingredient);
        audit.record("CREATE_INGREDIENT", "INGREDIENT", ingredient.getId());
        return view(ingredient, 0);
    }

    @Transactional
    public IngredientView update(Long id, IngredientRequest body) {
        Ingredient ingredient = find(id);
        apply(ingredient, body);
        audit.record("UPDATE_INGREDIENT", "INGREDIENT", id);
        return view(ingredient, usage.activeDishesPerIngredient().getOrDefault(id, 0L));
    }

    @Transactional
    public IngredientView restock(Long id, RestockRequest body) {
        Ingredient ingredient = ingredients.lockAll(List.of(id)).stream().filter(Ingredient::isActive).findFirst()
                .orElseThrow(() -> ApiException.notFound("Ingredient"));
        ingredient.setStock(ingredient.getStock().add(body.quantity()));
        audit.record("RESTOCK_INGREDIENT", "INGREDIENT", id, Map.of("quantity", body.quantity()));
        return view(ingredient, usage.activeDishesPerIngredient().getOrDefault(id, 0L));
    }

    @Transactional
    public void delete(Long id) {
        Ingredient ingredient = find(id);
        if (usage.activeDishesPerIngredient().getOrDefault(id, 0L) > 0) {
            throw ApiException.conflict("INGREDIENT_IN_USE", "This ingredient is used in a recipe. Remove it from those dishes first.");
        }
        ingredient.setActive(false);
        ingredient.setName(ingredient.getName() + " #deleted-" + id);
        audit.record("DELETE_INGREDIENT", "INGREDIENT", id);
    }

    private Ingredient find(Long id) {
        return ingredients.findByIdAndActiveTrue(id).orElseThrow(() -> ApiException.notFound("Ingredient"));
    }

    private void apply(Ingredient ingredient, IngredientRequest body) {
        String name = body.name().trim();
        Long id = ingredient.getId() == null ? -1L : ingredient.getId();
        if (ingredients.existsByNameIgnoreCaseAndActiveTrueAndIdNot(name, id)) {
            throw ApiException.duplicate("name", "An ingredient with this name already exists");
        }
        ingredients.findByNameIgnoreCase(name).filter(other -> !other.isActive() && !other.getId().equals(id))
                .ifPresent(other -> other.setName(other.getName() + " #deleted-" + other.getId()));
        ingredient.setName(name);
        ingredient.setUnit(body.unit());
        if (body.stock() != null) ingredient.setStock(body.stock());
        ingredient.setReorderLevel(body.reorderLevel() == null ? BigDecimal.ZERO : body.reorderLevel());
    }

    static IngredientView view(Ingredient i, long usedIn) {
        return new IngredientView(i.getId(), i.getName(), i.getUnit(), i.getStock().stripTrailingZeros(), i.getReorderLevel().stripTrailingZeros(),
                i.isActive(), i.isLowStock(), usedIn);
    }
}
