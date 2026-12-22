package com.aris.templateapp.billing.dto;

/** Satu paket langganan untuk layar Langganan di app. {@code id} dikirim balik saat membuat pembayaran. */
public record SubscriptionPlanResponse(String id, int months, int days, int price) {
}
