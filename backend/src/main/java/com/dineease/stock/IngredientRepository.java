package com.dineease.stock;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface IngredientRepository extends JpaRepository<Ingredient, Long> {

    List<Ingredient> findByActiveTrueOrderByNameAsc();

    Optional<Ingredient> findByIdAndActiveTrue(Long id);

    boolean existsByNameIgnoreCaseAndActiveTrueAndIdNot(String name, Long id);

    Optional<Ingredient> findByNameIgnoreCase(String name);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Ingredient i where i.id in :ids order by i.id")
    List<Ingredient> lockAll(@Param("ids") Collection<Long> ids);
}
