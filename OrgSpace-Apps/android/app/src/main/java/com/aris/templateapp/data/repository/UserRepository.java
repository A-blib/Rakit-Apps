package com.aris.templateapp.data.repository;

import androidx.annotation.WorkerThread;

import com.aris.templateapp.core.network.ApiErrorParser;
import com.aris.templateapp.core.storage.GitHubVerifierStore;
import com.aris.templateapp.core.storage.SessionStore;
import com.aris.templateapp.core.storage.TokenStorage;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.mapper.UserMapper;
import com.aris.templateapp.data.model.Identity;
import com.aris.templateapp.data.model.LoginMethod;
import com.aris.templateapp.data.model.User;
import com.aris.templateapp.data.model.UserRole;
import com.aris.templateapp.data.remote.api.UserApi;
import com.aris.templateapp.data.remote.dto.TicketExchangeRequestDto;
import com.aris.templateapp.data.remote.dto.GitHubAuthorizeRequestDto;
import com.aris.templateapp.data.remote.dto.ActiveModeRequestDto;
import com.aris.templateapp.data.remote.dto.CreatorOnboardingRequestDto;
import com.aris.templateapp.data.remote.dto.UpdateMeRequestDto;
import com.aris.templateapp.data.remote.dto.GoogleIdTokenRequestDto;
import com.aris.templateapp.data.remote.dto.IdentityDto;
import com.aris.templateapp.data.remote.dto.ProviderOnboardingRequestDto;
import com.aris.templateapp.data.remote.dto.UrlResponseDto;
import com.aris.templateapp.data.remote.dto.UserDto;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

import javax.inject.Inject;
import javax.inject.Singleton;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Response;

/**
 * Sumber data user: backend (/users/me) dan salinan di HP (SessionStore).
 * <p>
 * Method bertanda {@code @WorkerThread} melakukan request secara langsung (blocking), jadi WAJIB dipanggil
 * dari thread latar (AppExecutors.networkIO()), bukan dari thread utama. ViewModel yang mengatur thread-nya.
 */
@Singleton
public class UserRepository {

    private final GitHubVerifierStore gitHubVerifiers;
    private final UserApi userApi;
    private static final MediaType PNG = MediaType.get("image/png");
    private static final MediaType JPEG = MediaType.get("image/jpeg");

    private final SessionStore sessionStore;
    private final TokenStorage tokenStorage;
    private final ApiErrorParser errorParser;

    @Inject
    public UserRepository(UserApi userApi, SessionStore sessionStore, TokenStorage tokenStorage,
                          ApiErrorParser errorParser, GitHubVerifierStore gitHubVerifiers) {
        this.gitHubVerifiers = gitHubVerifiers;
        this.userApi = userApi;
        this.sessionStore = sessionStore;
        this.tokenStorage = tokenStorage;
        this.errorParser = errorParser;
    }

    /** true jika ada token tersimpan (user pernah login dan belum keluar). */
    public boolean hasSession() {
        return tokenStorage.hasTokens();
    }

    /** Salinan user terakhir di HP; null jika tamu. */
    public User getCachedUser() {
        return hasSession() ? sessionStore.getCachedUser() : null;
    }

    /** Mengambil user terbaru dari backend dan memperbarui salinan di HP jika berhasil. */
    @WorkerThread
    public Resource<User> fetchMe() {
        return executeUser(userApi.me());
    }

    /** Langkah terakhir onboarding pembuat website, setelah user membuat/bergabung ruang kerja. */
    @WorkerThread
    public Resource<User> completeCreatorOnboarding(String displayName) {
        return executeUser(userApi.onboardCreator(new CreatorOnboardingRequestDto(displayName)));
    }

    /** Edit nama tampilan & deskripsi dari tab Profil; salinan user di HP ikut diperbarui. */
    @WorkerThread
    public Resource<User> updateProfile(String displayName, String bio) {
        return executeUser(userApi.updateMe(new UpdateMeRequestDto(displayName, bio)));
    }

