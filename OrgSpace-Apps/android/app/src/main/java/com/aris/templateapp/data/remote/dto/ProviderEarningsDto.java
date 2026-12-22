package com.aris.templateapp.data.remote.dto;

/** Ringkasan penjualan template premium provider; netAmount = gross − fee OrgSpace. */
public class ProviderEarningsDto {
    public long sales;
    public long grossAmount;
    public long platformFee;
    public long netAmount;
    public int feePercent;
}
