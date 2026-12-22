package com.aris.templateapp.ui.billing;

import java.text.NumberFormat;
import java.util.Locale;

/** Format harga "Rp25.000" (pemisah ribuan titik). */
public final class Rupiah {

    private static final Locale INDONESIA = Locale.forLanguageTag("id-ID");

    private Rupiah() {
    }

    public static String format(long amount) {
        return "Rp" + NumberFormat.getIntegerInstance(INDONESIA).format(amount);
    }

    /** Untuk sumbu grafik: "500", "20 rb", "1,5 jt". */
    public static String compact(long amount) {
        NumberFormat format = NumberFormat.getNumberInstance(INDONESIA);
        format.setMaximumFractionDigits(1);
        if (amount >= 1_000_000) {
            return format.format(amount / 1_000_000.0) + " jt";
        }
        return amount >= 1_000 ? format.format(amount / 1_000.0) + " rb" : format.format(amount);
    }
}
