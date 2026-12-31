package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/reviews")
@Tag(name = "Admin: reviews")
public class AdminReviewController {

    private final AdminReviewService reviews;

    public AdminReviewController(AdminReviewService reviews) {
        this.reviews = reviews;
    }

    @GetMapping
    PageResponse<AdminReviewResponse> list(@RequestParam(required = false) ReviewStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return reviews.search(status, pageable);
    }

    @GetMapping("/summary")
    ReviewSummary summary() {
        return reviews.summary();
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setStatus(@PathVariable Long id, @Valid @RequestBody ReviewStatusRequest body) {
        reviews.setStatus(id, body);
    }
}
