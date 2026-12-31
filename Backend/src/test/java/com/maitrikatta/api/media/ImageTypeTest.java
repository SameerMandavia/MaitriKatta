package com.maitrikatta.api.media;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ImageTypeTest {

    @Test
    void recognisesTheThreeAllowedFormats() {
        assertThat(ImageType.detect(bytes("\u00FF\u00D8\u00FF\u00E0..."))).contains(ImageType.JPG);
        assertThat(ImageType.detect(bytes("\u0089PNG\r\n\u001A\n..."))).contains(ImageType.PNG);
        assertThat(ImageType.detect(bytes("RIFF1234WEBPVP8 "))).contains(ImageType.WEBP);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "RIFF", "RIFF1234WAVEfmt ", "GIF89a", "<svg onload=alert(1)>", "<html>", "%PDF-1.7"})
    void rejectsEverythingElse(String content) {
        assertThat(ImageType.detect(bytes(content))).isEmpty();
    }

    private static byte[] bytes(String text) {
        return text.getBytes(StandardCharsets.ISO_8859_1);
    }
}
