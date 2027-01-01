package com.maitrikatta.api.promo;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.LikePattern;
import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.SensibleDate;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PromoCodeService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "code", "expiresAt", "usedCount", "createdAt");

    private final PromoCodeRepository promoCodes;
    private final PromoRedemptionRepository redemptions;
    private final AuditService audit;

    PromoCodeService(PromoCodeRepository promoCodes, PromoRedemptionRepository redemptions, AuditService audit) {
        this.promoCodes = promoCodes;
        this.redemptions = redemptions;
        this.audit = audit;
    }

    /** For showing a price. The result can be out of date by the time the order is placed. */
    @Transactional(readOnly = true)
    public Optional<PromoCode> find(String enteredCode) {
        return promoCodes.findByCode(normalize(enteredCode));
    }

    /** For placing an order: nobody else can use the code until this transaction ends. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<PromoCode> findForOrder(String enteredCode) {
        return promoCodes.findByCodeForUpdate(normalize(enteredCode));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void redeem(PromoCode promo, Long orderId, Long userId, long discountPaise) {
        promo.countUse();
        redemptions.save(new PromoRedemption(promo.getId(), orderId, userId, discountPaise));
    }

    /**
     * The discount once staff have changed the dishes of an order. The customer keeps the code even if the
     * order has become too small for it. If the code's own terms have changed since, the amount stays as it was.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public long discountAfterChange(String code, long oldSubtotalPaise, long oldDiscountPaise, long subtotalPaise) {
        return promoCodes.findByCode(code)
                .filter(promo -> promo.discountFor(oldSubtotalPaise) == oldDiscountPaise)
                .map(promo -> promo.discountFor(subtotalPaise))
                .orElse(Math.min(oldDiscountPaise, subtotalPaise));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void changeDiscount(Long orderId, long discountPaise) {
        redemptions.changeDiscount(orderId, discountPaise);
    }

    /** For a cancelled order: its use no longer counts towards the limit. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void release(String code, Long orderId) {
        PromoCode promo = promoCodes.findByCodeForUpdate(code).orElseThrow();
        if (redemptions.deleteByOrderId(orderId) > 0) {
            promo.giveBackUse();
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<PromoCodeResponse> search(String text, Boolean active, Pageable pageable) {
        String pattern = text == null || text.isBlank() ? null : LikePattern.contains(text);
        return PageResponse.of(promoCodes.search(pattern, active, SafeSort.restrict(pageable, SORT_FIELDS)),
                PromoCodeMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public PromoCodeResponse get(Long id) {
        return promoCodes.findById(id).map(PromoCodeMapper::toResponse).orElseThrow(PromoCodeService::notFound);
    }

    @Transactional
    public PromoCodeResponse create(PromoCodeRequest request) {
        requireValid(request);
        String code = normalize(request.code());
        if (promoCodes.existsByCode(code)) {
            throw ApiException.validation(Map.of("code", "This code already exists."));
        }
        PromoCode promo = new PromoCode(code);
        promo.update(request);
        promoCodes.save(promo);
        audit.record(AuditAction.PROMO_CODE_CREATED, "PromoCode", promo.getId(), null, describe(promo));
        return PromoCodeMapper.toResponse(promo);
    }

    @Transactional
    public PromoCodeResponse update(Long id, PromoCodeRequest request) {
        requireValid(request);
        PromoCode promo = findForUpdate(id);
        if (!promo.getCode().equals(normalize(request.code()))) {
            throw ApiException.validation(Map.of("code", "A code cannot be renamed. Create a new one instead."));
        }
        if (request.usageLimit() != null && request.usageLimit() < promo.getUsedCount()) {
            throw ApiException.validation(Map.of("usageLimit",
                    "This code has already been used " + promo.getUsedCount() + " times."));
        }
        String before = describe(promo);
        promo.update(request);
        auditUpdate(promo, before);
        return PromoCodeMapper.toResponse(promo);
    }

    @Transactional
    public PromoCodeResponse setActive(Long id, boolean active) {
        PromoCode promo = findForUpdate(id);
        String before = describe(promo);
        promo.setActive(active);
        auditUpdate(promo, before);
        return PromoCodeMapper.toResponse(promo);
    }

    private void auditUpdate(PromoCode promo, String before) {
        String after = describe(promo);
        if (!before.equals(after)) {
            audit.record(AuditAction.PROMO_CODE_UPDATED, "PromoCode", promo.getId(), before, after);
        }
    }

    private PromoCode findForUpdate(Long id) {
        return promoCodes.findForUpdate(id).orElseThrow(PromoCodeService::notFound);
    }

    private static ApiException notFound() {
        return ApiException.notFound("This promo code does not exist.");
    }

    private static void requireValid(PromoCodeRequest request) {
        SensibleDate.require("expiresAt", request.expiresAt());
        boolean percent = request.discountType() == DiscountType.PERCENT;
        if (percent && (request.percentOff() == null || request.flatOffPaise() != null)) {
            throw ApiException.validation(Map.of("percentOff", "Enter only a percentage for this type of code."));
        }
        if (!percent && (request.flatOffPaise() == null || request.percentOff() != null)) {
            throw ApiException.validation(Map.of("flatOffPaise", "Enter only an amount for this type of code."));
        }
    }

    private static String normalize(String code) {
        return code.strip().toUpperCase(Locale.ROOT);
    }

    private static String describe(PromoCode promo) {
        return "%s: %s off, minimum order %s, usage limit %s, expires %s, %s".formatted(promo.getCode(),
                promo.getDiscountType() == DiscountType.PERCENT
                        ? promo.getPercentOff().stripTrailingZeros().toPlainString() + "%"
                        : Money.format(promo.getFlatOffPaise()),
                Money.format(promo.getMinOrderPaise()),
                promo.getUsageLimit() == null ? "none" : promo.getUsageLimit(),
                promo.getExpiresAt() == null ? "never" : promo.getExpiresAt(),
                promo.isActive() ? "active" : "disabled");
    }
}
