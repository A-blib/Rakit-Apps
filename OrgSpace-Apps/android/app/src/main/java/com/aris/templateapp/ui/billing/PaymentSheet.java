package com.aris.templateapp.ui.billing;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.aris.templateapp.BuildConfig;
import com.aris.templateapp.R;
import com.aris.templateapp.databinding.SheetPaymentBinding;
import com.aris.templateapp.ui.common.ErrorMessages;
import com.google.android.material.bottomsheet.BottomSheetDialogFragment;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Bayar langganan atau template premium (demo-payment-gateway.md bagian 3 & 7). Halaman Midtrans dibuka di Custom Tab;
 * saat user kembali, status ditanyakan ke server. Hasil lunas dikirim ke layar induk lewat Fragment Result
 * {@link #RESULT_PAID}.
 */
@AndroidEntryPoint
public class PaymentSheet extends BottomSheetDialogFragment {

    public static final String TAG = "PaymentSheet";
    /** Fragment Result di childFragmentManager layar induk; dikirim sekali saat pembayaran lunas. */
    public static final String RESULT_PAID = "payment_paid";

    private static final String ARG_TEMPLATE_ID = "template_id";
    private static final String ARG_TEMPLATE_NAME = "template_name";
    private static final String ARG_AMOUNT = "amount";
    private static final String ARG_PLAN = "plan";
    private static final String ARG_PLAN_LABEL = "plan_label";
    private static final String ARG_PLAN_DAYS = "plan_days";

    private SheetPaymentBinding binding;
    private PaymentViewModel viewModel;
    @Nullable
    private String templateId;
    @Nullable
    private String plan;
    private boolean resultSent;
    private boolean openedBrowser;

    /**
     * Langganan paket yang sudah dipilih di layar Langganan ({@link SubscriptionDialog}); halaman bayar langsung
     * dibuka tanpa tombol konfirmasi lagi.
     */
    public static void showSubscription(Fragment host, String plan, String planLabel, int days, int price) {
        Bundle args = new Bundle();
        args.putString(ARG_PLAN, plan);
        args.putString(ARG_PLAN_LABEL, planLabel);
        args.putInt(ARG_PLAN_DAYS, days);
        args.putInt(ARG_AMOUNT, price);
        show(host, args);
    }

    public static void showTemplate(Fragment host, String templateId, String templateName, int price) {
        Bundle args = new Bundle();
        args.putString(ARG_TEMPLATE_ID, templateId);
        args.putString(ARG_TEMPLATE_NAME, templateName);
        args.putInt(ARG_AMOUNT, price);
        show(host, args);
    }

    private static void show(Fragment host, Bundle args) {
        if (host.getChildFragmentManager().findFragmentByTag(TAG) != null) {
            return;
        }
        PaymentSheet sheet = new PaymentSheet();
        sheet.setArguments(args);
        sheet.show(host.getChildFragmentManager(), TAG);
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = SheetPaymentBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        Bundle args = requireArguments();
        templateId = args.getString(ARG_TEMPLATE_ID);
        plan = args.getString(ARG_PLAN);
        viewModel = new ViewModelProvider(this).get(PaymentViewModel.class);

        if (templateId == null) {
            binding.title.setText(R.string.payment_subscription_title);
            binding.body.setText(getString(R.string.payment_subscription_plan_body,
                    args.getString(ARG_PLAN_LABEL, ""), args.getInt(ARG_PLAN_DAYS)));
        } else {
            binding.title.setText(R.string.payment_template_title);
            binding.body.setText(getString(R.string.payment_template_body, args.getString(ARG_TEMPLATE_NAME, "")));
        }
        setAmount(args.getInt(ARG_AMOUNT));

        binding.payButton.setOnClickListener(v -> {
            PaymentViewModel.State state = viewModel.getState().getValue();
            if (state != null && state.phase == PaymentViewModel.Phase.PAID) {
                dismiss();
            } else {
                viewModel.pay(templateId, plan);
            }
        });
        binding.checkButton.setOnClickListener(v -> viewModel.check(true));
        binding.copyLinkButton.setOnClickListener(v -> copyLink());
        viewModel.getState().observe(getViewLifecycleOwner(), this::render);
        viewModel.getOpenUrl().observe(getViewLifecycleOwner(), event -> {
            String url = event.getContentIfNotHandled();
            if (url != null) {
                openPaymentPage(url);
            }
        });
        if (templateId == null && savedInstanceState == null) {
            viewModel.pay(null, plan);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        // Kembali dari halaman bayar: tanyakan status tanpa menunggu user menekan tombol.
        if (openedBrowser) {
            viewModel.check(false);
        }
    }

    private void setAmount(int amount) {
        binding.amount.setText(Rupiah.format(amount));
        binding.amount.setTag(amount);
        PaymentViewModel.State state = viewModel.getState().getValue();
        if (state == null || state.phase == PaymentViewModel.Phase.IDLE) {
            binding.payButton.setText(getString(R.string.payment_pay, Rupiah.format(amount)));
        }
    }

    private void render(PaymentViewModel.State state) {
        boolean working = state.phase == PaymentViewModel.Phase.WORKING;
        binding.progress.setVisibility(working ? View.VISIBLE : View.GONE);
        binding.payButton.setEnabled(!working);
        boolean waiting = state.phase == PaymentViewModel.Phase.WAITING;
        binding.checkButton.setVisibility(waiting ? View.VISIBLE : View.GONE);
        binding.copyLinkButton.setVisibility(BuildConfig.DEBUG && waiting ? View.VISIBLE : View.GONE);

        switch (state.phase) {
            case WAITING:
                showStatus(state.error != null ? ErrorMessages.forError(requireContext(), state.error)
                        : getString(state.checkedPending ? R.string.payment_still_pending : R.string.payment_waiting), false);
                binding.payButton.setText(R.string.payment_open_again);
                break;
            case PAID:
                showStatus(getString(R.string.payment_paid), false);
                binding.payButton.setText(R.string.payment_done);
                if (!resultSent) {
                    resultSent = true;
                    getParentFragmentManager().setFragmentResult(RESULT_PAID, new Bundle());
                }
                break;
            case FAILED:
                showStatus(state.error != null ? ErrorMessages.forError(requireContext(), state.error)
                        : getString(R.string.payment_expired), true);
                binding.payButton.setText(R.string.payment_try_again);
                break;
            case IDLE:
            case WORKING:
            default:
                binding.status.setVisibility(View.GONE);
                break;
        }
    }

    private void showStatus(String text, boolean error) {
        binding.status.setVisibility(View.VISIBLE);
        binding.status.setText(text);
        binding.status.setTextColor(requireContext().getColor(error ? R.color.color_error : R.color.color_muted));
    }

    private void openPaymentPage(String url) {
        openedBrowser = true;
        try {
            new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(requireContext(), Uri.parse(url));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(requireContext(), R.string.payment_no_browser, Toast.LENGTH_LONG).show();
        }
    }

    private void copyLink() {
        PaymentViewModel.State state = viewModel.getState().getValue();
        if (state == null || state.order == null || state.order.redirectUrl == null) {
            return;
        }
        ClipboardManager clipboard = (ClipboardManager) requireContext().getSystemService(Context.CLIPBOARD_SERVICE);
        clipboard.setPrimaryClip(ClipData.newPlainText("Link pembayaran", state.order.redirectUrl));
        Toast.makeText(requireContext(), R.string.payment_link_copied, Toast.LENGTH_SHORT).show();
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
