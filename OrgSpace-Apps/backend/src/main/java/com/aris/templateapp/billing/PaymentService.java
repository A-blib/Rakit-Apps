package com.aris.templateapp.billing;

import com.aris.templateapp.billing.dto.PaymentOrderResponse;
import com.aris.templateapp.billing.dto.ProviderEarningsResponse;
import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.gallery.TemplatePackageService;
import com.aris.templateapp.template.Template;
import com.aris.templateapp.user.User;
import com.aris.templateapp.user.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Order pembayaran langganan & template premium lewat Midtrans Snap (demo-payment-gateway.md bagian 3 & 6).
 * Status lunas hanya berasal dari status yang ditanyakan langsung ke Midtrans: lewat webhook bertanda tangan sah, atau
 * saat app menanyakan status order (cadangan jika webhook tidak sampai ke laptop).
 */
@Slf4j
@Service
public class PaymentService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final JdbcClient jdbc;
    private final MidtransClient midtrans;
    private final BillingService billing;
    private final TemplatePackageService templates;
    private final UserRepository users;
    private final Clock clock;
    private final int feePercent;
    private final String timezone;

    public PaymentService(JdbcClient jdbc, MidtransClient midtrans, BillingService billing,
                          TemplatePackageService templates, UserRepository users, Clock clock,
                          @Value("${app.billing.platform-fee-percent:10}") int feePercent,
                          @Value("${app.timezone}") String timezone) {
        this.jdbc = jdbc;
        this.midtrans = midtrans;
        this.billing = billing;
        this.templates = templates;
        this.users = users;
        this.clock = clock;
        this.feePercent = feePercent;
        this.timezone = timezone;
    }

    @Transactional
    public PaymentOrderResponse createSubscription(UUID userId, SubscriptionPlan plan) {
        return create(userId, "subscription", null, billing.price(plan), 0, "Langganan OrgSpace " + plan.label(),
                plan.days());
    }

    @Transactional
    public PaymentOrderResponse createTemplatePurchase(UUID userId, UUID templateId) {
        Template template = templates.visible(templateId);
        if (!template.isPremium() || template.getProviderId().equals(userId) || billing.hasPurchased(userId, templateId)) {
            throw new ApiException(ErrorCode.ALREADY_PURCHASED, template.isPremium()
                    ? "Kamu sudah bisa memakai template ini." : "Template ini gratis.");
        }
        int price = template.getPrice();
        return create(userId, "template", templateId, price, price * feePercent / 100, "Template " + template.getName(),
                null);
    }

    /** Status order milik user. Order yang masih pending ditanyakan ke Midtrans dulu. */
    @Transactional
    public PaymentOrderResponse get(UUID userId, String orderCode) {
        Order order = find(orderCode).filter(o -> o.userId().equals(userId))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Pembayaran tidak ditemukan."));
        if ("pending".equals(order.status())) {
            sync(orderCode);
        }
        return response(orderCode);
    }

    /** Webhook Midtrans. Tanda tangan dicek, lalu status diambil ulang dari Midtrans (isi webhook tidak dipercaya). */
    @Transactional
    public void handleNotification(Map<String, Object> body) {
        String orderId = string(body.get("order_id"));
        if (!midtrans.validSignature(orderId, string(body.get("status_code")), string(body.get("gross_amount")),
                string(body.get("signature_key")))) {
            throw new ApiException(ErrorCode.INVALID_SIGNATURE);
        }
        if (find(orderId).isEmpty()) {
            // Order dari aplikasi lain di akun Midtrans yang sama: abaikan, balas 200 agar tidak dikirim ulang.
            log.info("Notifikasi Midtrans untuk order tidak dikenal: {}", orderId);
            return;
        }
        sync(orderId);
    }

    @Transactional(readOnly = true)
    public ProviderEarningsResponse earnings(UUID providerId) {
        List<ProviderEarningsResponse.TemplateEarnings> perTemplate = jdbc.sql("""
                        SELECT t.id, t.name, count(o.id) AS sales, coalesce(sum(o.amount - o.platform_fee), 0) AS net
                          FROM templates t
                          LEFT JOIN payment_orders o ON o.template_id = t.id AND o.type = 'template' AND o.status = 'paid'
                         WHERE t.provider_id = :p
                         GROUP BY t.id, t.name, t.is_premium
                        HAVING t.is_premium OR count(o.id) > 0
                         ORDER BY net DESC, t.name""")
                .param("p", providerId)
                .query((rs, row) -> new ProviderEarningsResponse.TemplateEarnings(rs.getObject("id", UUID.class),
                        rs.getString("name"), rs.getLong("sales"), rs.getLong("net")))
                .list();
        // Bulan tanpa penjualan tetap ada (0) agar grafik tidak meloncati bulan.
        List<ProviderEarningsResponse.MonthlyEarnings> months = jdbc.sql("""
                        SELECT to_char(m.month, 'YYYY-MM') AS month, coalesce(sum(o.amount - o.platform_fee), 0) AS net
                          FROM (SELECT date_trunc('month', now() AT TIME ZONE :zone) - make_interval(months => n) AS month
                                  FROM generate_series(0, 5) n) m
                          LEFT JOIN (payment_orders o JOIN templates t ON t.id = o.template_id AND t.provider_id = :p)
                            ON o.type = 'template' AND o.status = 'paid'
                           AND date_trunc('month', o.paid_at AT TIME ZONE :zone) = m.month
                         GROUP BY m.month
                         ORDER BY m.month""")
                .param("p", providerId).param("zone", timezone)
                .query((rs, row) -> new ProviderEarningsResponse.MonthlyEarnings(rs.getString("month"), rs.getLong("net")))
                .list();
        return jdbc.sql("""
                        SELECT count(*) AS sales, coalesce(sum(o.amount), 0) AS gross, coalesce(sum(o.platform_fee), 0) AS fee
                          FROM payment_orders o JOIN templates t ON t.id = o.template_id
                         WHERE t.provider_id = :p AND o.type = 'template' AND o.status = 'paid'""")
                .param("p", providerId)
                .query((rs, row) -> new ProviderEarningsResponse(rs.getLong("sales"), rs.getLong("gross"),
                        rs.getLong("fee"), rs.getLong("gross") - rs.getLong("fee"), feePercent,
                        months, perTemplate))
                .single();
    }

    private PaymentOrderResponse create(UUID userId, String type, UUID templateId, int amount, int fee, String item,
                                        Integer subscriptionDays) {
        User user = users.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        String code = "OS" + (type.equals("subscription") ? "S" : "T") + "-" + randomCode();
        jdbc.sql("""
                        INSERT INTO payment_orders (order_code, user_id, type, template_id, amount, platform_fee,
                                                    subscription_days)
                        VALUES (:code, :u, :type, :t, :amount, :fee, :days)""")
                .param("code", code).param("u", userId).param("type", type).param("t", templateId)
                .param("amount", amount).param("fee", fee).param("days", subscriptionDays).update();
        // Gagal di Midtrans = exception, sehingga baris order di atas ikut batal (rollback).
        MidtransClient.Snap snap = midtrans.createSnap(code, amount, item, user.getDisplayName(), user.getEmail());
        jdbc.sql("UPDATE payment_orders SET redirect_url = :url WHERE order_code = :code")
                .param("url", snap.redirectUrl()).param("code", code).update();
        return response(code);
    }

    /** Menyamakan status order dengan Midtrans. Order yang sudah paid tidak pernah turun status. */
    private void sync(String orderCode) {
        MidtransClient.Status status = midtrans.status(orderCode);
        if (status == null) {
            String redirectUrl = jdbc.sql("SELECT redirect_url FROM payment_orders WHERE order_code = :c")
                    .param("c", orderCode).query(String.class).optional().orElse(null);
            status = redirectUrl == null ? null
                    : midtrans.snapStatus(orderCode, redirectUrl.substring(redirectUrl.lastIndexOf('/') + 1));
        }
        if (status == null) {
            return;
        }
        // FOR UPDATE: webhook dan app bisa menanyakan order yang sama bersamaan; efek lunas hanya boleh jalan sekali.
        Order order = jdbc.sql("SELECT * FROM payment_orders WHERE order_code = :c FOR UPDATE")
                .param("c", orderCode).query((rs, row) -> order(rs)).single();
        if (!"pending".equals(order.status())) {
            return;
        }
        String next = switch (status.transactionStatus()) {
            case "settlement" -> "paid";
            case "capture" -> "challenge".equals(status.fraudStatus()) ? "pending" : "paid";
            case "expire" -> "expired";
            case "cancel", "deny", "failure" -> "failed";
            default -> "pending";
        };
        if ("paid".equals(next) && status.grossAmount().compareTo(BigDecimal.valueOf(order.amount())) != 0) {
            log.warn("Nominal Midtrans {} tidak sama dengan order {} ({}); tidak diproses",
                    status.grossAmount(), orderCode, order.amount());
            return;
        }
        if ("pending".equals(next)) {
            return;
        }
        jdbc.sql("""
                        UPDATE payment_orders SET status = :s, payment_type = :pt, gateway_transaction_id = :tx,
                               paid_at = CAST(:paidAt AS timestamptz), updated_at = now()
                         WHERE order_code = :c""")
                .param("s", next).param("pt", status.paymentType()).param("tx", status.transactionId())
                .param("paidAt", "paid".equals(next) ? Timestamp.from(clock.instant()) : null)
                .param("c", orderCode).update();
        if (!"paid".equals(next)) {
            return;
        }
        if ("subscription".equals(order.type())) {
            billing.extendSubscription(order.userId(),
                    order.subscriptionDays() == null ? SubscriptionPlan.MONTHLY.days() : order.subscriptionDays());
        } else {
            jdbc.sql("""
                            INSERT INTO template_purchases (user_id, template_id, order_id) VALUES (:u, :t, :o)
                            ON CONFLICT DO NOTHING""")
                    .param("u", order.userId()).param("t", order.templateId()).param("o", order.id()).update();
        }
        log.info("Pembayaran {} ({}) lunas lewat {}", orderCode, order.type(), status.paymentType());
    }

    private java.util.Optional<Order> find(String orderCode) {
        return orderCode == null ? java.util.Optional.empty()
                : jdbc.sql("SELECT * FROM payment_orders WHERE order_code = :c").param("c", orderCode)
                .query((rs, row) -> order(rs)).optional();
    }

    private PaymentOrderResponse response(String orderCode) {
        return jdbc.sql("SELECT * FROM payment_orders WHERE order_code = :c").param("c", orderCode)
                .query((rs, row) -> {
                    Timestamp paid = rs.getTimestamp("paid_at");
                    return new PaymentOrderResponse(rs.getString("order_code"), rs.getString("type"),
                            rs.getObject("template_id", UUID.class), rs.getInt("amount"), rs.getString("status"),
                            rs.getString("redirect_url"), rs.getString("payment_type"),
                            paid == null ? null : paid.toInstant(), rs.getTimestamp("created_at").toInstant());
                }).single();
    }

    private static Order order(ResultSet rs) throws SQLException {
        return new Order(rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class), rs.getString("type"),
                rs.getObject("template_id", UUID.class), rs.getInt("amount"), rs.getString("status"),
                rs.getObject("subscription_days", Integer.class));
    }

    private static String randomCode() {
        StringBuilder sb = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }

    private static String string(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private record Order(UUID id, UUID userId, String type, UUID templateId, int amount, String status,
                         Integer subscriptionDays) {
    }
}
