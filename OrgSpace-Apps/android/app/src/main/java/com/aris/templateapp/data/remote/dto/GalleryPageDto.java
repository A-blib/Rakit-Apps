package com.aris.templateapp.data.remote.dto;

import java.util.List;

/** Satu halaman galeri Template (GET /templates). */
public class GalleryPageDto {
    public List<GalleryTemplateDto> items;
    public int page;
    public int size;
    public long totalItems;
    public int totalPages;

    public static class GalleryTemplateDto {
        public String id;
        public String name;
        public String category;
        public String thumbnailUrl;
        public String creatorName;
        public long downloads;
        /** Waktu ISO-8601; bisa null. */
        public String publishedAt;
        /** Isi template (kode, mis. profil, struktur, kontak). */
        public List<String> contentTags;
        public boolean commentsEnabled = true;
        public long commentCount;
        /** Template premium; price rupiah (null jika gratis). */
        public boolean premium;
        public Integer price;
    }
}
