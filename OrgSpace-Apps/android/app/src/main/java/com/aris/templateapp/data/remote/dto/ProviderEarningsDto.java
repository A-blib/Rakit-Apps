package com.aris.templateapp.data.remote.dto;

import java.util.List;

/** Ringkasan penjualan template premium provider; netAmount = gross − fee OrgSpace. */
public class ProviderEarningsDto {
    public long sales;
    public long grossAmount;
    public long platformFee;
    public long netAmount;
    public int feePercent;
    /** 6 bulan terakhir, urut lama ke baru; yang terakhir = bulan berjalan. */
    public List<MonthlyEarnings> months;
    public List<TemplateEarnings> templates;

    public static class MonthlyEarnings {
        /** "2026-12" */
        public String month;
        public long netAmount;
    }

    public static class TemplateEarnings {
        public String id;
        public String name;
        public long sales;
        public long netAmount;
    }
}
