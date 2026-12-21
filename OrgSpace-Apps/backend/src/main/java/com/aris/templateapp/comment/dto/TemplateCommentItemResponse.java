package com.aris.templateapp.comment.dto;

import com.aris.templateapp.comment.CommentAuthorRole;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TemplateCommentItemResponse(
        UUID id,
        UUID userId,
        String authorName,
        String authorAvatarUrl,
        CommentAuthorRole authorRole,
        String body,
        Instant createdAt,
        boolean canDelete,
        List<CommentReplyResponse> replies) {
}
