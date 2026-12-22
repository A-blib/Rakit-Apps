package com.aris.templateapp.billing;

import com.aris.templateapp.billing.dto.AdminRevenueResponse;
import com.aris.templateapp.billing.dto.AdminRevenueResponse.Month;
import com.aris.templateapp.billing.dto.AdminRevenueResponse.Payment;
import com.aris.templateapp.billing.dto.AdminRevenueResponse.Share;
import com.aris.templateapp.billing.dto.AdminRevenueResponse.TopTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** Pendapatan OrgSpace untuk dashboard admin; semua angka dari order lunas (kecuali jumlah pelanggan aktif). */
@Component
public class AdminRevenueQueries {

    /** Order sebelum ada pilihan paket (subscription_days kosong) = langganan 30 hari. */
    private static final int LEGACY_DAYS = 30;

    private final JdbcClient jdbc;
    private final int feePercent;
    private final String timezone;

    public AdminRevenueQueries(JdbcClient jdbc, @Value("${app.billing.platform-fee-percent:10}") int feePercent,
                               @Value("${app.timezone}") String timezone) {
        this.jdbc = jdbc;
        this.feePercent = feePercent;
        this.timezone = timezone;
    }

    @Transactional(readOnly = true)
    public AdminRevenueResponse revenue() {
        long activeSubscribers = jdbc.sql("SELECT count(*) FROM billing_accounts WHERE subscription_end > now()")
                .query(Long.class).single();
        List<Month> months = months();
        List<Share> plans = plans();
        List<Share> methods = paymentMethods();
        List<TopTemplate> topTemplates = topTemplates();
        List<Payment> recent = recentPayments();
        return jdbc.sql("""
                        SELECT count(*) FILTER (WHERE type = 'subscription') AS subs,
                               coalesce(sum(amount) FILTER (WHERE type = 'subscription'), 0) AS subs_amount,
                               count(*) FILTER (WHERE type = 'template') AS sales,
                               coalesce(sum(amount) FILTER (WHERE type = 'template'), 0) AS gross,
                               coalesce(sum(platform_fee) FILTER (WHERE type = 'template'), 0) AS fee
                          FROM payment_orders WHERE status = 'paid'""")
                .query((rs, row) -> new AdminRevenueResponse(rs.getLong("subs"), rs.getLong("subs_amount"),
                        rs.getLong("sales"), rs.getLong("gross"), rs.getLong("fee"),
                        rs.getLong("gross") - rs.getLong("fee"), rs.getLong("subs_amount") + rs.getLong("fee"),
                        feePercent, activeSubscribers, months, plans, methods, topTemplates, recent))
                .single();
    }

    /** Bulan tanpa pembayaran tetap ada (0) agar grafik tidak meloncati bulan. */
    private List<Month> months() {
        return jdbc.sql("""
                        SELECT to_char(m.month, 'YYYY-MM') AS month,
                               coalesce(sum(o.amount) FILTER (WHERE o.type = 'subscription'), 0) AS subs,
                               coalesce(sum(o.platform_fee) FILTER (WHERE o.type = 'template'), 0) AS fee
                          FROM (SELECT date_trunc('month', now() AT TIME ZONE :zone) - make_interval(months => n) AS month
                                  FROM generate_series(0, 11) n) m
                          LEFT JOIN payment_orders o ON o.status = 'paid'
                           AND date_trunc('month', o.paid_at AT TIME ZONE :zone) = m.month
                         GROUP BY m.month
                         ORDER BY m.month""")
                .param("zone", timezone)
                .query((rs, row) -> new Month(rs.getString("month"), rs.getLong("subs"), rs.getLong("fee")))
                .list();
    }

    private List<Share> plans() {
        return jdbc.sql("""
                        SELECT coalesce(subscription_days, :legacy) AS days, count(*) AS total, sum(amount) AS amount
                          FROM payment_orders WHERE status = 'paid' AND type = 'subscription'
                         GROUP BY 1 ORDER BY 1""")
                .param("legacy", LEGACY_DAYS)
                .query((rs, row) -> new Share(planLabel(rs.getInt("days")), rs.getLong("total"), rs.getLong("amount")))
                .list();
    }

    private List<Share> paymentMethods() {
        return jdbc.sql("""
                        SELECT coalesce(payment_type, 'lainnya') AS name, count(*) AS total, sum(amount) AS amount
                          FROM payment_orders WHERE status = 'paid'
                         GROUP BY 1 ORDER BY amount DESC, name""")
                .query((rs, row) -> new Share(rs.getString("name"), rs.getLong("total"), rs.getLong("amount")))
                .list();
    }

    private List<TopTemplate> topTemplates() {
        return jdbc.sql("""
                        SELECT t.id, t.name, u.display_name AS provider, count(*) AS sales, sum(o.amount) AS gross,
                               sum(o.platform_fee) AS fee
                          FROM payment_orders o
                          JOIN templates t ON t.id = o.template_id
                          JOIN users u ON u.id = t.provider_id
                         WHERE o.status = 'paid' AND o.type = 'template'
                         GROUP BY t.id, t.name, u.display_name
                         ORDER BY gross DESC, t.name LIMIT 5""")
                .query((rs, row) -> new TopTemplate(rs.getObject("id", UUID.class), rs.getString("name"),
                        rs.getString("provider"), rs.getLong("sales"), rs.getLong("gross"), rs.getLong("fee")))
                .list();
    }

    private List<Payment> recentPayments() {
        return jdbc.sql("""
                        SELECT o.order_code, o.type, t.name AS template, coalesce(o.subscription_days, :legacy) AS days,
                               u.display_name AS buyer, o.amount, o.platform_fee, o.payment_type, o.paid_at
                          FROM payment_orders o
                          JOIN users u ON u.id = o.user_id
                          LEFT JOIN templates t ON t.id = o.template_id
                         WHERE o.status = 'paid'
                         ORDER BY o.paid_at DESC LIMIT 10""")
                .param("legacy", LEGACY_DAYS)
                .query((rs, row) -> {
                    boolean subscription = "subscription".equals(rs.getString("type"));
                    return new Payment(rs.getString("order_code"), rs.getString("type"),
                            subscription ? planLabel(rs.getInt("days")) : rs.getString("template"),
                            rs.getString("buyer"), rs.getLong("amount"),
                            subscription ? rs.getLong("amount") : rs.getLong("platform_fee"),
                            rs.getString("payment_type"), rs.getTimestamp("paid_at").toInstant());
                })
                .list();
    }

    private static String planLabel(int days) {
        return Arrays.stream(SubscriptionPlan.values()).filter(p -> p.days() == days).findFirst()
                .map(SubscriptionPlan::label).orElse(days + " hari");
    }
}
