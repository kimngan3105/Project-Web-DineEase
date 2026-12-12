package com.dineease.order;

import com.dineease.common.ApiException;
import com.dineease.menu.MenuItem;
import com.dineease.menu.MenuItemRepository;
import com.dineease.menu.RecipeLine;
import com.dineease.stock.Ingredient;
import com.dineease.stock.IngredientRepository;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;

@Component
public class StockLedger {

    private final IngredientRepository ingredients;
    private final MenuItemRepository menuItems;

    public StockLedger(IngredientRepository ingredients, MenuItemRepository menuItems) {
        this.ingredients = ingredients;
        this.menuItems = menuItems;
    }

    public void take(Map<MenuItem, Integer> lines) {
        Map<Long, BigDecimal> need = need(lines);
        if (need.isEmpty()) return;
        Map<Long, Ingredient> locked = ingredients.lockAll(need.keySet()).stream()
                .collect(Collectors.toMap(Ingredient::getId, Function.identity()));
        for (Map.Entry<MenuItem, Integer> line : lines.entrySet()) {
            for (RecipeLine recipe : line.getKey().getRecipe()) {
                Ingredient ingredient = locked.get(recipe.getIngredientId());
                if (ingredient == null || !ingredient.has(need.get(recipe.getIngredientId()))) {
                    throw new ApiException(HttpStatus.CONFLICT, "OUT_OF_STOCK", "Not enough ingredients left for " + line.getValue() + " × "
                            + line.getKey().getName() + ". Please lower the quantity.");
                }
            }
        }
        need.forEach((id, amount) -> {
            Ingredient ingredient = locked.get(id);
            ingredient.setStock(ingredient.getStock().subtract(amount));
        });
    }

    public void giveBack(Order order) {
        List<Long> ids = order.getItems().stream().map(OrderItem::getMenuItemId).toList();
        Map<Long, MenuItem> items = menuItems.findAllById(ids).stream().collect(Collectors.toMap(MenuItem::getId, Function.identity()));
        Map<MenuItem, Integer> lines = new LinkedHashMap<>();
        for (OrderItem item : order.getItems()) {
            MenuItem menuItem = items.get(item.getMenuItemId());
            if (menuItem != null) lines.merge(menuItem, item.getQuantity(), Integer::sum);
        }
        Map<Long, BigDecimal> back = need(lines);
        if (back.isEmpty()) return;
        for (Ingredient ingredient : ingredients.lockAll(back.keySet())) {
            ingredient.setStock(ingredient.getStock().add(back.get(ingredient.getId())));
        }
    }

    private static Map<Long, BigDecimal> need(Map<MenuItem, Integer> lines) {
        Map<Long, BigDecimal> need = new HashMap<>();
        lines.forEach((item, quantity) -> item.getRecipe().forEach(recipe -> need.merge(recipe.getIngredientId(),
                recipe.getQuantity().multiply(BigDecimal.valueOf(quantity)), BigDecimal::add)));
        return need;
    }
}
