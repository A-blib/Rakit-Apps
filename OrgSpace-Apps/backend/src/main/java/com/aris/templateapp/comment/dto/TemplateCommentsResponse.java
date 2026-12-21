package com.aris.templateapp.comment.dto;

import java.util.List;
import java.util.UUID;

public record TemplateCommentsResponse(
        UUID templateId,
        String templateName,
        boolean commentsEnabled,
        long totalCount,
        List<TemplateCommentItemResponse> items) {
}
