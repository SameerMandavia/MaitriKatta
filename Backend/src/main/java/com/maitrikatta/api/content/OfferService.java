package com.maitrikatta.api.content;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.SensibleDate;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.media.ImageStorage;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** What admins do with offers. {@link ContentService} shows them to visitors. */
@Service
public class OfferService {

    private final OfferRepository offers;
    private final ImageStorage images;
    private final ContentMapper mapper;
    private final AuditService audit;

    OfferService(OfferRepository offers, ImageStorage images, ContentMapper mapper, AuditService audit) {
        this.offers = offers;
        this.images = images;
        this.mapper = mapper;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminOfferResponse> list(Pageable pageable) {
        return PageResponse.of(offers.findAll(SafeSort.restrict(pageable, Set.of("id", "startsAt", "endsAt"))),
                mapper::toAdminResponse);
    }

    @Transactional(readOnly = true)
    public AdminOfferResponse get(Long id) {
        return offers.findById(id).map(mapper::toAdminResponse).orElseThrow(OfferService::notFound);
    }

    @Transactional
    public AdminOfferResponse create(OfferRequest request) {
        Offer offer = new Offer();
        apply(offer, request);
        offers.save(offer);
        audit.record(AuditAction.OFFER_CREATED, "Offer", offer.getId(), null, describe(offer));
        return mapper.toAdminResponse(offer);
    }

    @Transactional
    public AdminOfferResponse update(Long id, OfferRequest request) {
        Offer offer = findForUpdate(id);
        String before = describe(offer);
        apply(offer, request);
        auditUpdate(offer, before);
        return mapper.toAdminResponse(offer);
    }

    @Transactional
    public AdminOfferResponse setImage(Long id, MultipartFile file) {
        Offer offer = findForUpdate(id);
        String before = describe(offer);
        offer.setImageUrl(images.replace(offer.getImageUrl(), file));
        auditUpdate(offer, before);
        return mapper.toAdminResponse(offer);
    }

    @Transactional
    public AdminOfferResponse removeImage(Long id) {
        Offer offer = findForUpdate(id);
        String before = describe(offer);
        images.deleteOnCommit(offer.getImageUrl());
        offer.setImageUrl(null);
        auditUpdate(offer, before);
        return mapper.toAdminResponse(offer);
    }

    @Transactional
    public void delete(Long id) {
        Offer offer = findForUpdate(id);
        audit.record(AuditAction.OFFER_DELETED, "Offer", id, describe(offer), null);
        images.deleteOnCommit(offer.getImageUrl());
        offers.delete(offer);
    }

    private static void apply(Offer offer, OfferRequest request) {
        SensibleDate.require("startsAt", request.startsAt());
        SensibleDate.require("endsAt", request.endsAt());
        if (!request.endsAt().isAfter(request.startsAt())) {
            throw ApiException.validation(Map.of("endsAt", "The offer cannot end before it starts."));
        }
        String discountText = request.discountText() == null ? "" : TextSanitizer.singleLine(request.discountText());
        if (!discountText.isEmpty() && request.pricePaise() != null) {
            throw ApiException.validation(Map.of("pricePaise", "Use a discount or a price, not both."));
        }
        offer.update(TextSanitizer.singleLine(request.title()), TextSanitizer.multiLine(request.description()),
                discountText.isEmpty() ? null : discountText, request);
    }

    private void auditUpdate(Offer offer, String before) {
        String after = describe(offer);
        if (!before.equals(after)) {
            audit.record(AuditAction.OFFER_UPDATED, "Offer", offer.getId(), before, after);
        }
    }

    private Offer findForUpdate(Long id) {
        return offers.findForUpdate(id).orElseThrow(OfferService::notFound);
    }

    private static ApiException notFound() {
        return ApiException.notFound("This offer does not exist.");
    }

    private static String describe(Offer offer) {
        return """
                Title: %s
                Description: %s
                Shown large: %s
                From: %s
                To: %s
                Active: %s
                Image: %s""".formatted(offer.getTitle(), offer.getDescription(),
                offer.getDiscountText() != null ? offer.getDiscountText()
                        : offer.getPricePaise() != null ? Money.format(offer.getPricePaise()) : "nothing",
                offer.getStartsAt(), offer.getEndsAt(), offer.isActive(),
                offer.getImageUrl() == null ? "none" : offer.getImageUrl());
    }
}
