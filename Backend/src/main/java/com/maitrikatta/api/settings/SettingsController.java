package com.maitrikatta.api.settings;

import com.maitrikatta.api.security.RobotCheck;
import com.maitrikatta.api.sms.SmsSender;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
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

    /** {@code key} is a setting whose name ends in "ImageUrl". */
    @PostMapping(path = "/api/admin/settings/{key}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    Map<String, Object> setImage(@PathVariable String key, @RequestPart MultipartFile file) {
        return withServerSettings(settings.changeImage(key, file));
    }

    @DeleteMapping("/api/admin/settings/{key}/image")
    Map<String, Object> removeImage(@PathVariable String key) {
        return withServerSettings(settings.changeImage(key, null));
    }

    /** {@code changeId} is the id of a change in the activity log. Brings back the value from before it. */
    @PostMapping("/api/admin/settings/history/{changeId}/restore")
    Map<String, Object> restore(@PathVariable Long changeId) {
        return withServerSettings(settings.restore(changeId));
    }

    /** Adds what the website must know but an admin cannot change here. */
    private Map<String, Object> withServerSettings(Map<String, Object> values) {
        Map<String, Object> all = new LinkedHashMap<>(values);
        all.put("phoneCodes", sms.isOn());
        all.put("robotCheckKey", robots.siteKey());
        return all;
    }
}
