package com.aris.templateapp.data.remote.dto;

/** Body ganti nama website (PATCH /projects/{id}). */
public class WebsiteNameRequestDto {
    public final String name;

    public WebsiteNameRequestDto(String name) {
        this.name = name;
    }
}
