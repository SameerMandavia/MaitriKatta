package com.maitrikatta.api.policy;

final class PolicyPageMapper {

    private PolicyPageMapper() {
    }

    static PolicyPageResponse toResponse(PolicyPage page) {
        return new PolicyPageResponse(page.getSlug(), page.getTitle(), page.getContent(), page.isNeedsReview(),
                page.getUpdatedAt());
    }

    static PolicyPageSummary toSummary(PolicyPage page) {
        return new PolicyPageSummary(page.getSlug(), page.getTitle(), page.isNeedsReview());
    }
}
