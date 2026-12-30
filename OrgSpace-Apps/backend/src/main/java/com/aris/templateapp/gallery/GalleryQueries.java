package com.aris.templateapp.gallery;

import com.aris.templateapp.common.persistence.PersistableEnum;
import com.aris.templateapp.config.AppProperties;
import com.aris.templateapp.gallery.dto.GalleryTemplateResponse;
import com.aris.templateapp.organization.OrgCategory;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * SQL galeri Template untuk pembuat website. Yang tampil hanya template {@code published} milik provider
 * yang {@code active}: provider yang ditangguhkan (rem darurat untuk konten berbahaya) ikut disembunyikan
 * templatenya dari galeri.
 * <p>
 * Seperti {@code ProviderTemplateQueries}, bagian SQL yang disambung hanya dari enum tetap; nilai dari user
 * selalu menjadi parameter.
 */
@Repository
@RequiredArgsConstructor
public class GalleryQueries {

    /** Urutan galeri (bagian 6.2). Urutan kedua & ketiga menjaga hasil stabil antarhalaman. */
    public enum SortOrder {
        POPULAR("popular", "downloads DESC, t.published_at DESC NULLS LAST, t.id"),
        NEWEST("newest", "t.published_at DESC NULLS LAST, t.id");

        private final String value;
        final String orderBy;

        SortOrder(String value, String orderBy) {
            this.value = value;
            this.orderBy = orderBy;
        }

        public static SortOrder from(String value) {
            for (SortOrder order : values()) {
                if (order.value.equals(value)) {
                    return order;
                }
            }
            throw new IllegalArgumentException("Urutan tidak dikenal: " + value);
        }
    }

    private static final String VISIBLE = """
              FROM templates t
              JOIN provider_profiles p ON p.user_id = t.provider_id
             WHERE t.status = 'published' AND p.status = 'active'
            """;

    private final JdbcClient jdbc;
    private final AppProperties properties;

    private static final String CARD_COLUMNS = """
            SELECT t.id, t.name, t.category, t.thumbnail_url, t.published_at, t.comments_enabled, t.is_premium, t.price,
                   p.creator_name, t.content_tags,
                   (SELECT count(*) FROM template_events e
                     WHERE e.template_id = t.id AND e.type = 'download') AS downloads,
                   (SELECT count(*) FROM template_comments tc
                     WHERE tc.template_id = t.id) AS comment_count
            """;

    public List<GalleryTemplateResponse> list(OrgCategory category, String search, SortOrder sort, int page, int size) {
        String sql = CARD_COLUMNS + VISIBLE + filters(category, search)
                + " ORDER BY " + sort.orderBy + " LIMIT :limit OFFSET :offset";
        return params(jdbc.sql(sql), category, search)
                .param("limit", size)
                .param("offset", page * size)
                .query((rs, row) -> card(rs))
                .list();
    }

    /**
     * Template unggulan landing page (tabel {@code landing_templates}) menurut urutan pilihan admin. Template yang
     * sudah tidak tayang ikut tersembunyi, sama seperti di galeri.
     */
    public List<GalleryTemplateResponse> landing() {
        return jdbc.sql(CARD_COLUMNS + VISIBLE + """
                         AND t.id IN (SELECT template_id FROM landing_templates)
                       ORDER BY (SELECT sort_order FROM landing_templates WHERE template_id = t.id)""")
                .query((rs, row) -> card(rs))
                .list();
    }

    /** Berapa id yang tayang di galeri; dipakai untuk menolak template draft/tersembunyi. */
    public long countVisible(Collection<UUID> ids) {
        return jdbc.sql("SELECT count(*) " + VISIBLE + " AND t.id IN (:ids)")
                .param("ids", ids)
                .query(Long.class)
                .single();
    }

    /** Total download satu template, angka yang sama dengan kartu galeri. */
    public long downloads(UUID templateId) {
        return jdbc.sql("SELECT count(*) FROM template_events WHERE template_id = :id AND type = 'download'")
                .param("id", templateId)
                .query(Long.class)
                .single();
    }

    public long count(OrgCategory category, String search) {
        return params(jdbc.sql("SELECT count(*) " + VISIBLE + filters(category, search)), category, search)
                .query(Long.class)
                .single();
    }

    private static String filters(OrgCategory category, String search) {
        return (category == null ? "" : " AND t.category = :category")
                // Pencarian di nama, deskripsi, dan kata kunci (alur-fitur-upload.md bagian 6.4).
                + (search == null ? "" : " AND (lower(t.name) LIKE :search ESCAPE '\\'"
                        + " OR lower(coalesce(t.description, '')) LIKE :search ESCAPE '\\'"
                        + " OR EXISTS (SELECT 1 FROM unnest(t.keywords) k WHERE k LIKE :search ESCAPE '\\'))");
    }

    private static JdbcClient.StatementSpec params(JdbcClient.StatementSpec spec, OrgCategory category,
                                                   String search) {
        if (category != null) {
            spec = spec.param("category", category.value());
        }
        if (search != null) {
            // % dan _ dari user di-escape agar dicari sebagai huruf biasa, bukan wildcard LIKE.
            String escaped = search.toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
            spec = spec.param("search", "%" + escaped + "%");
        }
        return spec;
    }

    private GalleryTemplateResponse card(ResultSet rs) throws SQLException {
        Timestamp published = rs.getTimestamp("published_at");
        UUID id = rs.getObject("id", UUID.class);
        return new GalleryTemplateResponse(
                id,
                rs.getString("name"),
                PersistableEnum.fromValue(OrgCategory.class, rs.getString("category")),
                rs.getString("thumbnail_url"),
                rs.getString("creator_name"),
                rs.getLong("downloads"),
                published == null ? null : published.toInstant(),
                contentTags(rs.getArray("content_tags")),
                properties.sites().previewUrlOf(id),
                rs.getBoolean("comments_enabled"),
                rs.getLong("comment_count"),
                rs.getBoolean("is_premium"),
                rs.getObject("price", Integer.class));
    }

    private static List<String> contentTags(Array array) throws SQLException {
        return array == null ? List.of() : List.of((String[]) array.getArray());
    }
}
