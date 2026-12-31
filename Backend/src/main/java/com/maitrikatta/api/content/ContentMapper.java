package com.maitrikatta.api.content;

import com.maitrikatta.api.media.ImageStorage;
import org.springframework.stereotype.Component;

@Component
class ContentMapper {

    private final ImageStorage images;

    ContentMapper(ImageStorage images) {
        this.images = images;
    }

    OfferResponse toResponse(Offer offer) {
        return new OfferResponse(offer.getId(), offer.getTitle(), offer.getDescription(), offer.getDiscountText(),
                offer.getPricePaise(), images.publicUrl(offer.getImageUrl()), offer.getEndsAt());
    }

    AdminOfferResponse toAdminResponse(Offer offer) {
        return new AdminOfferResponse(offer.getId(), offer.getTitle(), offer.getDescription(),
                offer.getDiscountText(), offer.getPricePaise(), images.publicUrl(offer.getImageUrl()),
                offer.getStartsAt(), offer.getEndsAt(), offer.isActive());
    }

    AdminTestimonialResponse toAdminResponse(Testimonial testimonial) {
        return new AdminTestimonialResponse(testimonial.getId(), testimonial.getReviewId(),
                testimonial.getAuthorName(), testimonial.getContent(), testimonial.getRating(),
                testimonial.isVisible());
    }

    TestimonialResponse toResponse(Testimonial testimonial) {
        return new TestimonialResponse(testimonial.getId(), testimonial.getAuthorName(), testimonial.getContent(),
                testimonial.getRating());
    }
}
