package com.aris.templateapp.ui.billing;

import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;

import com.aris.templateapp.R;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;

/** Pop-up "Jatah website gratis habis / langganan habis" saat server membalas SUBSCRIPTION_REQUIRED. */
public final class BillingDialogs {

    public static final String SUBSCRIPTION_REQUIRED = "SUBSCRIPTION_REQUIRED";

    private BillingDialogs() {
    }

    /**
     * @param serverMessage pesan dari server (menyebut jatah gratis habis atau langganan habis)
     */
    public static void askSubscribe(Fragment host, @Nullable String serverMessage) {
        new MaterialAlertDialogBuilder(host.requireContext())
                .setTitle(R.string.billing_limit_title)
                .setMessage(serverMessage)
                .setPositiveButton(R.string.billing_subscribe, (d, w) -> PaymentSheet.showSubscription(host))
                .setNegativeButton(R.string.action_cancel, null)
                .show();
    }
}
