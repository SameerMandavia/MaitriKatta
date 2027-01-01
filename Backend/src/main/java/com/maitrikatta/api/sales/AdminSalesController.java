package com.maitrikatta.api.sales;

import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.user.RoleName;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin: overview and sales")
public class AdminSalesController {

    private final SalesService sales;

    public AdminSalesController(SalesService sales) {
        this.sales = sales;
    }

    @GetMapping("/overview")
    OverviewResponse overview(@AuthenticationPrincipal AuthUser user) {
        return sales.overview(user.role() == RoleName.ADMIN);
    }

    @GetMapping("/sales")
    SalesResponse sales(@RequestParam(required = false) LocalDate from,
                        @RequestParam(required = false) LocalDate to) {
        return sales.sales(from, to);
    }

    @GetMapping("/sales/export")
    ResponseEntity<String> export(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"sales-%s-to-%s.csv\"".formatted(from, to))
                .header(HttpHeaders.CONTENT_TYPE, "text/csv;charset=UTF-8")
                .body(sales.csv(from, to));
    }
}
