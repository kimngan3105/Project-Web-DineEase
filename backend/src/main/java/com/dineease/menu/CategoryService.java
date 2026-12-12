package com.dineease.menu;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private final CategoryRepository categories;
    private final MenuItemRepository items;
    private final AuditService audit;

    public CategoryService(CategoryRepository categories, MenuItemRepository items, AuditService audit) {
        this.categories = categories;
        this.items = items;
        this.audit = audit;
    }

    public record CategoryRequest(
            @NotBlank(message = "Enter a name") @Size(max = 100, message = "Keep the name under 100 characters") String name,
            @Size(max = 1000, message = "Keep the description under 1000 characters") String description,
            @Min(value = 0, message = "Use 0 or more") @Max(value = 9999, message = "Use a smaller number") Integer sortOrder,
            Boolean active) {
    }

    public record CategoryView(Long id, String name, String description, int sortOrder, boolean active, long itemCount) {
    }

    @Transactional(readOnly = true)
    public List<CategoryView> list(boolean includeInactive) {
        Map<Long, Long> counts = counts();
        List<Category> found = includeInactive ? categories.findAllByOrderBySortOrderAscNameAsc() : categories.findByActiveTrueOrderBySortOrderAscNameAsc();
        return found.stream().map(c -> view(c, counts.getOrDefault(c.getId(), 0L))).toList();
    }

    @Transactional
    public CategoryView create(CategoryRequest body) {
        Category category = new Category();
        category.setSortOrder(body.sortOrder() != null ? body.sortOrder() : (int) categories.count() + 1);
        apply(category, body);
        categories.saveAndFlush(category);
        audit.record("CREATE_CATEGORY", "CATEGORY", category.getId());
        return view(category, 0);
    }

    @Transactional
    public CategoryView update(Long id, CategoryRequest body) {
        Category category = categories.findById(id).orElseThrow(() -> ApiException.notFound("Category"));
        if (body.sortOrder() != null) category.setSortOrder(body.sortOrder());
        if (Boolean.FALSE.equals(body.active()) && category.isActive() && items.countByCategoryIdAndActiveTrue(id) > 0) {
            throw ApiException.conflict("CATEGORY_IN_USE", "Move or remove the dishes in this category first.");
        }
        if (body.active() != null) category.setActive(body.active());
        apply(category, body);
        audit.record("UPDATE_CATEGORY", "CATEGORY", id);
        return view(category, items.countByCategoryIdAndActiveTrue(id));
    }

    @Transactional
    public void delete(Long id) {
        Category category = categories.findById(id).orElseThrow(() -> ApiException.notFound("Category"));
        if (items.countByCategoryIdAndActiveTrue(id) > 0) {
            throw ApiException.conflict("CATEGORY_IN_USE", "Move or remove the dishes in this category first.");
        }
        category.setActive(false);
        audit.record("DELETE_CATEGORY", "CATEGORY", id);
    }

    private void apply(Category category, CategoryRequest body) {
        String name = body.name().trim();
        categories.findByNameIgnoreCase(name).filter(other -> !other.getId().equals(category.getId())).ifPresent(other -> {
            throw ApiException.duplicate("name", "A category with this name already exists");
        });
        category.setName(name);
        category.setDescription(body.description() == null || body.description().isBlank() ? null : body.description().trim());
    }

    private Map<Long, Long> counts() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : items.countActivePerCategory()) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private static CategoryView view(Category c, long itemCount) {
        return new CategoryView(c.getId(), c.getName(), c.getDescription() == null ? "" : c.getDescription(), c.getSortOrder(), c.isActive(), itemCount);
    }
}
