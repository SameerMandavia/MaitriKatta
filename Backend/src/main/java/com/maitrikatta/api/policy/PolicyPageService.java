package com.maitrikatta.api.policy;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.TextSanitizer;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PolicyPageService {

    private final PolicyPageRepository pages;
    private final AuditService audit;

    PolicyPageService(PolicyPageRepository pages, AuditService audit) {
        this.pages = pages;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<PolicyPageSummary> list() {
        return pages.findAll(Sort.by("id")).stream().map(PolicyPageMapper::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public PolicyPageResponse get(String slug) {
        return PolicyPageMapper.toResponse(find(slug));
    }

    @Transactional
    public PolicyPageResponse update(String slug, PolicyPageUpdateRequest request) {
        PolicyPage page = find(slug);
        String before = describe(page);
        page.update(TextSanitizer.singleLine(request.title()), TextSanitizer.multiLine(request.content()),
                request.needsReview());
        String after = describe(page);
        if (!before.equals(after)) {
            audit.record(AuditAction.POLICY_PAGE_UPDATED, "PolicyPage", slug, before, after);
            pages.flush(); // so the response carries the new updatedAt
        }
        return PolicyPageMapper.toResponse(page);
    }

    private PolicyPage find(String slug) {
        return pages.findBySlug(slug).orElseThrow(() -> ApiException.notFound("This page does not exist."));
    }

    private static String describe(PolicyPage page) {
        return "Title: " + page.getTitle() + "\nNeeds review: " + page.isNeedsReview() + "\n\n" + page.getContent();
    }
}
