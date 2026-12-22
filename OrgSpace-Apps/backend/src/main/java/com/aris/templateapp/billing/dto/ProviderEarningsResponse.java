package com.aris.templateapp.billing.dto;

/** Ringkasan penjualan template premium provider. {@code netAmount} = gross − fee OrgSpace. */
public record ProviderEarningsResponse(
        long sales,
        long grossAmount,
        long platformFee,
        long netAmount,
        int feePercent) {
}
