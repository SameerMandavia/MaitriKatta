package com.maitrikatta.api.policy;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/policies")
@Tag(name = "Admin: policy pages")
public class AdminPolicyPageController {

    private final PolicyPageService policyPages;

    public AdminPolicyPageController(PolicyPageService policyPages) {
        this.policyPages = policyPages;
    }

    @PutMapping("/{slug}")
    PolicyPageResponse update(@PathVariable String slug, @Valid @RequestBody PolicyPageUpdateRequest body) {
        return policyPages.update(slug, body);
    }
}
