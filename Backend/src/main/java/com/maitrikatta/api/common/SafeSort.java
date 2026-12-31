package com.maitrikatta.api.common;

import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;

public final class SafeSort {

    private SafeSort() {
    }

    /**
     * Allows sorting by the given fields only, so clients cannot probe hidden columns. Ties are broken
     * by id; without that, rows with equal values could repeat or go missing between pages.
     */
    public static Pageable restrict(Pageable pageable, Set<String> allowedFields) {
        for (Sort.Order order : pageable.getSort()) {
            if (!allowedFields.contains(order.getProperty())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_REQUEST", "Unknown sort field.");
            }
        }
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                pageable.getSort().and(Sort.by("id")));
    }
}