    /** @param png isi file PNG persegi yang sudah diperkecil di HP (ImageProcessor.logoPng) */
    @WorkerThread
    public Resource<User> uploadAvatar(byte[] png) {
        MultipartBody.Part part = MultipartBody.Part.createFormData("file", "avatar.png",
                RequestBody.create(png, PNG));
        return executeUser(userApi.uploadAvatar(part));
    }

    @WorkerThread
    public Resource<User> removeAvatar() {
        return executeUser(userApi.removeAvatar());
    }

    /** @param jpeg isi file JPEG 3:1 yang sudah diperkecil di HP (ImageProcessor.coverJpeg) */
    @WorkerThread
    public Resource<User> uploadCover(byte[] jpeg) {
        MultipartBody.Part part = MultipartBody.Part.createFormData("file", "cover.jpg",
                RequestBody.create(jpeg, JPEG));
        return executeUser(userApi.uploadCover(part));
    }

    @WorkerThread
    public Resource<User> removeCover() {
        return executeUser(userApi.removeCover());
    }

    @WorkerThread
    public Resource<User> becomeProvider(String creatorName, String bio, String portfolioUrl, List<String> specialties) {
        // Checkbox persetujuan sudah diwajibkan di form sebelum method ini dipanggil.
        return executeUser(userApi.onboardProvider(
                new ProviderOnboardingRequestDto(creatorName, bio, portfolioUrl, specialties, true)));
    }

    @WorkerThread
    public Resource<User> changeActiveMode(UserRole mode) {
        return executeUser(userApi.changeActiveMode(new ActiveModeRequestDto(mode.value())));
    }

    @WorkerThread
    public Resource<List<Identity>> identities() {
        return executeIdentities(userApi.identities());
    }

    @WorkerThread
    public Resource<List<Identity>> linkGoogle(String idToken) {
        return executeIdentities(userApi.linkGoogle(new GoogleIdTokenRequestDto(idToken)));
    }

    /** URL login GitHub untuk menyambungkan GitHub ke akun ini (hasilnya lewat deep link ?linkTicket=...). */
    @WorkerThread
    public Resource<String> linkGitHubUrl() {
        try {
            Response<UrlResponseDto> response = userApi.linkGitHubUrl(
                    new GitHubAuthorizeRequestDto(null, gitHubVerifiers.startFlow())).execute();
            UrlResponseDto body = response.body();
            return response.isSuccessful() && body != null && body.url != null
                    ? Resource.success(body.url) : Resource.error(errorParser.parse(response));
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }

    /** Menyelesaikan penyambungan GitHub dengan tiket dari deep link dan verifier alur ini. */
    @WorkerThread
    public Resource<List<Identity>> exchangeGitHubLink(String linkTicket) {
        return executeIdentities(userApi.exchangeGitHubLink(
                new TicketExchangeRequestDto(linkTicket, gitHubVerifiers.takeVerifier())));
    }

    /** Melepas metode login; mengembalikan daftar terbaru. */
    @WorkerThread
    public Resource<List<Identity>> unlink(LoginMethod method) {
        try {
            Response<Void> response = userApi.unlink(method.value()).execute();
            return response.isSuccessful() ? identities() : Resource.error(errorParser.parse(response));
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }

    /** Menjalankan request yang membalas UserResponse dan memperbarui salinan user di HP. */
    private Resource<User> executeUser(Call<UserDto> call) {
        try {
            Response<UserDto> response = call.execute();
            UserDto body = response.body();
            if (response.isSuccessful() && body != null) {
                sessionStore.saveUser(body);
                return Resource.success(UserMapper.toModel(body));
            }
            return Resource.error(errorParser.parse(response));
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }

    private Resource<List<Identity>> executeIdentities(Call<List<IdentityDto>> call) {
        try {
            Response<List<IdentityDto>> response = call.execute();
            List<IdentityDto> body = response.body();
            if (!response.isSuccessful() || body == null) {
                return Resource.error(errorParser.parse(response));
            }
            List<Identity> identities = new ArrayList<>();
            for (IdentityDto dto : body) {
                LoginMethod method = LoginMethod.fromValue(dto.provider);
                if (method != null) {
                    identities.add(new Identity(method, dto.email));
                }
            }
            return Resource.success(identities);
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }
}
