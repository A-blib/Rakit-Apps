package com.aris.templateapp.data.remote.dto;

import androidx.annotation.Nullable;

/** Satu order pembayaran. {@code status}: pending, paid, expired, failed. */
public class PaymentOrderDto {
    public static final String PAID = "paid";
    public static final String PENDING = "pending";

    public String orderCode;
    /** subscription atau template */
    public String type;
    @Nullable
    public String templateId;
    public int amount;
    public String status;
    /** Halaman bayar Midtrans Snap. */
    @Nullable
    public String redirectUrl;
    @Nullable
    public String paymentType;
}
