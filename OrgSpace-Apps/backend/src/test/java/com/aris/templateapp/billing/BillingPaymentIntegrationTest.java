package com.aris.templateapp.billing;

import com.aris.templateapp.TestcontainersConfiguration;
import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.project.ProjectRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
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
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doReturn;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Langganan & template premium (demo-payment-gateway.md). Midtrans dipalsukan dengan spy: pembuatan Snap dan cek status
 * diganti, verifikasi signature tetap kode asli memakai server key test.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = "app.billing.free-websites=3")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BillingPaymentIntegrationTest {

    private static final String SERVER_KEY = "SB-Mid-server-test";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private BillingService billing;

    @Autowired
    private ProjectRepository projects;

    @MockitoSpyBean
    private MidtransClient midtrans;

    private UUID clientId;
    private String clientToken;
    private String providerToken;
    private UUID templateId;

    @BeforeEach
    void setUp() throws Exception {
        cleanUp();

        String client = register("client@test.local", "Client");
        clientId = UUID.fromString(JsonPath.read(client, "$.user.id"));
        clientToken = JsonPath.read(client, "$.accessToken");
        String provider = register("provider@test.local", "Provider");
        UUID providerId = UUID.fromString(JsonPath.read(provider, "$.user.id"));
        providerToken = JsonPath.read(provider, "$.accessToken");
        mockMvc.perform(post("/api/users/me/onboarding/provider").header(HttpHeaders.AUTHORIZATION, "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"creatorName\":\"Studio\",\"agreedToTerms\":true}"))
                .andExpect(status().isOk());

        templateId = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO templates (id, provider_id, name, category, status, published_at)
                VALUES (?, ?, 'Template Premium', 'pramuka', 'published', now())""", templateId, providerId);

        doReturn(new MidtransClient.Snap("token", "https://app.sandbox.midtrans.com/snap/v4/redirection/token"))
                .when(midtrans).createSnap(anyString(), anyInt(), anyString(), any(), any());
    }

    /** Juga setelah tiap test: test kelas lain menghapus users tanpa menghapus organizations lebih dulu. */
    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM sites");
        jdbc.update("DELETE FROM projects");
        jdbc.update("DELETE FROM organizations");
        jdbc.update("DELETE FROM templates");
        jdbc.update("DELETE FROM provider_profiles");
        jdbc.update("DELETE FROM users");
    }

    @Test
    void threeFreeWebsitesThenSubscriptionRequired() {
        for (int i = 0; i < 3; i++) {
            assertThat(billing.claimWebsiteSlot(clientId, null)).isEqualTo(BillingService.PLAN_FREE);
        }
        assertThatThrownBy(() -> billing.claimWebsiteSlot(clientId, null))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getErrorCode()).isEqualTo(ErrorCode.SUBSCRIPTION_REQUIRED);

        billing.extendSubscription(clientId, 30);
        assertThat(billing.claimWebsiteSlot(clientId, null)).isEqualTo(BillingService.PLAN_SUBSCRIPTION);
    }

    @Test
    void expiredSubscriptionLocksOnlySubscriptionWebsites() throws Exception {
        UUID org = UUID.randomUUID();
        jdbc.update("INSERT INTO organizations (id, type, name, created_by) VALUES (?, 'personal', 'Pribadi', ?)", org, clientId);
        UUID freeProject = project(org, "free");
        UUID paidProject = project(org, "subscription");
        jdbc.update("INSERT INTO sites (project_id, organization_id, slug, status) VALUES (?, ?, 'gratis', 'online')", freeProject, org);
        jdbc.update("INSERT INTO sites (project_id, organization_id, slug, status) VALUES (?, ?, 'langganan', 'online')", paidProject, org);
        jdbc.update("INSERT INTO billing_accounts (user_id, free_used, subscription_end) VALUES (?, 3, now() - interval '1 day')", clientId);

        assertThat(billing.lockExpired()).isEqualTo(1);
        assertThat(siteStatus(freeProject)).isEqualTo("online");
        assertThat(siteStatus(paidProject)).isEqualTo("offline");
        // Kartu tab Website memberi tahu app mana yang terkunci (tampil "Terkunci" + pop-up perpanjang).
        jdbc.update("INSERT INTO organization_members (organization_id, user_id, role) VALUES (?, ?, 'owner')", org, clientId);
        mockMvc.perform(get("/api/organizations/{org}/websites", org).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.name == 'Web subscription')].billingLocked").value(true))
                .andExpect(jsonPath("$.items[?(@.name == 'Web free')].billingLocked").value(false));
        // Terbit/aktifkan ulang website yang dikunci ditolak dengan kode khusus (app: pop-up "perpanjang langganan").
        assertThatThrownBy(() -> billing.requireNotLocked(projects.findById(paidProject).orElseThrow()))
                .extracting(e -> ((ApiException) e).getErrorCode()).isEqualTo(ErrorCode.SUBSCRIPTION_EXPIRED);

        // Diperpanjang: website yang dikunci hidup lagi.
        billing.extendSubscription(clientId, 30);
        assertThat(jdbc.queryForObject("SELECT billing_locked FROM projects WHERE id = ?", Boolean.class, paidProject)).isFalse();
    }

    @Test
    void premiumTemplateNeedsPurchaseAndWebhookMarksPaid() throws Exception {
        // Provider menjadikan template premium.
        mockMvc.perform(patch("/api/providers/me/templates/{id}/pricing", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"premium\":true,\"price\":25000}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/templates/{id}", templateId).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.premium").value(true))
                .andExpect(jsonPath("$.price").value(25000))
                .andExpect(jsonPath("$.canUse").value(false));
        mockMvc.perform(get("/api/templates/{id}/package", templateId).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isPaymentRequired())
                .andExpect(jsonPath("$.code").value("TEMPLATE_NOT_PURCHASED"));

        String order = mockMvc.perform(post("/api/payments/templates/{id}", templateId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("pending"))
                .andExpect(jsonPath("$.amount").value(25000))
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(order, "$.orderCode");
        assertThat(jdbc.queryForObject("SELECT platform_fee FROM payment_orders WHERE order_code = ?", Integer.class, code))
                .isEqualTo(2500);

        // Webhook palsu (signature salah) ditolak dan tidak mengubah apa pun.
        mockMvc.perform(post("/api/payments/midtrans/notification").contentType(MediaType.APPLICATION_JSON)
                        .content(notification(code, "25000.00", "salah")))
                .andExpect(status().isUnauthorized());

        doReturn(new MidtransClient.Status("settlement", null, new BigDecimal("25000.00"), "qris", "tx-1"))
                .when(midtrans).status(code);
        mockMvc.perform(post("/api/payments/midtrans/notification").contentType(MediaType.APPLICATION_JSON)
                        .content(notification(code, "25000.00", signature(code, "200", "25000.00"))))
                .andExpect(status().isOk());
        // Webhook dobel tidak memproses ulang.
        mockMvc.perform(post("/api/payments/midtrans/notification").contentType(MediaType.APPLICATION_JSON)
                        .content(notification(code, "25000.00", signature(code, "200", "25000.00"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/payments/{code}", code).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.status").value("paid"))
                .andExpect(jsonPath("$.paymentType").value("qris"));
        mockMvc.perform(get("/api/templates/{id}", templateId).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.canUse").value(true));
        mockMvc.perform(get("/api/providers/me/earnings").header(HttpHeaders.AUTHORIZATION, "Bearer " + providerToken))
                .andExpect(jsonPath("$.sales").value(1))
                .andExpect(jsonPath("$.netAmount").value(22500))
                .andExpect(jsonPath("$.months.length()").value(6))
                .andExpect(jsonPath("$.months[5].netAmount").value(22500))
                .andExpect(jsonPath("$.templates.length()").value(1))
                .andExpect(jsonPath("$.templates[0].id").value(templateId.toString()))
                .andExpect(jsonPath("$.templates[0].sales").value(1))
                .andExpect(jsonPath("$.templates[0].netAmount").value(22500));
        // Penjualan bulan lalu tetap masuk total, tetapi bukan "bulan ini".
        jdbc.update("UPDATE payment_orders SET paid_at = now() - interval '1 month' WHERE order_code = ?", code);
        mockMvc.perform(get("/api/providers/me/earnings").header(HttpHeaders.AUTHORIZATION, "Bearer " + providerToken))
                .andExpect(jsonPath("$.netAmount").value(22500))
                .andExpect(jsonPath("$.months[4].netAmount").value(22500))
                .andExpect(jsonPath("$.months[5].netAmount").value(0));
        // Fee 10% tercatat sebagai pendapatan OrgSpace; endpoint ini khusus admin.
        mockMvc.perform(get("/api/admin/revenue").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isForbidden());
        jdbc.update("UPDATE users SET is_admin = true WHERE id = ?", clientId);
        mockMvc.perform(get("/api/admin/revenue").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.templateSales").value(1))
                .andExpect(jsonPath("$.templateGross").value(25000))
                .andExpect(jsonPath("$.platformFee").value(2500))
                .andExpect(jsonPath("$.providerShare").value(22500))
                .andExpect(jsonPath("$.orgspaceIncome").value(2500))
                .andExpect(jsonPath("$.activeSubscribers").value(0))
                .andExpect(jsonPath("$.months.length()").value(12))
                // paid_at digeser ke bulan lalu di atas.
                .andExpect(jsonPath("$.months[10].platformFee").value(2500))
                .andExpect(jsonPath("$.months[11].platformFee").value(0))
                .andExpect(jsonPath("$.plans.length()").value(0))
                .andExpect(jsonPath("$.paymentMethods[0].name").value("qris"))
                .andExpect(jsonPath("$.topTemplates[0].name").value("Template Premium"))
                .andExpect(jsonPath("$.topTemplates[0].gross").value(25000))
                .andExpect(jsonPath("$.recentPayments[0].userName").value("Client"))
                .andExpect(jsonPath("$.recentPayments[0].income").value(2500));
        billing.extendSubscription(clientId, 30);
        jdbc.update("INSERT INTO payment_orders (order_code, user_id, type, amount, status, subscription_days, paid_at) "
                + "VALUES ('OSS-TEST', ?, 'subscription', 600000, 'paid', 365, now())", clientId);
        mockMvc.perform(get("/api/admin/revenue").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.orgspaceIncome").value(602500))
                .andExpect(jsonPath("$.activeSubscribers").value(1))
                .andExpect(jsonPath("$.months[11].subscriptionAmount").value(600000))
                .andExpect(jsonPath("$.plans[0].name").value("1 tahun"))
                .andExpect(jsonPath("$.recentPayments[0].item").value("1 tahun"))
                .andExpect(jsonPath("$.recentPayments[0].income").value(600000));
        // Sudah dibeli: tidak bisa membuat order kedua.
        mockMvc.perform(post("/api/payments/templates/{id}", templateId).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isConflict());
    }

    @Test
    void subscriptionPaidWhenAppAsksStatusAndAmountMustMatch() throws Exception {
        String order = mockMvc.perform(post("/api/payments/subscription").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(order, "$.orderCode");

        // Nominal di Midtrans tidak sama dengan order: tidak dianggap lunas.
        doReturn(new MidtransClient.Status("settlement", null, new BigDecimal("1000.00"), "gopay", "tx-2"))
                .when(midtrans).status(code);
        mockMvc.perform(get("/api/payments/{code}", code).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.status").value("pending"));

        // Tanpa webhook (laptop tanpa tunnel): app menanyakan status, backend bertanya ke Midtrans.
        doReturn(new MidtransClient.Status("settlement", null, new BigDecimal("75000.00"), "gopay", "tx-2"))
                .when(midtrans).status(code);
        mockMvc.perform(get("/api/payments/{code}", code).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.status").value("paid"));
        mockMvc.perform(get("/api/billing/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.subscriptionActive").value(true))
                .andExpect(jsonPath("$.freeLimit").value(3));
    }

    @Test
    void yearlyPlanChargesYearlyPriceAndAdds365Days() throws Exception {
        mockMvc.perform(get("/api/billing/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.plans[0].id").value("monthly"))
                .andExpect(jsonPath("$.plans[0].price").value(75000))
                .andExpect(jsonPath("$.plans[1].price").value(350000))
                .andExpect(jsonPath("$.plans[2].id").value("yearly"))
                .andExpect(jsonPath("$.plans[2].price").value(600000));
        mockMvc.perform(post("/api/payments/subscription").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"plan\":\"weekly\"}"))
                .andExpect(status().isBadRequest());

        String order = mockMvc.perform(post("/api/payments/subscription").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"plan\":\"yearly\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amount").value(600000))
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(order, "$.orderCode");
        doReturn(new MidtransClient.Status("settlement", null, new BigDecimal("600000.00"), "qris", "tx-y"))
                .when(midtrans).status(code);
        mockMvc.perform(get("/api/payments/{code}", code).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.status").value("paid"));

        Timestamp end = jdbc.queryForObject("SELECT subscription_end FROM billing_accounts WHERE user_id = ?",
                Timestamp.class, clientId);
        assertThat(Duration.between(Instant.now(), end.toInstant()).toDays()).isBetween(364L, 365L);
    }

    @Test
    void danaPaidFoundThroughSnapTokenStatus() throws Exception {
        String order = mockMvc.perform(post("/api/payments/subscription").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(order, "$.orderCode");

        // DANA: /v2/{order_id}/status 404 (null); status per token Snap ("token" dari redirectUrl tiruan) yang tahu.
        doReturn(null).when(midtrans).status(code);
        doReturn(new MidtransClient.Status("settlement", "accept", new BigDecimal("75000.00"), "dana", "tx-dana"))
                .when(midtrans).snapStatus(code, "token");
        mockMvc.perform(get("/api/payments/{code}", code).header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.status").value("paid"))
                .andExpect(jsonPath("$.paymentType").value("dana"));
        mockMvc.perform(get("/api/billing/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + clientToken))
                .andExpect(jsonPath("$.subscriptionActive").value(true));
    }

    private UUID project(UUID org, String plan) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO projects (id, organization_id, name, mode, created_by, created_with_plan)
                VALUES (?, ?, ?, 'template', ?, ?)""", id, org, "Web " + plan, clientId, plan);
        return id;
    }

    private String siteStatus(UUID projectId) {
        return jdbc.queryForObject("SELECT status FROM sites WHERE project_id = ?", String.class, projectId);
    }

    private String register(String email, String name) throws Exception {
        return mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"password123\",\"displayName\":\"" + name + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
    }

    private static String notification(String code, String gross, String signature) {
        return "{\"order_id\":\"" + code + "\",\"status_code\":\"200\",\"gross_amount\":\"" + gross
                + "\",\"transaction_status\":\"settlement\",\"signature_key\":\"" + signature + "\"}";
    }

    private static String signature(String orderId, String statusCode, String gross) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-512")
                .digest((orderId + statusCode + gross + SERVER_KEY).getBytes(StandardCharsets.UTF_8)));
    }
}
