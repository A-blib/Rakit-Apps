package com.aris.templateapp.data.remote.dto;

/** Body PATCH /users/me (Edit profil): nama tampilan + deskripsi. bio kosong = deskripsi dihapus. */
public class UpdateMeRequestDto {
    public final String displayName;
    public final String bio;

    public UpdateMeRequestDto(String displayName, String bio) {
        this.displayName = displayName;
        this.bio = bio;
    }
}
