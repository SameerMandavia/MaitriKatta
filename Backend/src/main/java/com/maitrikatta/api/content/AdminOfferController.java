package com.maitrikatta.api.content;

import com.maitrikatta.api.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/offers")
@Tag(name = "Admin: offers")
public class AdminOfferController {

    private final OfferService offers;

    public AdminOfferController(OfferService offers) {
        this.offers = offers;
    }

    @GetMapping
    PageResponse<AdminOfferResponse> list(
            @ParameterObject @PageableDefault(size = 20, sort = "endsAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return offers.list(pageable);
    }

    @GetMapping("/{id}")
    AdminOfferResponse get(@PathVariable Long id) {
        return offers.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminOfferResponse create(@Valid @RequestBody OfferRequest body) {
        return offers.create(body);
    }

    @PutMapping("/{id}")
    AdminOfferResponse update(@PathVariable Long id, @Valid @RequestBody OfferRequest body) {
        return offers.update(id, body);
    }

    @PostMapping(path = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    AdminOfferResponse setImage(@PathVariable Long id, @RequestPart MultipartFile file) {
        return offers.setImage(id, file);
    }

    @DeleteMapping("/{id}/image")
    AdminOfferResponse removeImage(@PathVariable Long id) {
        return offers.removeImage(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        offers.delete(id);
    }
}
