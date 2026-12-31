package com.maitrikatta.api.settings;

import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@Tag(name = "Settings")
public class SettingsController {

    private final SettingsService settings;

    public SettingsController(SettingsService settings) {
        this.settings = settings;
    }

    @GetMapping("/api/settings")
    Map<String, Object> getAll() {
        return settings.getAll();
    }

    @PatchMapping("/api/admin/settings")
    Map<String, Object> update(@RequestBody Map<String, JsonNode> changes) {
        return settings.update(changes);
    }
}
