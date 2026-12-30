package com.aris.templateapp.billing;

import java.util.Arrays;
import java.util.Optional;

/** Paket langganan. Harga dari konfigurasi ({@code SUBSCRIPTION_PRICE_*}); lama langganan tetap di sini. */
public enum SubscriptionPlan {
    MONTHLY("monthly", 1, 30, "1 bulan"),
    QUARTERLY("quarterly", 3, 90, "3 bulan"),
    YEARLY("yearly", 12, 365, "1 tahun");

    private final String id;
    private final int months;
    private final int days;
    private final String label;

    SubscriptionPlan(String id, int months, int days, String label) {
        this.id = id;
        this.months = months;
        this.days = days;
        this.label = label;
    }

    public String id() {
        return id;
    }

    public int months() {
        return months;
    }

    public int days() {
        return days;
    }

    public String label() {
        return label;
    }

    public static Optional<SubscriptionPlan> of(String id) {
        return Arrays.stream(values()).filter(p -> p.id.equals(id)).findFirst();
    }
}
