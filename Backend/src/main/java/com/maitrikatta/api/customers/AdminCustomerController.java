package com.maitrikatta.api.customers;

import com.maitrikatta.api.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/customers")
@Tag(name = "Admin: customers")
public class AdminCustomerController {

    private final AdminCustomerService customers;

    public AdminCustomerController(AdminCustomerService customers) {
        this.customers = customers;
    }

    /** Use {@code order}, not {@code sort}. */
    @GetMapping
    PageResponse<CustomerResponse> list(@RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean blocked,
            @RequestParam(defaultValue = "LATEST_ORDER") CustomerSort order,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return customers.search(q, blocked, order, pageable);
    }

    @GetMapping("/{id}")
    CustomerResponse get(@PathVariable Long id) {
        return customers.get(id);
    }

    /** A POST, because it is written to the audit log. */
    @PostMapping("/{id}/reveal-phone")
    CustomerPhoneResponse revealPhone(@PathVariable Long id) {
        return customers.revealPhone(id);
    }

    @PutMapping("/{id}/block")
    CustomerResponse block(@PathVariable Long id, @Valid @RequestBody CustomerRequests.Block body) {
        return customers.block(id, body);
    }

    @DeleteMapping("/{id}/block")
    CustomerResponse unblock(@PathVariable Long id) {
        return customers.unblock(id);
    }

    /** For a customer who forgot the password. Replaces an earlier code. */
    @PostMapping("/{id}/login-code")
    LoginCodeResponse loginCode(@PathVariable Long id) {
        return customers.loginCode(id);
    }
}
