package com.maitrikatta.api.content;

import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Landing page")
public class ContentController {

    private final ContentService content;
    private final RateLimiter rateLimiter;

    public ContentController(ContentService content, RateLimiter rateLimiter) {
        this.content = content;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping("/offers")
    PageResponse<OfferResponse> offers(@ParameterObject @PageableDefault(size = 6, sort = "endsAt") Pageable pageable) {
        return content.runningOffers(pageable);
    }

    @GetMapping("/testimonials")
    PageResponse<TestimonialResponse> testimonials(
            @ParameterObject @PageableDefault(size = 6, sort = "displayOrder") Pageable pageable) {
        return content.visibleTestimonials(pageable);
    }

    @PostMapping("/contact-messages")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void contact(@Valid @RequestBody ContactMessageRequest body, HttpServletRequest request) {
        rateLimiter.check(Limit.CONTACT_PER_IP, request.getRemoteAddr());
        content.receiveMessage(body);
    }
}
