package com.maitrikatta.api.orders;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.content.TestimonialService;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminReviewService {

    private final ReviewRepository reviews;
    private final TestimonialService testimonials;
    private final AuditService audit;

    AdminReviewService(ReviewRepository reviews, TestimonialService testimonials, AuditService audit) {
        this.reviews = reviews;
        this.testimonials = testimonials;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminReviewResponse> search(ReviewStatus status, Pageable pageable) {
        return PageResponse.of(reviews.search(status, SafeSort.restrict(pageable, Set.of("id", "rating", "updatedAt"))),
                review -> new AdminReviewResponse(review.getId(), review.getOrder().getOrderNumber(),
                        review.getOrder().getCustomerName(), review.getRating(), review.getComment(),
                        review.getStatus(), review.getUpdatedAt()));
    }

    @Transactional(readOnly = true)
    public ReviewSummary summary() {
        return reviews.summarize();
    }

    /** Approving puts the words on the landing page under the customer's first name. Hiding takes them off. */
    @Transactional
    public void setStatus(Long id, ReviewStatusRequest request) {
        Review review = reviews.findForUpdate(id)
                .orElseThrow(() -> ApiException.notFound("This review does not exist."));
        ReviewStatus before = review.getStatus();
        if (before == request.status()) {
            return;
        }
        switch (request.status()) {
            case PENDING -> throw ApiException.validation(Map.of("status", "Approve or hide the review."));
            case APPROVED -> {
                if (review.getComment() == null) {
                    throw new ApiException(HttpStatus.CONFLICT, "NOTHING_TO_SHOW", "This review has no words to show.");
                }
                // Nothing may be published that the admin has not read
                if (!review.getUpdatedAt().equals(request.updatedAt())) {
                    throw new ApiException(HttpStatus.CONFLICT, "REVIEW_CHANGED",
                            "The customer has changed this review. Please read it again.");
                }
                testimonials.showReview(id, firstName(review.getOrder().getCustomerName()), review.getComment(),
                        review.getRating());
            }
            case HIDDEN -> testimonials.removeReview(id);
        }
        review.setStatus(request.status());
        // Without the words, because the log outlives a deleted account
        audit.record(AuditAction.REVIEW_STATUS_CHANGED, "Review", id, before.name(), request.status().name());
    }

    private static String firstName(String name) {
        return name.strip().split("\\s+")[0];
    }
}
