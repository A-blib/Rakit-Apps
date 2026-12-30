package com.aris.templateapp.data.model;

import java.util.Collections;
import java.util.Set;

/** Data user untuk dipakai UI. Dibuat dari UserDto oleh UserMapper; tidak bergantung pada bentuk JSON. */
public class User {

    private final String id;
    private final String displayName;
    private final String email;
    private final String avatarUrl;
    /** Foto sampul kartu profil; null = banner biru bawaan. */
    private final String coverUrl;
    /** Deskripsi singkat akun di kartu Profil; null jika belum diisi. */
    private final String bio;
    private final UserRole activeMode;
    private final boolean onboardingCompleted;
    private final Set<UserRole> roles;
    private final ProviderStatus providerStatus;
    private final String lastOrganizationId;

    public User(String id, String displayName, String email, String avatarUrl, String coverUrl, String bio,
                UserRole activeMode,
                boolean onboardingCompleted, Set<UserRole> roles, ProviderStatus providerStatus,
                String lastOrganizationId) {
        this.id = id;
        this.displayName = displayName;
        this.email = email;
        this.avatarUrl = avatarUrl;
        this.coverUrl = coverUrl;
        this.bio = bio;
        this.activeMode = activeMode;
        this.onboardingCompleted = onboardingCompleted;
        this.roles = roles == null ? Collections.emptySet() : Collections.unmodifiableSet(roles);
        this.providerStatus = providerStatus;
        this.lastOrganizationId = lastOrganizationId;
    }

    public String getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getEmail() {
        return email;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public String getCoverUrl() {
        return coverUrl;
    }

    public String getBio() {
        return bio;
    }

    public UserRole getActiveMode() {
        return activeMode;
    }

    public boolean isOnboardingCompleted() {
        return onboardingCompleted;
    }

    public Set<UserRole> getRoles() {
        return roles;
    }

    public boolean hasRole(UserRole role) {
        return roles.contains(role);
    }

    /** null jika belum mendaftar sebagai provider. */
    public ProviderStatus getProviderStatus() {
        return providerStatus;
    }

    public boolean isProviderSuspended() {
        return providerStatus == ProviderStatus.SUSPENDED;
    }

    /** Ruang kerja terakhir yang dibuka (tersimpan di server); null jika belum punya. */
    public String getLastOrganizationId() {
        return lastOrganizationId;
    }
}
