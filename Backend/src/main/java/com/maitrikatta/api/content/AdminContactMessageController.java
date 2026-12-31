package com.maitrikatta.api.content;

import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.security.AuthUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/contact-messages")
@Tag(name = "Admin: contact messages")
public class AdminContactMessageController {

    private final AdminContactMessageService messages;

    public AdminContactMessageController(AdminContactMessageService messages) {
        this.messages = messages;
    }

    @GetMapping
    PageResponse<AdminContactMessageResponse> list(@RequestParam(required = false) Boolean handled,
            @ParameterObject @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return messages.search(handled, pageable);
    }

    @PutMapping("/{id}/handled")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setHandled(@PathVariable Long id, @Valid @RequestBody ContactMessageHandledRequest body,
                    @AuthenticationPrincipal AuthUser admin) {
        messages.setHandled(id, body.handled(), admin.id());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        messages.delete(id);
    }
}
