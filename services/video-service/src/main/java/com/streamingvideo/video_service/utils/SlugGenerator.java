package com.streamingvideo.video_service.utils;

import java.text.Normalizer;
import java.util.UUID;
import java.util.regex.Pattern;

public class SlugGenerator {
    private static final Pattern NON_LATIN = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE = Pattern.compile("[\\s]+");

    // VD: "Hướng dẫn Spring Boot" → "huong-dan-spring-boot-a1b2c3"
    public static String generate(String title) {
        String normalized = Normalizer.normalize(title, Normalizer.Form.NFD);
        String slug = normalized.replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        slug = slug.replace("đ", "d").replace("Đ", "D");
        slug = WHITESPACE.matcher(slug).replaceAll("-");
        slug = NON_LATIN.matcher(slug).replaceAll("");
        slug = slug.toLowerCase().replaceAll("-{2,}", "-")
                .replaceAll("^-|-$", "");
        // Append short UUID suffix for uniqueness
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        return slug + "-" + suffix;
    }
}
