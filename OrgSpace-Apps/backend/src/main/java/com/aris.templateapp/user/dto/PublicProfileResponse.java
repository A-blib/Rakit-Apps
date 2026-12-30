package com.aris.templateapp.user.dto;

import java.util.List;
import java.util.UUID;

/**
 * Data profil publik user saat foto profil pada komentar/balasan diketuk.
 * Hanya memuat informasi publik (tanpa email) dan info provider jika berstatus aktif.
 */
public record PublicProfileResponse(
        UUID id,
        String displayName,
        String avatarUrl,
        String coverUrl,
        String bio,
        ProviderInfo provider) {

    public record ProviderInfo(
            String creatorName,
            String bio,
            String portfolioUrl,
            List<String> specialties,
            long publishedCount) {
    }
}
