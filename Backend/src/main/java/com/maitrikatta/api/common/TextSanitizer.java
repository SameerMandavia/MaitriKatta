package com.maitrikatta.api.common;

/**
 * Trims text and removes control characters. HTML is not escaped here: text is stored as typed
 * and escaped where it is displayed.
 */
public final class TextSanitizer {

    private TextSanitizer() {
    }

    /** Keeps line breaks and tabs. */
    public static String multiLine(String input) {
        return input.replace("\r\n", "\n").replaceAll("[\\p{Cntrl}&&[^\n\t]]", "").strip();
    }

    public static String singleLine(String input) {
        return input.replaceAll("\\p{Cntrl}+", " ").strip();
    }
}
