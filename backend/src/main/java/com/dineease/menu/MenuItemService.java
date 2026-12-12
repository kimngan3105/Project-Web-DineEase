package com.dineease.menu;

import com.dineease.audit.AuditService;
import com.dineease.auth.CurrentUser;
import com.dineease.common.ApiException;
import com.dineease.common.PageResponse;
import com.dineease.common.Paging;
import com.dineease.common.SearchText;
import com.dineease.stock.Ingredient;
import com.dineease.stock.IngredientRepository;
import com.dineease.stock.Unit;
import com.dineease.user.RoleName;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MenuItemService {

    private static final Map<String, Comparator<MenuItemView>> SORTS = Map.of(
            "name", Comparator.comparing(MenuItemView::name, String.CASE_INSENSITIVE_ORDER),
            "categoryName", Comparator.comparing(MenuItemView::categoryName, String.CASE_INSENSITIVE_ORDER),
            "price", Comparator.comparing(MenuItemView::price));

    private final MenuItemRepository items;
    private final CategoryRepository categories;
    private final IngredientRepository ingredients;
    private final AuditService audit;

    public MenuItemService(MenuItemRepository items, CategoryRepository categories, IngredientRepository ingredients, AuditService audit) {
        this.items = items;
        this.categories = categories;
        this.ingredients = ingredients;
        this.audit = audit;
    }

    public record RecipeRequest(@NotNull(message = "Choose an ingredient") Long ingredientId,
            @NotNull(message = "Enter an amount") @DecimalMin(value = "0.001", message = "Use an amount above 0")
            @DecimalMax(value = "9999", message = "That amount is too large") BigDecimal quantity) {
    }

    public record MenuItemRequest(
            @NotBlank(message = "Enter a name") @Size(max = 150, message = "Keep the name under 150 characters") String name,
            @Size(max = 150, message = "Keep the Vietnamese name under 150 characters") String nameVi,
            @NotNull(message = "Choose a category") Long categoryId,
            @NotNull(message = "Enter a price") @DecimalMin(value = "0", message = "Price cannot be negative")
            @DecimalMax(value = "100000000", message = "That price is too high") BigDecimal price,
            @Size(max = 2000, message = "Keep the description under 2000 characters") String description,
            @Size(max = 255, message = "Keep the link under 255 characters")
            @Pattern(regexp = "^$|^(/uploads/|https://).*", message = "Use an uploaded image or an https link") String imageUrl,
            Boolean available,
            @Size(max = 30, message = "A recipe can have at most 30 ingredients") List<@Valid RecipeRequest> recipe) {
    }

    public record AvailabilityRequest(@NotNull(message = "Choose on or off") Boolean available) {
    }

    public record RecipeView(Long ingredientId, String ingredientName, Unit unit, BigDecimal quantity) {
    }

    public record MenuItemView(Long id, Long categoryId, String categoryName, String name, String nameVi, String description, BigDecimal price,
            String imageUrl, boolean available, boolean manuallyAvailable, boolean active, List<RecipeView> recipe) {
    }

    public record ManageFilter(String q, Long categoryId, BigDecimal minPrice, BigDecimal maxPrice, Boolean available, boolean deleted) {
    }

    @Transactional(readOnly = true)
    public List<MenuItemView> publicMenu(String q, Long categoryId) {
        Context context = context();
        Set<Long> openCategories = context.categories.values().stream().filter(Category::isActive).map(Category::getId).collect(Collectors.toSet());
        String pattern = blank(q) ? null : SearchText.normalize(q);
        return items.findByActive(true).stream()
                .filter(m -> openCategories.contains(m.getCategoryId()))
                .filter(m -> categoryId == null || m.getCategoryId().equals(categoryId))
                .filter(m -> pattern == null || SearchText.normalize(m.getName() + " " + nz(m.getNameVi()) + " " + nz(m.getDescription())).contains(pattern))
                .map(context::view)
                .sorted(Comparator.comparing((MenuItemView v) -> context.categories.get(v.categoryId()).getSortOrder())
                        .thenComparing(MenuItemView::id))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<MenuItemView> manage(ManageFilter f, int page, int size, String sort) {
        Context context = context();
        String pattern = blank(f.q()) ? null : SearchText.normalize(f.q());
        List<MenuItemView> sorted = items.findByActive(!f.deleted()).stream()
                .filter(m -> f.categoryId() == null || m.getCategoryId().equals(f.categoryId()))
                .filter(m -> pattern == null || SearchText.normalize(m.getName() + " " + nz(m.getNameVi())).contains(pattern))
                .filter(m -> f.minPrice() == null || m.getPrice().compareTo(f.minPrice()) >= 0)
                .filter(m -> f.maxPrice() == null || m.getPrice().compareTo(f.maxPrice()) <= 0)
                .map(context::view)
                .filter(v -> f.available() == null || v.available() == f.available())
                .sorted(Paging.comparator(sort, SORTS, "name,asc"))
                .toList();
        return PageResponse.slice(sorted, page, size);
    }

    @Transactional(readOnly = true)
    public MenuItemView get(Long id) {
        MenuItem item = items.findById(id).orElseThrow(() -> ApiException.notFound("Dish"));
        if (!item.isActive() && !CurrentUser.is(RoleName.MANAGER)) {
            throw ApiException.notFound("Dish");
        }
        return context().view(item);
    }

    @Transactional
    public MenuItemView create(MenuItemRequest body) {
        MenuItem item = new MenuItem();
        apply(item, body);
        items.saveAndFlush(item);
        audit.record("CREATE_MENU_ITEM", "MENU_ITEM", item.getId());
        return context().view(item);
    }

    @Transactional
    public MenuItemView update(Long id, MenuItemRequest body) {
        MenuItem item = items.findById(id).orElseThrow(() -> ApiException.notFound("Dish"));
        apply(item, body);
        items.saveAndFlush(item);
        audit.record("UPDATE_MENU_ITEM", "MENU_ITEM", id);
        return context().view(item);
    }

    @Transactional
    public MenuItemView setAvailable(Long id, boolean available) {
        MenuItem item = items.findById(id).filter(MenuItem::isActive).orElseThrow(() -> ApiException.notFound("Dish"));
        item.setAvailable(available);
        audit.record("UPDATE_MENU_ITEM", "MENU_ITEM", id, Map.of("available", available));
        return context().view(item);
    }

    @Transactional
    public void delete(Long id) {
        MenuItem item = items.findById(id).filter(MenuItem::isActive).orElseThrow(() -> ApiException.notFound("Dish"));
        item.setActive(false);
        audit.record("DELETE_MENU_ITEM", "MENU_ITEM", id);
    }

    @Transactional
    public MenuItemView restore(Long id) {
        MenuItem item = items.findById(id).orElseThrow(() -> ApiException.notFound("Dish"));
        Category category = categories.findById(item.getCategoryId()).orElseThrow(() -> ApiException.notFound("Category"));
        if (!category.isActive()) {
            throw ApiException.conflict("CATEGORY_HIDDEN", "Show the " + category.getName() + " category again before restoring this dish.");
        }
        item.setActive(true);
        audit.record("RESTORE_MENU_ITEM", "MENU_ITEM", id);
        return context().view(item);
    }

    private void apply(MenuItem item, MenuItemRequest body) {
        String name = body.name().trim();
        items.findByNameIgnoreCase(name).filter(other -> !other.getId().equals(item.getId())).ifPresent(other -> {
            throw ApiException.duplicate("name", "A dish with this name already exists");
        });
        Category category = categories.findById(body.categoryId()).orElseThrow(() -> ApiException.invalidField("categoryId", "Choose a category"));
        if (!category.isActive() && !category.getId().equals(item.getCategoryId())) {
            throw ApiException.invalidField("categoryId", "This category is hidden");
        }
        List<RecipeRequest> lines = body.recipe() == null ? List.of() : body.recipe();
        Set<Long> seen = new HashSet<>();
        for (RecipeRequest line : lines) {
            if (!seen.add(line.ingredientId())) {
                throw ApiException.invalidField("recipe", "Each ingredient can appear only once");
            }
        }
        Map<Long, Ingredient> found = ingredients.findAllById(seen).stream().collect(Collectors.toMap(Ingredient::getId, Function.identity()));
        for (Long ingredientId : seen) {
            Ingredient ingredient = found.get(ingredientId);
            if (ingredient == null || !ingredient.isActive()) {
                throw ApiException.invalidField("recipe", "One of the ingredients no longer exists");
            }
        }
        item.setName(name);
        item.setNameVi(blank(body.nameVi()) ? null : body.nameVi().trim());
        item.setCategoryId(category.getId());
        item.setPrice(body.price());
        item.setDescription(blank(body.description()) ? null : body.description().trim());
        item.setImageUrl(blank(body.imageUrl()) ? null : body.imageUrl().trim());
        item.setAvailable(body.available() == null || body.available());
        item.getRecipe().clear();
        lines.forEach(line -> item.getRecipe().add(new RecipeLine(line.ingredientId(), line.quantity())));
    }

    private Context context() {
        return new Context(categories.findAll().stream().collect(Collectors.toMap(Category::getId, Function.identity())),
                ingredients.findAll().stream().collect(Collectors.toMap(Ingredient::getId, Function.identity())));
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static String nz(String value) {
        return value == null ? "" : value;
    }

    private record Context(Map<Long, Category> categories, Map<Long, Ingredient> ingredients) {

        MenuItemView view(MenuItem m) {
            boolean inStock = m.getRecipe().stream().allMatch(line -> {
                Ingredient ingredient = ingredients.get(line.getIngredientId());
                return ingredient != null && ingredient.has(line.getQuantity());
            });
            Category category = categories.get(m.getCategoryId());
            List<RecipeView> recipe = m.getRecipe().stream().map(line -> {
                Ingredient ingredient = ingredients.get(line.getIngredientId());
                return new RecipeView(line.getIngredientId(), ingredient == null ? null : ingredient.getName(),
                        ingredient == null ? null : ingredient.getUnit(), line.getQuantity().stripTrailingZeros());
            }).toList();
            return new MenuItemView(m.getId(), m.getCategoryId(), category == null ? "" : category.getName(), m.getName(), m.getNameVi(),
                    m.getDescription() == null ? "" : m.getDescription(), m.getPrice(), m.getImageUrl(), m.isAvailable() && inStock,
                    m.isAvailable(), m.isActive(), recipe);
        }
    }
}
