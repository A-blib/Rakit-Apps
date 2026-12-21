package com.aris.templateapp.user;

import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.organization.OrganizationMemberRepository;
import com.aris.templateapp.provider.ProviderProfile;
import com.aris.templateapp.provider.ProviderProfileRepository;
import com.aris.templateapp.provider.ProviderStatus;
import com.aris.templateapp.template.TemplateRepository;
import com.aris.templateapp.template.TemplateStatus;
import com.aris.templateapp.user.dto.CreatorOnboardingRequest;
import com.aris.templateapp.user.dto.ProviderOnboardingRequest;
import com.aris.templateapp.user.dto.PublicProfileResponse;
import com.aris.templateapp.user.dto.UpdateMeRequest;
import com.aris.templateapp.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final CreatorProfileRepository creatorProfileRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final TemplateRepository templateRepository;
    private final OrganizationMemberRepository memberRepository;
    private final AvatarStorage avatarStorage;
    private final Clock clock;

    @Transactional(readOnly = true)
    public UserResponse getMe(UUID userId) {
        return toResponse(findUser(userId));
    }

    /** Profil publik user untuk dibuka saat foto profil komentar diketuk (tanpa email). */
    @Transactional(readOnly = true)
    public PublicProfileResponse publicProfile(UUID userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        PublicProfileResponse.ProviderInfo providerInfo = providerProfileRepository.findById(userId)
                .filter(p -> p.getStatus() == ProviderStatus.ACTIVE)
                .map(p -> new PublicProfileResponse.ProviderInfo(
                        p.getCreatorName(),
                        p.getBio(),
                        p.getPortfolioUrl(),
                        p.getSpecialties() == null ? List.of() : List.copyOf(p.getSpecialties()),
                        templateRepository.countByProviderIdAndStatus(userId, TemplateStatus.PUBLISHED)))
                .orElse(null);
        return new PublicProfileResponse(
                user.getId(),
                user.getDisplayName(),
                user.getAvatarUrl(),
                user.getCoverUrl(),
                user.getBio(),
                providerInfo);
    }

    /**
     * Langkah terakhir onboarding pembuat website. Pembuat website selalu bekerja di ruang kerja, jadi user harus
     * sudah membuat/bergabung organisasi atau membuat ruang pribadi ({@code ONBOARDING_NEEDS_SPACE}).
     */
    @Transactional
    public UserResponse completeCreatorOnboarding(UUID userId, CreatorOnboardingRequest request) {
        User user = findUser(userId);
        if (!memberRepository.existsByUserId(userId)) {
            throw new ApiException(ErrorCode.ONBOARDING_NEEDS_SPACE);
        }
        user.setDisplayName(request.displayName().trim());
        if (!creatorProfileRepository.existsById(userId)) {
            creatorProfileRepository.save(new CreatorProfile(userId));
        }
        user.setOnboardingCompleted(true);
        user.setActiveMode(ActiveMode.CREATOR);
        return toResponse(user);
    }

    /** Edit nama tampilan & deskripsi dari tab Profil. Status onboarding dan mode aktif tidak disentuh. */
    @Transactional
    public UserResponse updateMe(UUID userId, UpdateMeRequest request) {
        User user = findUser(userId);
        user.setDisplayName(request.displayName().trim());
        if (request.bio() != null) {
            user.setBio(blankToNull(request.bio()));
        }
        return toResponse(user);
    }

    /**
     * Ganti foto profil (Edit profil, kedua mode). Foto Google/GitHub yang tersimpan saat daftar ikut tergantikan.
     * {@code ?v=} berubah setiap foto diganti, sehingga cache gambar di HP tidak menampilkan foto lama.
     */
    @Transactional
    public UserResponse uploadAvatar(UUID userId, byte[] bytes) {
        User user = findUser(userId);
        avatarStorage.save(userId, bytes);
        user.setAvatarUrl("/api/users/" + userId + "/avatar?v=" + clock.millis());
        return toResponse(user);
    }

    /** Hapus foto profil: app kembali menampilkan huruf depan nama. */
    @Transactional
    public UserResponse removeAvatar(UUID userId) {
        User user = findUser(userId);
        avatarStorage.delete(userId);
        user.setAvatarUrl(null);
        return toResponse(user);
    }

    /** Foto profil boleh dilihat siapa saja (seperti logo organisasi; tampil di daftar anggota dan profil). */
    @Transactional(readOnly = true)
    public Path avatarFile(UUID userId) {
        return existingFile(userId, avatarStorage.file(userId));
    }

    /** Ganti foto sampul kartu profil (Edit profil). {@code ?v=} berubah agar cache HP tidak menampilkan sampul lama. */
    @Transactional
    public UserResponse uploadCover(UUID userId, byte[] bytes) {
        User user = findUser(userId);
        avatarStorage.saveCover(userId, bytes);
        user.setCoverUrl("/api/users/" + userId + "/cover?v=" + clock.millis());
        return toResponse(user);
    }

    /** Hapus foto sampul: kartu profil kembali memakai banner biru bawaan. */
    @Transactional
    public UserResponse removeCover(UUID userId) {
        User user = findUser(userId);
        avatarStorage.deleteCover(userId);
        user.setCoverUrl(null);
        return toResponse(user);
    }

    /** Foto sampul publik, sama seperti foto profil. */
    @Transactional(readOnly = true)
    public Path coverFile(UUID userId) {
        return existingFile(userId, avatarStorage.coverFile(userId));
    }

    private Path existingFile(UUID userId, Path file) {
        if (file == null || !userRepository.existsById(userId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        return file;
    }

    /**
     * Mendaftar sebagai penyedia template, baik dari onboarding akun baru maupun dari tombol
     * "Jadi penyedia template" milik user lama. Provider langsung {@code active} (tanpa verifikasi admin)
     * dan mode langsung pindah ke provider.
     */
    @Transactional
    public UserResponse becomeProvider(UUID userId, ProviderOnboardingRequest request) {
        // Baris user dikunci agar dua request bersamaan tidak sama-sama lolos cek "belum punya profil".
        User user = userRepository.findByIdForUpdate(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        if (providerProfileRepository.existsById(userId)) {
            throw new ApiException(ErrorCode.PROVIDER_PROFILE_EXISTS);
        }

        ProviderProfile profile = new ProviderProfile(userId, request.creatorName().trim(), clock.instant());
        profile.setBio(blankToNull(request.bio()));
        profile.setPortfolioUrl(blankToNull(request.portfolioUrl()));
        if (request.specialties() != null) {
            profile.setSpecialties(request.specialties().stream().map(String::trim).distinct().toList());
        }
        providerProfileRepository.save(profile);

        user.setOnboardingCompleted(true);
        user.setActiveMode(ActiveMode.PROVIDER);
        return toResponse(user);
    }

    /**
     * Beralih mode. Mode pembuat website selalu boleh (dashboard ini juga dipakai tamu dan
     * menjadi tujuan saat provider ditangguhkan). Mode provider butuh profil provider yang tidak ditangguhkan.
     */
    @Transactional
    public UserResponse changeActiveMode(UUID userId, ActiveMode mode) {
        User user = findUser(userId);
        if (mode == ActiveMode.PROVIDER) {
            ProviderProfile provider = providerProfileRepository.findById(userId)
                    .orElseThrow(() -> new ApiException(ErrorCode.MODE_NOT_ALLOWED,
                            "Daftar sebagai penyedia template terlebih dahulu."));
            if (provider.isSuspended()) {
                throw new ApiException(ErrorCode.MODE_NOT_ALLOWED, "Akun provider ditangguhkan.");
            }
        }
        user.setActiveMode(mode);
        return toResponse(user);
    }

    /** Menyusun UserResponse lengkap: data user + peran dan profil yang dimiliki. */
    @Transactional(readOnly = true)
    public UserResponse toResponse(User user) {
        Optional<CreatorProfile> creator = creatorProfileRepository.findById(user.getId());
        Optional<ProviderProfile> provider = providerProfileRepository.findById(user.getId());

        List<ActiveMode> roles = new ArrayList<>();
        creator.ifPresent(c -> roles.add(ActiveMode.CREATOR));
        provider.ifPresent(p -> roles.add(ActiveMode.PROVIDER));

        return new UserResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getAvatarUrl(),
                user.getCoverUrl(),
                user.getBio(),
                user.getActiveMode(),
                user.isOnboardingCompleted(),
                roles,
                provider.map(ProviderProfile::getStatus).orElse(null),
                user.getLastOrganizationId());
    }

    private User findUser(UUID userId) {
        // Token sah tetapi user sudah tidak ada (mis. dihapus): perlakukan seperti belum login.
        return userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
