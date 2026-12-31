package com.maitrikatta.api.settings;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/ordering-pause")
@Tag(name = "Restaurant status")
public class OrderingPauseController {

    record PauseRequest(@NotNull(message = "Choose how long.") OrderingPauseService.Length length) {
    }

    private final OrderingPauseService pause;

    public OrderingPauseController(OrderingPauseService pause) {
        this.pause = pause;
    }

    /** Stops new orders for 30 minutes from now, or until closing time. */
    @PutMapping
    RestaurantStatusResponse pause(@Valid @RequestBody PauseRequest body) {
        return pause.pause(body.length());
    }

    @DeleteMapping
    RestaurantStatusResponse resume() {
        return pause.resume();
    }
}
