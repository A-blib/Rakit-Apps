package com.aris.templateapp.data.remote.dto;

public class UpdateCommentsSettingsRequestDto {
    public final boolean commentsEnabled;

    public UpdateCommentsSettingsRequestDto(boolean commentsEnabled) {
        this.commentsEnabled = commentsEnabled;
    }
}
