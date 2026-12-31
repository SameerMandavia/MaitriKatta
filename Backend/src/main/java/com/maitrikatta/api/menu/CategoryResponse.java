package com.maitrikatta.api.menu;

public record CategoryResponse(Long id, String name, String slug, int displayOrder, boolean active) {
}
