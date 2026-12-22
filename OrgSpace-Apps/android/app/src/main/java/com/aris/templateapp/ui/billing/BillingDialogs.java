package com.aris.templateapp.ui.billing;

import android.view.LayoutInflater;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import androidx.fragment.app.Fragment;

import com.aris.templateapp.R;
import com.aris.templateapp.databinding.DialogSubscribePromptBinding;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;

/**
 * Pop-up ajakan langganan (robot + copy) saat server menolak karena jatah website gratis habis
 * ({@link #SUBSCRIPTION_REQUIRED}) atau website dikunci karena langganan berakhir ({@link #SUBSCRIPTION_EXPIRED}).
 */
public final class BillingDialogs {

    public static final String SUBSCRIPTION_REQUIRED = "SUBSCRIPTION_REQUIRED";
    public static final String SUBSCRIPTION_EXPIRED = "SUBSCRIPTION_EXPIRED";

    private BillingDialogs() {
    }

    /** true jika kode error server perlu dijawab dengan pop-up langganan. */
    public static boolean needsSubscription(@Nullable String errorCode) {
        return SUBSCRIPTION_REQUIRED.equals(errorCode) || SUBSCRIPTION_EXPIRED.equals(errorCode);
    }

    /** @param errorCode {@link #SUBSCRIPTION_REQUIRED} atau {@link #SUBSCRIPTION_EXPIRED} */
    public static void askSubscribe(Fragment host, @Nullable String errorCode) {
        boolean expired = SUBSCRIPTION_EXPIRED.equals(errorCode);
        DialogSubscribePromptBinding binding = DialogSubscribePromptBinding.inflate(
                LayoutInflater.from(host.requireContext()));
        binding.title.setText(expired ? R.string.billing_expired_title : R.string.billing_limit_title);
        binding.body.setText(expired ? R.string.billing_expired_body : R.string.billing_limit_body);
        binding.benefitFirst.setText(expired ? R.string.billing_benefit_unlock : R.string.billing_benefit_unlimited);
        binding.benefitSecond.setText(expired ? R.string.billing_benefit_unlimited : R.string.billing_benefit_free_safe);
        binding.subscribeButton.setText(expired ? R.string.billing_renew_now : R.string.billing_subscribe_now);

        AlertDialog dialog = new MaterialAlertDialogBuilder(host.requireContext())
                .setView(binding.getRoot())
                .show();
        binding.subscribeButton.setOnClickListener(v -> {
            dialog.dismiss();
            PaymentSheet.showSubscription(host);
        });
        binding.laterButton.setOnClickListener(v -> dialog.dismiss());
    }
}
