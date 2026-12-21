package com.aris.templateapp.comment.dto;

import java.util.UUID;

public record CommentSettingsResponse(UUID templateId, boolean commentsEnabled) {
}
