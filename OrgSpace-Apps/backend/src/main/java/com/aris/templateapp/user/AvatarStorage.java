package com.aris.templateapp.user;

import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.common.image.SquareImages;
import com.aris.templateapp.config.AppProperties;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/**
 * Menyimpan foto profil user: dipotong persegi di tengah, diperkecil maks 512 px, ditulis ulang sebagai PNG
 * ({@link SquareImages}, aturan sama dengan logo organisasi). Satu file per user, menimpa foto lama.
 * Foto sampul profil disimpan di folder yang sama ({@code <id>-cover.png}), dipotong 3:1 dengan lebar maks 1500 px.
 */
@Component
public class AvatarStorage {

    static final int MAX_SIZE_PX = 512;
    static final double COVER_RATIO = 3.0;
    static final int COVER_MAX_WIDTH_PX = 1500;

    private final Path dir;
    private final long maxBytes;

    public AvatarStorage(AppProperties properties) {
        this.dir = Path.of(properties.users().avatarDir()).toAbsolutePath().normalize();
        this.maxBytes = properties.users().avatarMaxKb() * 1024L;
    }

    public void save(UUID userId, byte[] bytes) {
        var source = SquareImages.decode(bytes, maxBytes, ErrorCode.AVATAR_INVALID,
                "Foto profil maksimal " + (maxBytes / 1024) + " KB. Pilih gambar yang lebih kecil.");
        SquareImages.writePng(SquareImages.squareAndShrink(source, MAX_SIZE_PX), path(userId));
    }

    public void saveCover(UUID userId, byte[] bytes) {
        var source = SquareImages.decode(bytes, maxBytes, ErrorCode.COVER_INVALID,
                "Foto sampul maksimal " + (maxBytes / 1024) + " KB. Pilih gambar yang lebih kecil.");
        SquareImages.writePng(SquareImages.cropAndShrink(source, COVER_RATIO, COVER_MAX_WIDTH_PX), coverPath(userId));
    }

    /** File foto jika ada; null jika user belum mengunggah foto (mis. masih memakai foto Google atau inisial). */
    public Path file(UUID userId) {
        return existing(path(userId));
    }

    /** File sampul jika ada; null jika user masih memakai banner bawaan. */
    public Path coverFile(UUID userId) {
        return existing(coverPath(userId));
    }

    public void delete(UUID userId) {
        deleteIfExists(path(userId));
    }

    public void deleteCover(UUID userId) {
        deleteIfExists(coverPath(userId));
    }

    private static Path existing(Path file) {
        return Files.isRegularFile(file) ? file : null;
    }

    private static void deleteIfExists(Path file) {
        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private Path path(UUID userId) {
        return dir.resolve(userId + ".png");
    }

    private Path coverPath(UUID userId) {
        return dir.resolve(userId + "-cover.png");
    }
}
