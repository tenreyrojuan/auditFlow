package com.auditflow.shared.application;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import static org.assertj.core.api.Assertions.assertThat;

class PageRequestsTest {

    @Test
    void clampsPageAndSizeWithinAllowedBounds() {
        Pageable low = PageRequests.of(-5, 0);
        assertThat(low.getPageNumber()).isEqualTo(0);
        assertThat(low.getPageSize()).isEqualTo(1);

        Pageable high = PageRequests.of(3, 500);
        assertThat(high.getPageNumber()).isEqualTo(3);
        assertThat(high.getPageSize()).isEqualTo(PageRequests.MAX_SIZE);
    }

    @Test
    void preservesExplicitSort() {
        Sort sort = Sort.by(Sort.Direction.DESC, "createdAt");
        Pageable pageable = PageRequests.of(1, 20, sort);

        assertThat(pageable.getPageNumber()).isEqualTo(1);
        assertThat(pageable.getPageSize()).isEqualTo(20);
        assertThat(pageable.getSort()).isEqualTo(sort);
    }
}
