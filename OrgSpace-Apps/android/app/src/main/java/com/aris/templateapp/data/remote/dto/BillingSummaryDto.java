package com.aris.templateapp.data.remote.dto;

import androidx.annotation.Nullable;

import java.util.List;

/** GET /billing/me: jatah website gratis & status langganan. */
public class BillingSummaryDto {
    public int freeLimit;
    public int freeUsed;
    public boolean subscriptionActive;
    /** ISO-8601; null jika belum pernah berlangganan. */
    @Nullable
    public String subscriptionEnd;
    /** Paket langganan urut 1 bulan, 3 bulan, 1 tahun; harga dari server. */
    public List<Plan> plans;

    public static class Plan {
        /** monthly / quarterly / yearly: dikirim balik saat membuat pembayaran. */
        public String id;
        public int months;
        public int days;
        public int price;
    }
}
