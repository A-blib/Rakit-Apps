package com.aris.templateapp.comment.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/** Request membuat komentar baru atau balasan provider (validasi kosong & maks 2.000 code points di service). */
public record CreateCommentRequest(
        @Schema(description = "Isi komentar teks biasa (mendukung emoji, maks 2.000 karakter)", example = "Keren templatenya! 👍")
        String body) {
}
