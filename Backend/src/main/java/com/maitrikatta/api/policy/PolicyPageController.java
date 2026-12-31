package com.maitrikatta.api.policy;

import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/policies")
@Tag(name = "Policy pages")
public class PolicyPageController {

    private final PolicyPageService policyPages;

    public PolicyPageController(PolicyPageService policyPages) {
        this.policyPages = policyPages;
    }

    @GetMapping
    List<PolicyPageSummary> list() {
        return policyPages.list();
    }

    @GetMapping("/{slug}")
    PolicyPageResponse get(@PathVariable String slug) {
        return policyPages.get(slug);
    }
}
