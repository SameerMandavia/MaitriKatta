package com.maitrikatta.api.common;

import java.util.Locale;

public final class LikePattern {

    /** Pass this as the escape character of the LIKE expression. */
    public static final char ESCAPE = '!';

    private LikePattern() {
    }

    /** A lower-case "contains" pattern in which % and _ from the user match literally. */
    public static String contains(String text) {
        return "%" + text.strip().toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }
}
