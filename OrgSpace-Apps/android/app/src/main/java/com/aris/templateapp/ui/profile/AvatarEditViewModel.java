package com.aris.templateapp.ui.profile;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;

import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.core.template.ImageProcessor;
import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Event;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.model.ApiError;
import com.aris.templateapp.data.model.User;
import com.aris.templateapp.data.repository.UserRepository;

import java.io.IOException;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

/**
 * Bagian "Foto sampul" + "Foto profil" di Edit profil, dipakai bersama layar edit pembuat website dan provider. Foto
 * langsung diunggah saat dipilih (tidak menunggu tombol Simpan), sama seperti logo organisasi.
 */
@HiltViewModel
public class AvatarEditViewModel extends ViewModel {

    private final UserRepository userRepository;
    private final ImageProcessor imageProcessor;
    private final ThumbnailLoader thumbnailLoader;
    private final AppExecutors executors;

    private final MutableLiveData<User> user = new MutableLiveData<>();
    private final MutableLiveData<Boolean> busy = new MutableLiveData<>(false);
    /** Sedang mengunggah/menghapus sampul (bukan foto profil): indikator putar tampil di sampul. */
    private final MutableLiveData<Boolean> coverBusy = new MutableLiveData<>(false);
    private final MutableLiveData<Event<ApiError>> failure = new MutableLiveData<>();
    /** Pesan singkat: foto diperbarui / dihapus / gambar tidak bisa dibaca. */
    private final MutableLiveData<Event<Integer>> message = new MutableLiveData<>();

    @Inject
    public AvatarEditViewModel(UserRepository userRepository, ImageProcessor imageProcessor,
                               ThumbnailLoader thumbnailLoader, AppExecutors executors) {
        this.userRepository = userRepository;
        this.imageProcessor = imageProcessor;
        this.thumbnailLoader = thumbnailLoader;
        this.executors = executors;
        // Data tersimpan di HP cukup untuk menampilkan foto/inisial saat ini.
        user.setValue(userRepository.getCachedUser());
    }

    public LiveData<User> getUser() {
        return user;
    }

    public LiveData<Boolean> isBusy() {
        return busy;
    }

    public LiveData<Boolean> isCoverBusy() {
        return coverBusy;
    }

    public LiveData<Event<ApiError>> getFailure() {
        return failure;
    }

    public LiveData<Event<Integer>> getMessage() {
        return message;
    }

    public void upload(Uri uri) {
        upload(uri, false);
    }

    public void uploadCover(Uri uri) {
        upload(uri, true);
    }

    public void remove() {
        if (start(false)) {
            executors.networkIO().execute(() -> finish(userRepository.removeAvatar(), R.string.avatar_removed));
        }
    }

    public void removeCover() {
        if (start(true)) {
            executors.networkIO().execute(() -> finish(userRepository.removeCover(), R.string.cover_removed));
        }
    }

    private void upload(Uri uri, boolean cover) {
        if (!start(cover)) {
            return;
        }
        executors.networkIO().execute(() -> {
            byte[] bytes;
            try {
                // Foto profil: persegi 512 px (sama dengan logo organisasi). Sampul: 3:1. Server memotong & menulis
                // ulang lagi.
                bytes = cover ? imageProcessor.coverJpeg(uri) : imageProcessor.logoPng(uri);
            } catch (IOException | SecurityException e) {
                bytes = null;
            }
            if (bytes == null) {
                busy.postValue(false);
                coverBusy.postValue(false);
                message.postValue(new Event<>(R.string.error_image_unreadable));
                return;
            }
            Resource<User> result = cover ? userRepository.uploadCover(bytes) : userRepository.uploadAvatar(bytes);
            User saved = result.getData();
            String url = saved == null ? null : cover ? saved.getCoverUrl() : saved.getAvatarUrl();
            if (result.getStatus() == Resource.Status.SUCCESS && url != null) {
                // Gambar yang baru dibuat di HP langsung dipakai, tidak perlu diunduh ulang.
                Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bitmap != null) {
                    thumbnailLoader.put(url, bitmap);
                }
            }
            finish(result, cover ? R.string.cover_saved : R.string.avatar_saved);
        });
    }

    /** @return false jika masih ada unggahan/penghapusan lain yang berjalan */
    private boolean start(boolean cover) {
        if (Boolean.TRUE.equals(busy.getValue())) {
            return false;
        }
        // coverBusy dulu: pengamat busy membaca coverBusy untuk memilih indikator mana yang tampil.
        coverBusy.setValue(cover);
        busy.setValue(true);
        return true;
    }

    private void finish(Resource<User> result, int doneMessage) {
        busy.postValue(false);
        coverBusy.postValue(false);
        if (result.getStatus() == Resource.Status.SUCCESS) {
            user.postValue(result.getData());
            message.postValue(new Event<>(doneMessage));
        } else {
            failure.postValue(new Event<>(result.getError()));
        }
    }
}
