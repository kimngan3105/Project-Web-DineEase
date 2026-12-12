package com.dineease.common;

import java.util.Comparator;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public final class Paging {

    public static final int MAX_SIZE = 100;

    private Paging() {
    }

    public static Pageable of(int page, int size, String sort, Map<String, String> allowedSorts, String defaultSort) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_SIZE, Math.max(1, size));
        String[] parts = (sort == null || sort.isBlank() ? defaultSort : sort).split(",");
        String property = allowedSorts.get(parts[0]);
        if (property == null) {
            parts = defaultSort.split(",");
            property = allowedSorts.get(parts[0]);
        }
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1]) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(safePage, safeSize, Sort.by(direction, property).and(Sort.by(Sort.Direction.ASC, "id")));
    }

    public static <T> Comparator<T> comparator(String sort, Map<String, Comparator<T>> allowed, String defaultSort) {
        String[] parts = (sort == null || sort.isBlank() ? defaultSort : sort).split(",");
        Comparator<T> comparator = allowed.get(parts[0]);
        if (comparator == null) {
            parts = defaultSort.split(",");
            comparator = allowed.get(parts[0]);
        }
        return parts.length > 1 && "desc".equalsIgnoreCase(parts[1]) ? comparator.reversed() : comparator;
    }
}
