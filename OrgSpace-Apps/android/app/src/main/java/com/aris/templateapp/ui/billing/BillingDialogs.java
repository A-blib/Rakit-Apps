package com.aris.templateapp.ui.billing;

import android.view.LayoutInflater;

import androidx.annotation.Nullable;
import androidx.annotation.StringRes;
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
        show(host, expired ? R.string.billing_expired_title : R.string.billing_limit_title,
                expired ? R.string.billing_expired_body : R.string.billing_limit_body,
                expired ? R.string.billing_benefit_unlock : R.string.billing_benefit_unlimited,
                expired ? R.string.billing_benefit_unlimited : R.string.billing_benefit_free_safe,
                expired ? R.string.billing_renew_now : R.string.billing_subscribe_now);
    }

    /** Sapaan saat app dibuka dan langganan sudah lewat masa aktifnya ({@link ExpiredReminder}). */
    public static void remindEnded(Fragment host) {
        show(host, R.string.billing_ended_title, R.string.billing_ended_body, R.string.billing_benefit_unlock,
                R.string.billing_benefit_unlimited, R.string.billing_ended_button);
    }

    private static void show(Fragment host, @StringRes int title, @StringRes int body, @StringRes int benefitFirst,
                             @StringRes int benefitSecond, @StringRes int button) {
        DialogSubscribePromptBinding binding = DialogSubscribePromptBinding.inflate(
                LayoutInflater.from(host.requireContext()));
        binding.title.setText(title);
        binding.body.setText(body);
        binding.benefitFirst.setText(benefitFirst);
        binding.benefitSecond.setText(benefitSecond);
        binding.subscribeButton.setText(button);

        AlertDialog dialog = new MaterialAlertDialogBuilder(host.requireContext())
                .setView(binding.getRoot())
                .show();
        binding.subscribeButton.setOnClickListener(v -> {
            dialog.dismiss();
            SubscriptionDialog.show(host);
        });
        binding.laterButton.setOnClickListener(v -> dialog.dismiss());
    }
}
