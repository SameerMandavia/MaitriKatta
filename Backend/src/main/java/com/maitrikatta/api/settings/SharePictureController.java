package com.maitrikatta.api.settings;

import com.maitrikatta.api.config.AppProperties;
import com.maitrikatta.api.media.ImageStorage;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.net.URI;
import java.time.Duration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The picture that WhatsApp and others show next to a link to the website. Its address never changes, because those
 * read the page as it was built and do not run its scripts.
 */
@RestController
@Tag(name = "Settings")
public class SharePictureController {

    private static final Duration KEEP = Duration.ofMinutes(10);

    private final SettingsService settings;
    private final ImageStorage images;
    private final URI standard;

    public SharePictureController(SettingsService settings, ImageStorage images, AppProperties properties) {
        this.settings = settings;
        this.images = images;
        this.standard = URI.create(properties.cors().allowedOrigins().get(0) + "/images/share.jpg");
    }

    @GetMapping("/api/restaurant/share-picture")
    ResponseEntity<Resource> picture() {
        CacheControl cache = CacheControl.maxAge(KEEP).cachePublic();
        return settings.imagePath(SettingKey.SHARE_IMAGE_URL).flatMap(images::open)
                .map(file -> ResponseEntity.ok().cacheControl(cache)
                        .contentType(MediaTypeFactory.getMediaType(file).orElseThrow()).body(file))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.FOUND).cacheControl(cache).location(standard).build());
    }
}
