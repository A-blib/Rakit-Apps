package com.aris.templateapp.billing;

import com.aris.templateapp.billing.dto.AdminRevenueResponse;
import com.aris.templateapp.billing.dto.BillingSummaryResponse;
import com.aris.templateapp.billing.dto.PaymentOrderResponse;
import com.aris.templateapp.billing.dto.SubscriptionOrderRequest;
import com.aris.templateapp.billing.dto.ProviderEarningsResponse;
import com.aris.templateapp.billing.dto.TemplatePricingRequest;
import com.aris.templateapp.billing.dto.TemplatePricingResponse;
import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.config.OpenApiConfig;
import com.aris.templateapp.provider.ProviderAccess;
import com.aris.templateapp.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@Tag(name = "Langganan & Pembayaran", description = "Jatah website, langganan, template premium (Midtrans Snap)")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class BillingController {

    private final BillingService billing;
    private final PaymentService payments;
    private final AdminRevenueQueries adminRevenue;
    private final ProviderAccess providerAccess;
    private final CurrentUser currentUser;
    private final JdbcClient jdbc;

    @Operation(summary = "Jatah website gratis & status langganan akun sendiri")
    @GetMapping("/billing/me")
    public BillingSummaryResponse me() {
        return billing.summary(currentUser.id());
    }

    @Operation(summary = "Buat pembayaran langganan", description = "Body {\"plan\": \"monthly\" | \"quarterly\" | "
            + "\"yearly\"}; tanpa body = monthly. Balasan berisi redirectUrl halaman bayar Midtrans.")
    @PostMapping("/payments/subscription")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentOrderResponse subscribe(@RequestBody(required = false) SubscriptionOrderRequest request) {
        String planId = request == null || request.plan() == null ? SubscriptionPlan.MONTHLY.id() : request.plan();
        SubscriptionPlan plan = SubscriptionPlan.of(planId)
                .orElseThrow(() -> new ApiException(ErrorCode.VALIDATION_ERROR, "Paket langganan tidak dikenal."));
        return payments.createSubscription(currentUser.id(), plan);
    }

    @Operation(summary = "Buat pembayaran beli template premium")
    @PostMapping("/payments/templates/{id}")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentOrderResponse buyTemplate(@PathVariable UUID id) {
        return payments.createTemplatePurchase(currentUser.id(), id);
    }

    @Operation(summary = "Status pembayaran milik sendiri", description = "Order pending ditanyakan ulang ke Midtrans.")
    @GetMapping("/payments/{orderCode}")
    public PaymentOrderResponse order(@PathVariable String orderCode) {
        return payments.get(currentUser.id(), orderCode);
    }

    @Operation(summary = "Webhook notifikasi Midtrans", description = "Publik; ditolak 401 jika signature_key tidak sah.")
    @PostMapping("/payments/midtrans/notification")
    public Map<String, String> notification(@RequestBody Map<String, Object> body) {
        payments.handleNotification(body);
        return Map.of("status", "ok");
    }

    @Operation(summary = "Ringkasan penjualan template premium provider")
    @GetMapping("/providers/me/earnings")
    public ProviderEarningsResponse earnings() {
        UUID userId = currentUser.id();
        providerAccess.requireActive(userId);
        return payments.earnings(userId);
    }

    @Operation(summary = "Admin: pendapatan OrgSpace (langganan + fee template premium)")
    @GetMapping("/admin/revenue")
    public AdminRevenueResponse revenue() {
        return adminRevenue.revenue();
    }

    @Operation(summary = "Jadikan template milik sendiri gratis atau premium")
    @PatchMapping("/providers/me/templates/{id}/pricing")
    @Transactional
    public TemplatePricingResponse pricing(@PathVariable UUID id, @Valid @RequestBody TemplatePricingRequest request) {
        UUID userId = currentUser.id();
        providerAccess.requireActive(userId);
        if (request.premium() && request.price() == null) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, "Isi harga template premium.");
        }
        Integer price = request.premium() ? request.price() : null;
        int updated = jdbc.sql("UPDATE templates SET is_premium = :premium, price = :price, updated_at = now() "
                        + "WHERE id = :id AND provider_id = :u")
                .param("premium", request.premium()).param("price", price).param("id", id).param("u", userId)
                .update();
        if (updated == 0) {
            throw new ApiException(ErrorCode.NOT_FOUND, "Template tidak ditemukan.");
        }
        return new TemplatePricingResponse(request.premium(), price);
    }
}
