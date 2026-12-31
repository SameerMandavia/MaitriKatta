package com.maitrikatta.api.problems;

import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Problems")
public class ProblemController {

    private final ProblemLog problems;
    private final RateLimiter rateLimiter;

    ProblemController(ProblemLog problems, RateLimiter rateLimiter) {
        this.problems = problems;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/api/problems")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void report(@Valid @RequestBody ProblemReport body, HttpServletRequest request) {
        rateLimiter.check(Limit.PROBLEM_PER_IP, request.getRemoteAddr());
        problems.website(body);
    }

    @GetMapping("/api/admin/problems")
    PageResponse<ProblemLog.Problem> list(Pageable pageable) {
        return problems.list(pageable);
    }

    @DeleteMapping("/api/admin/problems/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void solve(@PathVariable Long id) {
        problems.solve(id);
    }
}
