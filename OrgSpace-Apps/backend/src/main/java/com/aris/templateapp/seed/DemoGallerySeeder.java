package com.aris.templateapp.seed;

import com.aris.templateapp.upload.UploadStorage;
import com.aris.templateapp.user.User;
import com.aris.templateapp.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

/**
 * Galeri contoh: 26 template tayang milik akun demo provider, agar galeri app dan portal web tidak kosong
 * setelah clone. Isinya salinan template yang sungguh lolos Upload + Kirim (baris tabel, riwayat pengecekan,
 * source.zip, package.zip, thumbnail) di {@code resources/seed/gallery/}. Id template sengaja tetap sama,
 * karena {@code manifest.json} di dalam package.zip menyimpan id itu.
 * <p>
 * Ikut {@code app.seed.demo-templates=true} dan butuh akun demo dari {@link DemoTemplateSeeder}. Template yang
 * id-nya sudah ada dilewati, jadi aman dijalankan setiap start dan database lama cukup restart backend.
 */
@Slf4j
@Component
@Profile("dev")
@ConditionalOnProperty(name = "app.seed.demo-templates", havingValue = "true")
@Order(6)
@RequiredArgsConstructor
public class DemoGallerySeeder implements ApplicationRunner {

    static final String FOLDER = "seed/gallery/";
    private static final String[] THUMBNAIL_EXTENSIONS = {"jpg", "png", "webp"};

    private final JdbcClient jdbc;
    private final UserRepository userRepository;
    private final UploadStorage storage;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        UUID owner = userRepository.findByEmailIgnoreCase(DemoTemplateSeeder.DEMO_EMAIL).map(User::getId).orElse(null);
        if (owner == null) {
            log.info("Seeder galeri demo dilewati: akun demo belum ada");
            return;
        }
        String gallery = new String(read("gallery.json"), StandardCharsets.UTF_8);
        // shortcut: baris dibentuk dari tipe tabel; kolom NOT NULL baru tanpa nilai di gallery.json membuat insert
        // gagal, sehingga kolom default baru (mis. comments_enabled) disisipkan lebih dulu sebelum nilai dari JSON.
        List<UUID> added = jdbc.sql("""
                        INSERT INTO templates
                        SELECT (jsonb_populate_record(NULL::templates,
                                jsonb_build_object('comments_enabled', true, 'is_premium', false) || e || jsonb_build_object('provider_id', :owner))).*
                        FROM jsonb_array_elements(CAST(:gallery AS jsonb) -> 'templates') e
                        ON CONFLICT (id) DO NOTHING
                        RETURNING id""")
                .param("owner", owner.toString())
                .param("gallery", gallery)
                .query(UUID.class).list();
        if (added.isEmpty()) {
            log.info("Seeder galeri demo dilewati: template galeri sudah ada");
            return;
        }
        jdbc.sql("""
                        INSERT INTO template_checks
                        SELECT (jsonb_populate_record(NULL::template_checks, e)).*
                        FROM jsonb_array_elements(CAST(:gallery AS jsonb) -> 'checks') e
                        WHERE CAST(e ->> 'template_id' AS uuid) IN (:added)
                        ON CONFLICT (id) DO NOTHING""")
                .param("gallery", gallery)
                .param("added", added)
                .update();
        jdbc.sql("""
                        INSERT INTO template_check_issues
                        SELECT (jsonb_populate_record(NULL::template_check_issues, e)).*
                        FROM jsonb_array_elements(CAST(:gallery AS jsonb) -> 'issues') e
                        WHERE CAST(e ->> 'check_id' AS uuid) IN (SELECT id FROM template_checks WHERE template_id IN (:added))
                        ON CONFLICT (id) DO NOTHING""")
                .param("gallery", gallery)
                .param("added", added)
                .update();

        for (UUID id : added) {
            storage.writeSource(id, read(id + "/source.zip"));
            storage.writePackage(id, read(id + "/package.zip"));
            for (String ext : THUMBNAIL_EXTENSIONS) {
                ClassPathResource thumbnail = new ClassPathResource(FOLDER + id + "/thumbnail." + ext);
                if (thumbnail.exists()) {
                    storage.writeThumbnail(id, read(id + "/thumbnail." + ext), ext);
                }
            }
        }
        log.info("Seeder galeri demo selesai: {} template tayang milik {}", added.size(), DemoTemplateSeeder.DEMO_EMAIL);
    }

    private static byte[] read(String path) {
        try {
            return new ClassPathResource(FOLDER + path).getContentAsByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
