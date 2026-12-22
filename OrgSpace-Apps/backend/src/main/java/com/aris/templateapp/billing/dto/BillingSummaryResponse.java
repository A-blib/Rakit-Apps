package com.aris.templateapp.billing.dto;

import java.time.Instant;
import java.util.List;

/**
 * Status jatah website & langganan akun (layar Langganan di app).
 *
 * @param subscriptionEnd null jika belum pernah berlangganan
 */
public record BillingSummaryResponse(
        int freeLimit,
        int freeUsed,
        boolean subscriptionActive,
        Instant subscriptionEnd,
        List<SubscriptionPlanResponse> plans) {
}
