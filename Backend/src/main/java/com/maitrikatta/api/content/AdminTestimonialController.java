package com.maitrikatta.api.content;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/testimonials")
@Tag(name = "Admin: testimonials")
public class AdminTestimonialController {

    private final TestimonialService testimonials;

    public AdminTestimonialController(TestimonialService testimonials) {
        this.testimonials = testimonials;
    }

    @GetMapping
    List<AdminTestimonialResponse> list() {
        return testimonials.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminTestimonialResponse create(@Valid @RequestBody TestimonialRequest body) {
        return testimonials.create(body);
    }

    @PutMapping("/order")
    List<AdminTestimonialResponse> reorder(@Valid @RequestBody TestimonialOrderRequest body) {
        return testimonials.reorder(body.ids());
    }

    @PutMapping("/{id}")
    AdminTestimonialResponse update(@PathVariable Long id, @Valid @RequestBody TestimonialRequest body) {
        return testimonials.update(id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        testimonials.delete(id);
    }
}
