package com.aris.templateapp.billing;

import com.aris.templateapp.billing.dto.BillingSummaryResponse;
import com.aris.templateapp.billing.dto.SubscriptionPlanResponse;
import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.project.Project;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Jatah website & langganan pembuat website, serta akses template premium (demo-payment-gateway.md bagian 1):
 * 3 website gratis per akun; berikutnya butuh langganan. Saat langganan habis, website yang dibuat selama berlangganan
 * dikunci (situsnya dimatikan); website dari jatah gratis tetap hidup.
 */
@Slf4j
@Service
public class BillingService {

    public static final String PLAN_FREE = "free";
    public static final String PLAN_SUBSCRIPTION = "subscription";

    private final JdbcClient jdbc;
    private final Clock clock;
    private final int freeWebsites;
    private final Map<SubscriptionPlan, Integer> prices;

    public BillingService(JdbcClient jdbc, Clock clock,
                          @Value("${app.billing.free-websites:3}") int freeWebsites,
                          @Value("${app.billing.price-monthly:75000}") int priceMonthly,
                          @Value("${app.billing.price-quarterly:350000}") int priceQuarterly,
                          @Value("${app.billing.price-yearly:600000}") int priceYearly) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.freeWebsites = freeWebsites;
        this.prices = Map.of(SubscriptionPlan.MONTHLY, priceMonthly, SubscriptionPlan.QUARTERLY, priceQuarterly,
                SubscriptionPlan.YEARLY, priceYearly);
    }

    public int price(SubscriptionPlan plan) {
        return prices.get(plan);
    }

    public List<SubscriptionPlanResponse> plans() {
        return Arrays.stream(SubscriptionPlan.values())
                .map(p -> new SubscriptionPlanResponse(p.id(), p.months(), p.days(), price(p)))
                .toList();
    }

    @Transactional(readOnly = true)
    public BillingSummaryResponse summary(UUID userId) {
        Account account = jdbc.sql("SELECT free_used, subscription_end FROM billing_accounts WHERE user_id = :u")
                .param("u", userId)
                .query((rs, row) -> new Account(rs.getInt("free_used"), instant(rs.getTimestamp("subscription_end"))))
                .optional().orElse(new Account(0, null));
        return new BillingSummaryResponse(freeWebsites, account.freeUsed(), account.active(clock.instant()),
                account.subscriptionEnd(), plans());
    }

    /**
     * Dipanggil setiap kali website baru dibuat di server (buat dari template, duplikat, terbit pertama). Jatah gratis
     * dipakai lebih dulu, baru langganan. Mengembalikan plan untuk {@code projects.created_with_plan}.
     */
    @Transactional
    public String claimWebsiteSlot(UUID userId, UUID templateId) {
        if (templateId != null) {
            requireTemplateAccess(userId, templateId);
        }
        jdbc.sql("INSERT INTO billing_accounts (user_id) VALUES (:u) ON CONFLICT DO NOTHING").param("u", userId).update();
        // FOR UPDATE: dua website yang dibuat bersamaan tidak boleh sama-sama memakai jatah gratis terakhir.
        Account account = jdbc.sql("SELECT free_used, subscription_end FROM billing_accounts WHERE user_id = :u FOR UPDATE")
                .param("u", userId)
                .query((rs, row) -> new Account(rs.getInt("free_used"), instant(rs.getTimestamp("subscription_end"))))
                .single();
        if (account.freeUsed() < freeWebsites) {
            jdbc.sql("UPDATE billing_accounts SET free_used = free_used + 1, updated_at = now() WHERE user_id = :u")
                    .param("u", userId).update();
            return PLAN_FREE;
        }
        if (account.active(clock.instant())) {
            return PLAN_SUBSCRIPTION;
        }
        throw new ApiException(ErrorCode.SUBSCRIPTION_REQUIRED,
                "Jatah " + freeWebsites + " website gratis sudah habis. Berlangganan untuk membuat website lagi.")
                .withDetails(Map.of("freeLimit", freeWebsites));
    }

    /** Template premium hanya boleh dipakai pembelinya dan provider pemiliknya. */
    @Transactional(readOnly = true)
    public void requireTemplateAccess(UUID userId, UUID templateId) {
        if (!canUseTemplate(userId, templateId)) {
            throw new ApiException(ErrorCode.TEMPLATE_NOT_PURCHASED);
        }
    }

    @Transactional(readOnly = true)
    public boolean canUseTemplate(UUID userId, UUID templateId) {
        return jdbc.sql("""
                        SELECT NOT t.is_premium
                               OR t.provider_id = :u
                               OR EXISTS (SELECT 1 FROM template_purchases p WHERE p.user_id = :u AND p.template_id = t.id)
                          FROM templates t WHERE t.id = :t""")
                .param("u", userId).param("t", templateId)
                .query(Boolean.class).optional()
                // Template tidak ada: biarkan pengecekan lain yang membalas 404.
                .orElse(true);
    }

    @Transactional(readOnly = true)
    public boolean hasPurchased(UUID userId, UUID templateId) {
        return userId != null && jdbc.sql("SELECT EXISTS (SELECT 1 FROM template_purchases WHERE user_id = :u AND template_id = :t)")
                .param("u", userId).param("t", templateId).query(Boolean.class).single();
    }

    /** Website yang dikunci karena langganan habis tidak bisa diterbitkan/diaktifkan lagi sebelum langganan diperpanjang. */
    public void requireNotLocked(Project project) {
        if (project.isBillingLocked()) {
            throw new ApiException(ErrorCode.SUBSCRIPTION_EXPIRED)
                    .withDetails(Map.of("freeLimit", freeWebsites));
        }
    }

    /** Pembayaran langganan lunas: perpanjang dari tanggal habis (atau dari sekarang jika sudah lewat), lalu buka kunci. */
    @Transactional
    public void extendSubscription(UUID userId, int days) {
        jdbc.sql("""
                        INSERT INTO billing_accounts (user_id, subscription_end) VALUES (:u, :end)
                        ON CONFLICT (user_id) DO UPDATE
                           SET subscription_end = greatest(coalesce(billing_accounts.subscription_end, :now), :now)
                                                  + make_interval(days => :days),
                               updated_at = now()""")
                .param("u", userId)
                .param("now", Timestamp.from(clock.instant()))
                .param("end", Timestamp.from(clock.instant().plus(Duration.ofDays(days))))
                .param("days", days)
                .update();
        List<UUID> unlocked = jdbc.sql("""
                        UPDATE projects SET billing_locked = false
                         WHERE created_by = :u AND billing_locked RETURNING id""")
                .param("u", userId).query(UUID.class).list();
        if (!unlocked.isEmpty()) {
            // shortcut: website yang sebelumnya dimatikan manual oleh pemiliknya ikut hidup lagi; simpan status lama
            // per situs jika ini jadi keluhan.
            jdbc.sql("""
                            UPDATE sites SET status = 'online', updated_at = now()
                             WHERE project_id IN (:ids) AND status = 'offline' AND current_release_id IS NOT NULL""")
                    .param("ids", unlocked).update();
        }
    }

    /** Mengunci website dari masa langganan milik akun yang langganannya sudah habis. */
    @Scheduled(fixedDelayString = "${app.billing.lock-check-interval:PT10M}", initialDelayString = "PT1M")
    @Transactional
    public int lockExpired() {
        List<UUID> locked = jdbc.sql("""
                        UPDATE projects p SET billing_locked = true
                          FROM billing_accounts b
                         WHERE p.created_by = b.user_id
                           AND p.created_with_plan = 'subscription'
                           AND NOT p.billing_locked
                           AND (b.subscription_end IS NULL OR b.subscription_end <= :now)
                        RETURNING p.id""")
                .param("now", Timestamp.from(clock.instant()))
                .query(UUID.class).list();
        if (!locked.isEmpty()) {
            jdbc.sql("UPDATE sites SET status = 'offline', updated_at = now() WHERE project_id IN (:ids) AND status = 'online'")
                    .param("ids", locked).update();
            log.info("{} website dikunci karena langganan pemiliknya habis", locked.size());
        }
        return locked.size();
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }

    private record Account(int freeUsed, Instant subscriptionEnd) {
        boolean active(Instant now) {
            return subscriptionEnd != null && subscriptionEnd.isAfter(now);
        }
    }
}
