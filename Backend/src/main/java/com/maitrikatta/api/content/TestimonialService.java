package com.maitrikatta.api.content;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.TextSanitizer;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** What admins do with the quotes on the landing page. {@link ContentService} shows them to visitors. */
@Service
public class TestimonialService {

    private final TestimonialRepository testimonials;
    private final ContentMapper mapper;
    private final AuditService audit;

    TestimonialService(TestimonialRepository testimonials, ContentMapper mapper, AuditService audit) {
        this.testimonials = testimonials;
        this.mapper = mapper;
        this.audit = audit;
    }

    /** In the order visitors see them, with the hidden ones in their place. */
    @Transactional(readOnly = true)
    public List<AdminTestimonialResponse> list() {
        return testimonials.findAllByOrderByDisplayOrderAscIdAsc().stream().map(mapper::toAdminResponse).toList();
    }

    /** A new quote goes first. */
    @Transactional
    public AdminTestimonialResponse create(TestimonialRequest request) {
        Testimonial testimonial = new Testimonial(null, testimonials.firstDisplayOrder() - 1);
        apply(testimonial, request);
        testimonials.save(testimonial);
        audit.record(AuditAction.TESTIMONIAL_CREATED, "Testimonial", testimonial.getId(), null, describe(testimonial));
        return mapper.toAdminResponse(testimonial);
    }

    @Transactional
    public AdminTestimonialResponse update(Long id, TestimonialRequest request) {
        Testimonial testimonial = findTypedIn(id);
        String before = describe(testimonial);
        apply(testimonial, request);
        String after = describe(testimonial);
        if (!before.equals(after)) {
            audit.record(AuditAction.TESTIMONIAL_UPDATED, "Testimonial", id, before, after);
        }
        return mapper.toAdminResponse(testimonial);
    }

    @Transactional
    public void delete(Long id) {
        Testimonial testimonial = findTypedIn(id);
        audit.record(AuditAction.TESTIMONIAL_DELETED, "Testimonial", id, describe(testimonial), null);
        testimonials.delete(testimonial);
    }

    @Transactional
    public List<AdminTestimonialResponse> reorder(List<Long> ids) {
        List<Testimonial> all = testimonials.findAllByOrderByDisplayOrderAscIdAsc();
        List<Long> before = all.stream().map(Testimonial::getId).toList();
        if (ids.size() != before.size() || !new HashSet<>(ids).equals(new HashSet<>(before))) {
            throw new ApiException(HttpStatus.CONFLICT, "LIST_CHANGED",
                    "The list has changed in the meantime. Please try again.");
        }
        Map<Long, Testimonial> byId = all.stream().collect(Collectors.toMap(Testimonial::getId, Function.identity()));
        for (int i = 0; i < ids.size(); i++) {
            byId.get(ids.get(i)).setDisplayOrder(i);
        }
        if (!ids.equals(before)) {
            audit.record(AuditAction.TESTIMONIALS_REORDERED, "Testimonial", "all", before.toString(), ids.toString());
        }
        return ids.stream().map(byId::get).map(mapper::toAdminResponse).toList();
    }

    /** Shows a review as a quote, instead of an earlier version of it if there was one. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void showReview(Long reviewId, String authorName, String content, int rating) {
        testimonials.deleteByReviewId(reviewId);
        Testimonial testimonial = new Testimonial(reviewId, testimonials.firstDisplayOrder() - 1);
        testimonial.update(authorName, content, rating, true);
        testimonials.save(testimonial);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void removeReview(Long reviewId) {
        testimonials.deleteByReviewId(reviewId);
    }

    private static void apply(Testimonial testimonial, TestimonialRequest request) {
        testimonial.update(TextSanitizer.singleLine(request.authorName()), TextSanitizer.multiLine(request.content()),
                request.rating(), request.visible());
    }

    /** A customer's own words are never edited here. */
    private Testimonial findTypedIn(Long id) {
        Testimonial testimonial = testimonials.findById(id)
                .orElseThrow(() -> ApiException.notFound("This quote does not exist."));
        if (testimonial.getReviewId() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "FROM_REVIEW",
                    "This quote is a customer's review. Change it on the reviews page.");
        }
        return testimonial;
    }

    private static String describe(Testimonial testimonial) {
        return "%s: %s\nStars: %s\nVisible: %s".formatted(testimonial.getAuthorName(), testimonial.getContent(),
                testimonial.getRating() == null ? "none" : testimonial.getRating(), testimonial.isVisible());
    }
}
