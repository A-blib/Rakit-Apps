package com.aris.templateapp.billing.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * Satu order pembayaran.
 *
 * @param type        subscription atau template
 * @param status      pending, paid, expired, failed
 * @param redirectUrl halaman bayar Midtrans Snap yang dibuka app di browser
 */
public record PaymentOrderResponse(
        String orderCode,
        String type,
        UUID templateId,
        int amount,
        String status,
        String redirectUrl,
        String paymentType,
        Instant paidAt,
        Instant createdAt) {
}
