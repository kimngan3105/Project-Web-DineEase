package com.dineease.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;

class PagingTest {

    private static final Set<String> KEYS = Set.of("name", "price", "createdAt");

    @Test
    void readsSeveralColumnsAndSkipsUnknownOnes() {
        assertThat(Paging.parse("price,desc,bogus,asc,name", KEYS, "createdAt,desc"))
                .containsExactly(new Paging.SortKey("price", true), new Paging.SortKey("name", false));
        assertThat(Paging.parse("bogus", KEYS, "createdAt,desc")).containsExactly(new Paging.SortKey("createdAt", true));
        assertThat(Paging.parse("name,asc,price,desc,createdAt,asc,name,desc", KEYS, "name")).hasSize(3);
    }

    @Test
    void capsPageSizeAndAddsIdAsTieBreaker() {
        Pageable pageable = Paging.of(-2, 500, "price,desc;name", Map.of("price", "price", "name", "name"), "name,asc");
        assertThat(pageable.getPageNumber()).isZero();
        assertThat(pageable.getPageSize()).isEqualTo(100);
        assertThat(pageable.getSort().toString()).isEqualTo("price: DESC,name: ASC,id: ASC");
    }
}
