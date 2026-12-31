package com.maitrikatta.api.promo;

import com.maitrikatta.api.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/promo-codes")
@Tag(name = "Admin: promo codes")
public class AdminPromoCodeController {

    private final PromoCodeService promoCodes;

    public AdminPromoCodeController(PromoCodeService promoCodes) {
        this.promoCodes = promoCodes;
    }

    @GetMapping
    PageResponse<PromoCodeResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean active,
            @ParameterObject @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return promoCodes.search(q, active, pageable);
    }

    @GetMapping("/{id}")
    PromoCodeResponse get(@PathVariable Long id) {
        return promoCodes.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PromoCodeResponse create(@Valid @RequestBody PromoCodeRequest body) {
        return promoCodes.create(body);
    }

    @PutMapping("/{id}")
    PromoCodeResponse update(@PathVariable Long id, @Valid @RequestBody PromoCodeRequest body) {
        return promoCodes.update(id, body);
    }

    @PatchMapping("/{id}/active")
    PromoCodeResponse setActive(@PathVariable Long id, @Valid @RequestBody PromoCodeActiveRequest body) {
        return promoCodes.setActive(id, body.active());
    }
}
