package com.aris.templateapp.comment;

import com.aris.templateapp.TestcontainersConfiguration;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TemplateCommentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private String clientAToken;
    private String clientBToken;
    private String ownerProviderToken;
    private String otherProviderToken;
    private UUID clientAId;
    private UUID ownerProviderId;
    private UUID templateId;

    @BeforeEach
    void setUp() throws Exception {
        jdbc.update("DELETE FROM template_comments");
        jdbc.update("DELETE FROM templates");
        jdbc.update("DELETE FROM provider_profiles");
        // Test lain (mis. SitePublishIntegrationTest) meninggalkan ruang kerja yang masih merujuk users.
        jdbc.update("DELETE FROM sites");
        jdbc.update("DELETE FROM projects");
        jdbc.update("DELETE FROM organizations");
        jdbc.update("DELETE FROM users");

        AuthUser clientA = registerUser("clienta@test.local", "Client Satu");
        AuthUser clientB = registerUser("clientb@test.local", "Client Dua");
        AuthUser ownerProvider = registerProvider("owner@test.local", "Pemilik Studio", "Studio Pemilik");
        AuthUser otherProvider = registerProvider("other@test.local", "Provider Lain", "Studio Lain");

        clientAToken = clientA.token();
        clientAId = clientA.id();
        clientBToken = clientB.token();
        ownerProviderToken = ownerProvider.token();
        ownerProviderId = ownerProvider.id();
        otherProviderToken = otherProvider.token();

        templateId = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO templates (id, provider_id, name, category, status, published_at)
                VALUES (?, ?, 'Template Uji', 'pramuka', 'published', now())
                """, templateId, ownerProviderId);
    }

    @Test
    void clientCommentsAndProviderRepliesAndDeletes() throws Exception {
        // Tamu boleh membaca komentar kosong, tapi tidak boleh menulis.
        mockMvc.perform(get("/api/templates/{id}/comments", templateId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commentsEnabled").value(true))
                .andExpect(jsonPath("$.totalCount").value(0));

        mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Halo!\"}"))
                .andExpect(status().isUnauthorized());

        // Komentar kosong / spasi saja ditolak.
        mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"   \n  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        // Tepat 2000 code points termasuk 2 emoji (length UTF-16 = 2002) tetap diterima.
        String exact2000WithEmoji = "a".repeat(1998) + "👍🎉";
        mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"" + exact2000WithEmoji + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.body").value(exact2000WithEmoji));

        // Lebih dari 2000 code points ditolak.
        String over2000 = "a".repeat(1999) + "👍🎉";
        mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"" + over2000 + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        // Komentar normal ber-emoji.
        String createdJson = mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Bagus sekali! 🔥\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorName").value("Client Satu"))
                .andExpect(jsonPath("$.authorRole").value("client"))
                .andExpect(jsonPath("$.canDelete").value(true))
                .andReturn().getResponse().getContentAsString();
        String commentId = JsonPath.read(createdJson, "$.id");

        // Provider lain & client bukan pemilik tidak boleh membalas.
        mockMvc.perform(post("/api/providers/me/templates/{id}/comments/{cid}/replies", templateId, commentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherProviderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Ikut balas\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/providers/me/templates/{id}/comments/{cid}/replies", templateId, commentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Bukan provider\"}"))
                .andExpect(status().isForbidden());

        // Provider pemilik membalas komentar.
        mockMvc.perform(post("/api/providers/me/templates/{id}/comments/{cid}/replies", templateId, commentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerProviderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Terima kasih! 🙏\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorName").value("Studio Pemilik"))
                .andExpect(jsonPath("$.authorRole").value("provider"));

        // Client B melihat daftar komentar + balasan provider, canDelete = false untuk komentar Client A.
        mockMvc.perform(get("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount").value(3))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].canDelete").value(false))
                .andExpect(jsonPath("$.items[0].replies[0].authorRole").value("provider"))
                .andExpect(jsonPath("$.items[0].replies[0].body").value("Terima kasih! 🙏"));

        // Client B tidak boleh menghapus komentar Client A.
        mockMvc.perform(delete("/api/templates/{id}/comments/{cid}", templateId, commentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientBToken))
                .andExpect(status().isForbidden());

        // Client A boleh menghapus komentarnya sendiri.
        mockMvc.perform(delete("/api/templates/{id}/comments/{cid}", templateId, commentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void disableCommentsBlocksNewCommentsAndPublicProfileWorks() throws Exception {
        // Provider lain tidak boleh mematikan komentar template milik ownerProvider.
        mockMvc.perform(patch("/api/providers/me/templates/{id}/comments-settings", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherProviderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commentsEnabled\":false}"))
                .andExpect(status().isForbidden());

        // Client tulis komentar saat masih aktif.
        mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Komentar lama\"}"))
                .andExpect(status().isCreated());

        // Owner menonaktifkan komentar.
        mockMvc.perform(patch("/api/providers/me/templates/{id}/comments-settings", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerProviderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commentsEnabled\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commentsEnabled").value(false));

        // Client mencoba komentar baru → ditolak 403 COMMENTS_DISABLED.
        mockMvc.perform(post("/api/templates/{id}/comments", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Komentar baru saat tutup\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("COMMENTS_DISABLED"));

        // Komentar lama tetap terbaca (Pilihan 1) dengan status commentsEnabled=false.
        mockMvc.perform(get("/api/templates/{id}/comments", templateId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commentsEnabled").value(false))
                .andExpect(jsonPath("$.items[0].body").value("Komentar lama"));

        // Profil publik client & provider (tanpa email).
        mockMvc.perform(get("/api/users/{id}/profile", clientAId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Client Satu"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.provider").doesNotExist());

        mockMvc.perform(get("/api/users/{id}/profile", ownerProviderId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Pemilik Studio"))
                .andExpect(jsonPath("$.provider.creatorName").value("Studio Pemilik"))
                .andExpect(jsonPath("$.provider.publishedCount").value(1));
    }

    private AuthUser registerUser(String email, String name) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"password123\",\"displayName\":\"" + name + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return new AuthUser(UUID.fromString(JsonPath.read(body, "$.user.id")), JsonPath.read(body, "$.accessToken"));
    }

    private AuthUser registerProvider(String email, String name, String creatorName) throws Exception {
        AuthUser user = registerUser(email, name);
        mockMvc.perform(post("/api/users/me/onboarding/provider")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"creatorName\":\"" + creatorName + "\",\"agreedToTerms\":true}"))
                .andExpect(status().isOk());
        return user;
    }

    private record AuthUser(UUID id, String token) {
    }
}
