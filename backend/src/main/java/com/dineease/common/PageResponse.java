package com.dineease.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> mapper) {
        return new PageResponse<>(page.getContent().stream().map(mapper).toList(), page.getNumber(), page.getSize(),
                page.getTotalElements(), Math.max(1, page.getTotalPages()));
    }

    public static <T> PageResponse<T> slice(List<T> sorted, int page, int size) {
        int safeSize = Math.min(Paging.MAX_SIZE, Math.max(1, size));
        int safePage = Math.max(0, page);
        int from = Math.min(sorted.size(), safePage * safeSize);
        int to = Math.min(sorted.size(), from + safeSize);
        int pages = Math.max(1, (sorted.size() + safeSize - 1) / safeSize);
        return new PageResponse<>(List.copyOf(sorted.subList(from, to)), safePage, safeSize, sorted.size(), pages);
    }
}
