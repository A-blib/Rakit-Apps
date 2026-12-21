package com.aris.templateapp.data.remote.dto;

import androidx.annotation.Nullable;

import java.util.List;

/** Daftar komentar dan balasan provider pada satu template. */
public class TemplateCommentsDto {
    public String templateId;
    public String templateName;
    public boolean commentsEnabled;
    public long totalCount;
    public List<CommentItemDto> items;

    public static class CommentItemDto {
        public String id;
        public String userId;
        public String authorName;
        @Nullable
        public String authorAvatarUrl;
        public String authorRole;
        public String body;
        public String createdAt;
        public boolean canDelete;
        public List<CommentReplyDto> replies;
    }

    public static class CommentReplyDto {
        public String id;
        public String userId;
        public String authorName;
        @Nullable
        public String authorAvatarUrl;
        public String authorRole;
        public String body;
        public String createdAt;
        public boolean canDelete;
    }
}
