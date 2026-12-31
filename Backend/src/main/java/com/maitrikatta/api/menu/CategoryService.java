package com.maitrikatta.api.menu;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.TextSanitizer;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "name", "displayOrder");

    private final CategoryRepository categories;
    private final DishRepository dishes;
    private final AuditService audit;

    CategoryService(CategoryRepository categories, DishRepository dishes, AuditService audit) {
        this.categories = categories;
        this.dishes = dishes;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> listActive(Pageable pageable) {
        return PageResponse.of(categories.findByActiveTrue(SafeSort.restrict(pageable, SORT_FIELDS)),
                MenuMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> listAll(Pageable pageable) {
        return PageResponse.of(categories.findAll(SafeSort.restrict(pageable, SORT_FIELDS)), MenuMapper::toResponse);
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        String name = TextSanitizer.singleLine(request.name());
        requireFreeName(name, null);
        Category category = new Category(freeSlug(name));
        category.update(name, request.displayOrder(), request.active());
        categories.save(category);
        audit.record(AuditAction.CATEGORY_CREATED, "Category", category.getId(), null, describe(category));
        return MenuMapper.toResponse(category);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = find(id);
        String name = TextSanitizer.singleLine(request.name());
        requireFreeName(name, id);
        String before = describe(category);
        category.update(name, request.displayOrder(), request.active());
        String after = describe(category);
        if (!before.equals(after)) {
            audit.record(AuditAction.CATEGORY_UPDATED, "Category", id, before, after);
        }
        return MenuMapper.toResponse(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = find(id);
        if (dishes.existsByCategoryId(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "CATEGORY_NOT_EMPTY",
                    "Move or delete the dishes in this category first.");
        }
        categories.delete(category);
        audit.record(AuditAction.CATEGORY_DELETED, "Category", id, describe(category), null);
    }

    private Category find(Long id) {
        return categories.findById(id).orElseThrow(() -> ApiException.notFound("This category does not exist."));
    }

    private void requireFreeName(String name, Long ownId) {
        categories.findByName(name).filter(other -> !other.getId().equals(ownId)).ifPresent(other -> {
            throw ApiException.validation(Map.of("name", "A category with this name already exists."));
        });
    }

    private String freeSlug(String name) {
        String base = slugify(name);
        String slug = base;
        for (int n = 2; categories.existsBySlug(slug); n++) {
            slug = base + "-" + n;
        }
        return slug;
    }

    /** "Rice & Biryani" becomes "rice-biryani". Names without Latin letters become "category". */
    static String slugify(String name) {
        String slug = Normalizer.normalize(name, Normalizer.Form.NFD).toLowerCase(Locale.ROOT)
                .replaceAll("\\p{M}+", "").replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (slug.isEmpty()) {
            return "category";
        }
        return slug.substring(0, Math.min(slug.length(), 70)); // leaves room for a numeric suffix
    }

    private static String describe(Category category) {
        return "%s (position %d, %s)".formatted(category.getName(), category.getDisplayOrder(),
                category.isActive() ? "active" : "inactive");
    }
}
