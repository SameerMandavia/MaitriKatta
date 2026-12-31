package com.maitrikatta.api.menu;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class CategorySlugTest {

    @Test
    void slugsAreUrlSafe() {
        assertThat(CategoryService.slugify("Rice & Biryani")).isEqualTo("rice-biryani");
        assertThat(CategoryService.slugify(" Café Specials! ")).isEqualTo("cafe-specials");
        assertThat(CategoryService.slugify("मिठाई")).isEqualTo("category");
        assertThat(CategoryService.slugify("a".repeat(80))).hasSize(70);
    }
}
