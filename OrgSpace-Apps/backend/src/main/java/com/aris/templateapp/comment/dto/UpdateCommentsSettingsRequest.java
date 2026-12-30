package com.aris.templateapp.comment.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateCommentsSettingsRequest(
        @NotNull(message = "Status komentar aktif wajib diisi.") Boolean commentsEnabled) {
}
