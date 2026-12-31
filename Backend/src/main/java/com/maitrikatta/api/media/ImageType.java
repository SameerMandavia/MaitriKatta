package com.maitrikatta.api.media;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/** Recognises images by their first bytes. The file name and declared type come from the client and are ignored. */
enum ImageType {
    JPG, PNG, WEBP;

    private static final byte[] JPG_START = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG_START = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};

    static Optional<ImageType> detect(byte[] content) {
        if (hasBytesAt(content, 0, JPG_START)) {
            return Optional.of(JPG);
        }
        if (hasBytesAt(content, 0, PNG_START)) {
            return Optional.of(PNG);
        }
        // "RIFF", four bytes of length, then "WEBP"
        if (hasBytesAt(content, 0, ascii("RIFF")) && hasBytesAt(content, 8, ascii("WEBP"))) {
            return Optional.of(WEBP);
        }
        return Optional.empty();
    }

    String extension() {
        return name().toLowerCase(Locale.ROOT);
    }

    private static boolean hasBytesAt(byte[] content, int offset, byte[] expected) {
        return content.length >= offset + expected.length
                && Arrays.equals(content, offset, offset + expected.length, expected, 0, expected.length);
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }
}
