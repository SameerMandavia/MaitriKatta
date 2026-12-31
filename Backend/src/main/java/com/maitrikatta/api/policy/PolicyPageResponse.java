package com.maitrikatta.api.policy;

import java.time.Instant;

/** {@code content} is Markdown. Render it without allowing raw HTML. */
public record PolicyPageResponse(String slug, String title, String content, boolean needsReview, Instant updatedAt) {
}
