package com.auditflow.shared.application;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Objects;

/**
 * Factory Method centralizing defensive pagination clamping across all modules.
 */
public final class PageRequests {

    public static final int MIN_PAGE = 0;
    public static final int MIN_SIZE = 1;
    public static final int MAX_SIZE = 100;

    private PageRequests() {
    }

    public static Pageable of(int page, int size) {
        return PageRequest.of(clampPage(page), clampSize(size));
    }

    public static Pageable of(int page, int size, Sort sort) {
        Objects.requireNonNull(sort, "Sort specification is required.");
        return PageRequest.of(clampPage(page), clampSize(size), sort);
    }

    private static int clampPage(int page) {
        return Math.max(page, MIN_PAGE);
    }

    private static int clampSize(int size) {
        return Math.min(Math.max(size, MIN_SIZE), MAX_SIZE);
    }
}
