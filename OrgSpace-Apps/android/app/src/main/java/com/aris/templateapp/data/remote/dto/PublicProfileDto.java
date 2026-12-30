package com.aris.templateapp.data.remote.dto;

import androidx.annotation.Nullable;

import java.util.List;

/** Profil publik user (GET /users/{id}/profile). */
public class PublicProfileDto {
    public String id;
    public String displayName;
    @Nullable
    public String avatarUrl;
    @Nullable
    public String coverUrl;
    @Nullable
    public String bio;
    @Nullable
    public ProviderInfoDto provider;

    public static class ProviderInfoDto {
        public String creatorName;
        @Nullable
        public String bio;
        @Nullable
        public String portfolioUrl;
        public List<String> specialties;
        public long publishedCount;
    }
}
