package com.aris.templateapp.ui.billing;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.DialogFragment;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.aris.templateapp.R;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.dto.BillingSummaryDto;
import com.aris.templateapp.databinding.DialogSubscriptionBinding;
import com.aris.templateapp.databinding.ItemSubscriptionPlanBinding;
import com.aris.templateapp.ui.common.ErrorMessages;
import com.aris.templateapp.ui.editor.FullScreenDialogs;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;
import java.util.List;
import java.util.Locale;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Layar Langganan: pilih paket 1 bulan / 3 bulan / 1 tahun (harga dari server), lalu bayar lewat {@link PaymentSheet}.
 * Dibuka dari Pengaturan dan dari pop-up jatah habis. Hasil lunas diteruskan ke layar pembuka lewat Fragment Result
 * {@link PaymentSheet#RESULT_PAID}, jadi dialog Terbitkan tetap bisa menerbitkan ulang otomatis.
 */
@AndroidEntryPoint
public class SubscriptionDialog extends DialogFragment {

    public static final String TAG = "SubscriptionDialog";
    private static final String STATE_PLAN = "plan";

    private DialogSubscriptionBinding binding;
    private PaymentViewModel viewModel;
    @Nullable
    private BillingSummaryDto summary;
    @Nullable
    private String selectedPlan;

    public static void show(Fragment host) {
        if (host.getChildFragmentManager().findFragmentByTag(TAG) == null) {
            new SubscriptionDialog().show(host.getChildFragmentManager(), TAG);
        }
    }

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setStyle(STYLE_NORMAL, R.style.Theme_App_FullScreenDialog);
        if (savedInstanceState != null) {
            selectedPlan = savedInstanceState.getString(STATE_PLAN);
        }
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = DialogSubscriptionBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        binding.toolbar.setNavigationOnClickListener(v -> dismiss());
        viewModel = new ViewModelProvider(this).get(PaymentViewModel.class);
        viewModel.getSummary().observe(getViewLifecycleOwner(), this::render);
        binding.subscribeButton.setOnClickListener(v -> subscribe());
        // Lunas di lembar bayar: teruskan ke layar pembuka (mis. Terbitkan ulang), lalu tampilkan status terbaru.
        getChildFragmentManager().setFragmentResultListener(PaymentSheet.RESULT_PAID, getViewLifecycleOwner(),
                (key, result) -> {
                    getParentFragmentManager().setFragmentResult(PaymentSheet.RESULT_PAID, new Bundle());
                    viewModel.loadSummary();
                });
        if (viewModel.getSummary().getValue() == null) {
            viewModel.loadSummary();
        }
    }

    @Override
    public void onStart() {
        super.onStart();
        FullScreenDialogs.apply(this, binding.getRoot());
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString(STATE_PLAN, selectedPlan);
    }

    private void render(Resource<BillingSummaryDto> result) {
        BillingSummaryDto data = result.getData();
        if (result.getStatus() == Resource.Status.LOADING && summary == null) {
            binding.state.showLoading();
        } else if (result.getStatus() == Resource.Status.ERROR || data == null || data.plans == null) {
            if (summary == null) {
                binding.state.showError(ErrorMessages.forError(requireContext(), result.getError()),
                        () -> viewModel.loadSummary());
            }
        } else {
            summary = data;
            binding.state.hide();
            // Tersembunyi sampai paket termuat: tanpa paket tombolnya kosong (hanya ikon).
            binding.bottomBar.setVisibility(View.VISIBLE);
            bind(data);
        }
    }

    private void bind(BillingSummaryDto data) {
        if (data.subscriptionEnd != null) {
            String end = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)
                    .withLocale(Locale.forLanguageTag("id-ID"))
                    .format(Instant.parse(data.subscriptionEnd).atZone(ZoneId.systemDefault()));
            binding.status.setText(getString(data.subscriptionActive
                    ? R.string.subscription_status_active : R.string.subscription_status_ended, end));
        } else {
            binding.status.setText(getString(R.string.subscription_status_free,
                    Math.min(data.freeUsed, data.freeLimit), data.freeLimit));
        }
        BillingSummaryDto.Plan best = PlanPricing.best(data.plans);
        if (selectedPlan == null || PlanPricing.find(data.plans, selectedPlan) == null) {
            selectedPlan = (best != null ? best : data.plans.get(0)).id;
        }
        binding.plans.removeAllViews();
        for (BillingSummaryDto.Plan plan : data.plans) {
            ItemSubscriptionPlanBinding item = ItemSubscriptionPlanBinding.inflate(getLayoutInflater(), binding.plans, true);
            item.name.setText(name(plan));
            item.price.setText(Rupiah.format(plan.price));
            item.detail.setText(plan.months == 1
                    ? getString(R.string.subscription_detail_single, plan.days)
                    : getString(R.string.subscription_detail_multi,
                    Rupiah.format(Math.round((double) plan.price / plan.months))));
            int saving = PlanPricing.savingPercent(data.plans, plan);
            if (saving > 0) {
                item.badge.setVisibility(View.VISIBLE);
                item.badge.setText(getString(R.string.subscription_badge_save, saving));
            }
            boolean selected = plan.id.equals(selectedPlan);
            item.getRoot().setChecked(selected);
            item.getRoot().setStrokeWidth(getResources().getDimensionPixelSize(
                    selected ? R.dimen.border_width_selected : R.dimen.border_width));
            item.check.setVisibility(selected ? View.VISIBLE : View.INVISIBLE);
            item.getRoot().setOnClickListener(v -> {
                selectedPlan = plan.id;
                bind(data);
            });
        }
        BillingSummaryDto.Plan plan = PlanPricing.find(data.plans, selectedPlan);
        binding.subscribeButton.setEnabled(plan != null);
        if (plan != null) {
            binding.subscribeButton.setText(getString(data.subscriptionActive
                    ? R.string.subscription_cta_renew : R.string.subscription_cta, label(plan), Rupiah.format(plan.price)));
        }
    }

    private void subscribe() {
        BillingSummaryDto.Plan plan = summary == null ? null : PlanPricing.find(summary.plans, selectedPlan);
        if (plan != null) {
            PaymentSheet.showSubscription(this, plan.id, label(plan), plan.days, plan.price);
        }
    }

    /** Judul kartu: "1 Bulan", "3 Bulan", "1 Tahun". */
    private String name(BillingSummaryDto.Plan plan) {
        return plan.months % 12 == 0
                ? getString(R.string.subscription_name_years, plan.months / 12)
                : getString(R.string.subscription_name_months, plan.months);
    }

    /** Di dalam kalimat: "1 bulan", "1 tahun". */
    private String label(BillingSummaryDto.Plan plan) {
        return plan.months % 12 == 0
                ? getString(R.string.subscription_label_years, plan.months / 12)
                : getString(R.string.subscription_label_months, plan.months);
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }

    /** Hitungan hemat dipisah dari layar agar bisa dites tanpa Android. */
    static final class PlanPricing {

        private PlanPricing() {
        }

        @Nullable
        static BillingSummaryDto.Plan find(List<BillingSummaryDto.Plan> plans, @Nullable String id) {
            for (BillingSummaryDto.Plan plan : plans) {
                if (plan.id.equals(id)) {
                    return plan;
                }
            }
            return null;
        }

        /**
         * Persen hemat dibanding membayar paket 1 bulan berulang kali. 0 jika tidak lebih murah (atau tidak ada paket
         * 1 bulan), jadi badge "Hemat" hanya muncul untuk paket yang benar-benar lebih murah.
         */
        static int savingPercent(List<BillingSummaryDto.Plan> plans, BillingSummaryDto.Plan plan) {
            BillingSummaryDto.Plan monthly = null;
            for (BillingSummaryDto.Plan p : plans) {
                if (p.months == 1) {
                    monthly = p;
                }
            }
            if (monthly == null || plan.months <= 1) {
                return 0;
            }
            long normal = (long) monthly.price * plan.months;
            return (int) Math.max(0, Math.round(100.0 * (normal - plan.price) / normal));
        }

        /** Paket dengan hemat terbesar; null jika tidak ada yang lebih murah dari bulanan. */
        @Nullable
        static BillingSummaryDto.Plan best(List<BillingSummaryDto.Plan> plans) {
            BillingSummaryDto.Plan best = null;
            int bestSaving = 0;
            for (BillingSummaryDto.Plan plan : plans) {
                int saving = savingPercent(plans, plan);
                if (saving > bestSaving) {
                    best = plan;
                    bestSaving = saving;
                }
            }
            return best;
        }
    }
}
