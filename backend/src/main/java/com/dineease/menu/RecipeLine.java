package com.dineease.menu;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;

@Embeddable
public class RecipeLine {

    @Column(name = "ingredient_id", nullable = false)
    private Long ingredientId;

    @Column(nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity;

    protected RecipeLine() {
    }

    public RecipeLine(Long ingredientId, BigDecimal quantity) {
        this.ingredientId = ingredientId;
        this.quantity = quantity;
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }
}
