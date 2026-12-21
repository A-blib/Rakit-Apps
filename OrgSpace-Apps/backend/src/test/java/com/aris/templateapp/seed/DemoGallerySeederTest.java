package com.aris.templateapp.seed;

import com.aris.templateapp.TestcontainersConfiguration;
import com.aris.templateapp.provider.ProviderProfile;
import com.aris.templateapp.provider.ProviderProfileRepository;
import com.aris.templateapp.upload.UploadStorage;
import com.aris.templateapp.user.User;
import com.aris.templateapp.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.file.Files;
import java.time.Clock;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Seeder galeri hanya aktif di profile dev, jadi dibuat manual. Properti berbeda → database container tersendiri. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = "test.context=demo-gallery")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DemoGallerySeederTest {

    @Autowired private JdbcClient jdbcClient;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private UserRepository userRepository;
    @Autowired private ProviderProfileRepository providerProfileRepository;
    @Autowired private UploadStorage storage;
    @Autowired private TransactionTemplate transactionTemplate;
    @Autowired private Clock clock;
    @Autowired private MockMvc mockMvc;

    @Test
    void seedsPublishedGalleryOnceForDemoProvider() throws Exception {
        DemoGallerySeeder seeder = new DemoGallerySeeder(jdbcClient, userRepository, storage);
        // Tanpa akun demo: tidak ada yang dibuat.
        transactionTemplate.executeWithoutResult(tx -> seeder.run(null));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM templates", Integer.class)).isZero();

        transactionTemplate.executeWithoutResult(tx -> {
            User user = userRepository.save(new User("Studio Demo", DemoTemplateSeeder.DEMO_EMAIL));
            providerProfileRepository.save(new ProviderProfile(user.getId(), "Studio Demo", clock.instant()));
        });
        transactionTemplate.executeWithoutResult(tx -> seeder.run(null));
        transactionTemplate.executeWithoutResult(tx -> seeder.run(null));

        assertThat(jdbc.queryForObject("SELECT count(*) FROM templates WHERE status = 'published'", Integer.class))
                .isEqualTo(26);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM template_checks", Integer.class)).isEqualTo(52);
        for (UUID id : jdbc.queryForList("SELECT id FROM templates", UUID.class)) {
            assertThat(storage.readSource(id)).isNotEmpty();
            assertThat(Files.size(storage.packageZipPath(id))).isPositive();
        }
        UUID withThumbnail = jdbc.queryForObject("SELECT id FROM templates WHERE name = 'Creative Crew'", UUID.class);
        assertThat(storage.thumbnail(withThumbnail)).isNotNull();

        mockMvc.perform(get("/api/templates"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isNotEmpty())
                .andExpect(jsonPath("$.items[0].creatorName").value("Studio Demo"));
    }
}
