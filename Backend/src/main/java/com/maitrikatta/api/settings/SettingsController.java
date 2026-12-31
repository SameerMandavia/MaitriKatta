package com.maitrikatta.api.settings;

import com.maitrikatta.api.security.RobotCheck;
import com.maitrikatta.api.sms.SmsSender;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.LinkedHashMap;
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
    private final SmsSender sms;
    private final RobotCheck robots;

    public SettingsController(SettingsService settings, SmsSender sms, RobotCheck robots) {
        this.settings = settings;
        this.sms = sms;
        this.robots = robots;
    }

    @GetMapping("/api/settings")
    Map<String, Object> getAll() {
        return withServerSettings(settings.getAll());
    }

    @PatchMapping("/api/admin/settings")
    Map<String, Object> update(@RequestBody Map<String, JsonNode> changes) {
        return withServerSettings(settings.update(changes));
    }

    /** Adds what the website must know but an admin cannot change here. */
    private Map<String, Object> withServerSettings(Map<String, Object> values) {
        Map<String, Object> all = new LinkedHashMap<>(values);
        all.put("phoneCodes", sms.isOn());
        all.put("robotCheckKey", robots.siteKey());
        return all;
    }
}
