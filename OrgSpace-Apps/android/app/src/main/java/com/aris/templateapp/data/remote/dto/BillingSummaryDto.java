package com.aris.templateapp.data.remote.dto;

import androidx.annotation.Nullable;

/** GET /billing/me: jatah website gratis & status langganan. */
public class BillingSummaryDto {
    public int freeLimit;
    public int freeUsed;
    public boolean subscriptionActive;
    /** ISO-8601; null jika belum pernah berlangganan. */
    @Nullable
    public String subscriptionEnd;
    public int subscriptionPrice;
    public int subscriptionDays;
}
