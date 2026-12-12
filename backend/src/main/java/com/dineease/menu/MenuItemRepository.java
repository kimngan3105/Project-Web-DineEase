package com.dineease.menu;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    List<MenuItem> findByActive(boolean active);

    Optional<MenuItem> findByNameIgnoreCase(String name);

    long countByCategoryIdAndActiveTrue(Long categoryId);

    @Query("select m.categoryId, count(m) from MenuItem m where m.active = true group by m.categoryId")
    List<Object[]> countActivePerCategory();
}
