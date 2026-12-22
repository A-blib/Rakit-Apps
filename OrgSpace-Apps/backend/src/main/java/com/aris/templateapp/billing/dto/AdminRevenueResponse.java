package com.aris.templateapp.billing.dto;

/**
 * Pendapatan OrgSpace dari pembayaran lunas (dashboard admin). Semua uang masuk ke akun Midtrans OrgSpace;
 * {@code providerShare} adalah bagian provider (harga template − fee) yang masih harus dicairkan ke mereka.
 *
 * @param orgspaceIncome langganan + fee template, yaitu uang yang benar-benar milik OrgSpace
 */
public record AdminRevenueResponse(
        long subscriptionCount,
        long subscriptionAmount,
        long templateSales,
        long templateGross,
        long platformFee,
        long providerShare,
        long orgspaceIncome,
        int feePercent) {
}
