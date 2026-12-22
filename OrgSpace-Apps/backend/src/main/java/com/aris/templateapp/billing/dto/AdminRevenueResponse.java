package com.aris.templateapp.billing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Pendapatan OrgSpace dari pembayaran lunas (dashboard admin). Semua uang masuk ke akun Midtrans OrgSpace;
 * {@code providerShare} adalah bagian provider (harga template − fee) yang masih harus dicairkan ke mereka.
 *
 * @param orgspaceIncome    langganan + fee template, yaitu uang yang benar-benar milik OrgSpace
 * @param activeSubscribers akun yang langganannya masih berlaku sekarang
 * @param months            12 bulan terakhir, urut lama ke baru; yang terakhir = bulan berjalan
 * @param paymentMethods    jumlah & nominal per metode bayar Midtrans (gopay, dana, qris, ...)
 * @param topTemplates      5 template premium dengan penjualan terbesar
 * @param recentPayments    10 pembayaran lunas terbaru
 */
public record AdminRevenueResponse(
        long subscriptionCount,
        long subscriptionAmount,
        long templateSales,
        long templateGross,
        long platformFee,
        long providerShare,
        long orgspaceIncome,
        int feePercent,
        long activeSubscribers,
        List<Month> months,
        List<Share> plans,
        List<Share> paymentMethods,
        List<TopTemplate> topTemplates,
        List<Payment> recentPayments) {

    /** @param month "2026-12" */
    public record Month(String month, long subscriptionAmount, long platformFee) {
    }

    public record Share(String name, long count, long amount) {
    }

    public record TopTemplate(UUID id, String name, String providerName, long sales, long gross, long platformFee) {
    }

    /**
     * @param type   subscription atau template
     * @param item   nama paket atau template; null jika templatenya sudah dihapus
     * @param income bagian OrgSpace dari pembayaran ini (langganan penuh, atau fee template)
     */
    public record Payment(String orderCode, String type, String item, String userName, long amount, long income,
                          String paymentType, Instant paidAt) {
    }
}
