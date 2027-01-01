package com.maitrikatta.api.settings;

import java.util.List;
import java.util.stream.Collectors;

/** The parts of the homepage below the turntable, as they stand until an admin moves them. */
final class HomeSections {

    /** The facts lie over the edge of the turntable, so they always come first. */
    static final List<String> IDS = List.of("facts", "categories", "popular", "offers", "story", "testimonials", "visit");

    static final String ALL_SHOWN = IDS.stream().map("{\"id\":\"%s\",\"shown\":true}"::formatted)
            .collect(Collectors.joining(",", "[", "]"));

    private HomeSections() {
    }
}
