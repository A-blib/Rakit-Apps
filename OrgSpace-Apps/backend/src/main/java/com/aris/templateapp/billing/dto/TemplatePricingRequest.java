package com.aris.templateapp.billing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** Mengatur template gratis/premium. {@code price} wajib diisi (rupiah) jika premium, diabaikan jika gratis. */
public record TemplatePricingRequest(
        boolean premium,
        @Min(value = 1000, message = "Harga minimal Rp1.000")
        @Max(value = 10_000_000, message = "Harga maksimal Rp10.000.000") Integer price) {
}
