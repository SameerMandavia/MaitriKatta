package com.maitrikatta.api.media;

import java.time.Duration;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
class MediaConfig implements WebMvcConfigurer {

    private final ImageStorage storage;

    MediaConfig(ImageStorage storage) {
        this.storage = storage;
    }

    /** File names are random and never reused, so browsers can cache images for a long time. */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler(ImageStorage.STORED_PREFIX + "*")
                .addResourceLocations(storage.directory().toUri().toString())
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }
}
