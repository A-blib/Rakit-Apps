package com.aris.templateapp.billing.dto;

import java.util.List;
import java.util.UUID;

/**
 * Ringkasan penjualan template premium provider. {@code netAmount} = gross − fee OrgSpace.
 *
 * @param months    pendapatan bersih 6 bulan terakhir, urut lama ke baru; yang terakhir = bulan berjalan
 * @param templates template premium atau yang pernah terjual, pendapatan terbesar dulu
 */
public record ProviderEarningsResponse(
        long sales,
        long grossAmount,
        long platformFee,
        long netAmount,
        int feePercent,
        List<MonthlyEarnings> months,
        List<TemplateEarnings> templates) {

    /** @param month "2026-12" */
    public record MonthlyEarnings(String month, long netAmount) {
    }

    public record TemplateEarnings(UUID id, String name, long sales, long netAmount) {
    }
}
