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
}
