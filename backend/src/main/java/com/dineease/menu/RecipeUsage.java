package com.dineease.menu;

import java.util.HashMap;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class RecipeUsage {

    private final MenuItemRepository items;

    public RecipeUsage(MenuItemRepository items) {
        this.items = items;
    }

    @Transactional(readOnly = true)
    public Map<Long, Long> activeDishesPerIngredient() {
        Map<Long, Long> used = new HashMap<>();
        for (MenuItem item : items.findByActive(true)) {
            item.getRecipe().stream().map(RecipeLine::getIngredientId).distinct().forEach(id -> used.merge(id, 1L, Long::sum));
        }
        return used;
    }
}
