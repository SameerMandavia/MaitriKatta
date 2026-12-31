package com.maitrikatta.api.content;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.TextSanitizer;
import java.time.Clock;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContentService {

    private final OfferRepository offers;
    private final TestimonialRepository testimonials;
    private final ContactMessageRepository messages;
    private final ContentMapper mapper;
    private final Clock clock;

    ContentService(OfferRepository offers, TestimonialRepository testimonials, ContactMessageRepository messages,
                   ContentMapper mapper, Clock clock) {
        this.offers = offers;
        this.testimonials = testimonials;
        this.messages = messages;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<OfferResponse> runningOffers(Pageable pageable) {
        return PageResponse.of(offers.findRunning(clock.instant(),
                SafeSort.restrict(pageable, Set.of("id", "endsAt"))), mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public PageResponse<TestimonialResponse> visibleTestimonials(Pageable pageable) {
        return PageResponse.of(testimonials.findByVisibleTrue(
                SafeSort.restrict(pageable, Set.of("id", "displayOrder"))), mapper::toResponse);
    }

    @Transactional
    public void receiveMessage(ContactMessageRequest request) {
        String phone = PhoneNumbers.normalize(request.phone()).orElseThrow(() -> ApiException.validation(
                Map.of("phone", "Enter a valid 10-digit Indian mobile number.")));
        messages.save(new ContactMessage(TextSanitizer.singleLine(request.name()), phone,
                TextSanitizer.multiLine(request.message())));
    }

    /** {@code phone} is in the stored form, such as +919812345678. */
    @Transactional
    public void deleteMessagesFrom(String phone) {
        messages.deleteAllFrom(phone);
    }
}
