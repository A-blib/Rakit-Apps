package com.aris.templateapp.ui.provider;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.aris.templateapp.R;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.dto.ProviderEarningsDto;
import com.aris.templateapp.databinding.FragmentEarningsBinding;
import com.aris.templateapp.databinding.ItemRowBinding;
import com.aris.templateapp.ui.billing.Rupiah;
import com.aris.templateapp.ui.common.AreaChartView;
import com.aris.templateapp.ui.common.ErrorMessages;
import com.google.android.material.snackbar.Snackbar;

import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import dagger.hilt.android.AndroidEntryPoint;

/** Tab Pendapatan: total bersih, grafik 6 bulan terakhir, potongan fee, dan rincian per template premium. */
@AndroidEntryPoint
public class EarningsFragment extends Fragment {

    private static final DateTimeFormatter AXIS = DateTimeFormatter.ofPattern("MMM", DownloadTrendChart.INDONESIA);
    private static final DateTimeFormatter DETAIL = DateTimeFormatter.ofPattern("MMMM yyyy", DownloadTrendChart.INDONESIA);

    private FragmentEarningsBinding binding;
    private EarningsViewModel viewModel;

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentEarningsBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        viewModel = new ViewModelProvider(this).get(EarningsViewModel.class);
        binding.chart.setValueFormat(Rupiah::compact, Rupiah::format);
        viewModel.getEarnings().observe(getViewLifecycleOwner(), this::render);
        viewModel.getRefreshFailed().observe(getViewLifecycleOwner(), event -> {
            var error = event.getContentIfNotHandled();
            if (error != null) {
                Snackbar.make(binding.getRoot(), ErrorMessages.forError(requireContext(), error),
                        Snackbar.LENGTH_LONG).show();
            }
        });
    }

    /** Tab ini baru dibuka: penjualan bisa bertambah sejak terakhir dilihat. */
    @Override
    public void onResume() {
        super.onResume();
        viewModel.load();
    }

    private void render(Resource<ProviderEarningsDto> result) {
        if (result.getStatus() == Resource.Status.LOADING) {
            binding.content.setVisibility(View.GONE);
            binding.state.showLoading();
        } else if (result.getData() == null) {
            binding.content.setVisibility(View.GONE);
            binding.state.showError(ErrorMessages.forError(requireContext(), result.getError()), () -> viewModel.load());
        } else {
            binding.state.hide(binding.content, () -> bind(result.getData()));
        }
    }

    private void bind(ProviderEarningsDto data) {
        binding.net.setText(Rupiah.format(data.netAmount));
        bindMonths(data.months);

        binding.summary.removeAllViews();
        addInfoRow(getString(R.string.earnings_gross, Rupiah.format(data.grossAmount)),
                getString(R.string.earnings_sales, data.sales));
        addInfoRow(getString(R.string.earnings_fee, Rupiah.format(data.platformFee)),
                getString(R.string.earnings_fee_detail, data.feePercent));

        boolean empty = data.templates == null || data.templates.isEmpty();
        binding.templatesCard.setVisibility(empty ? View.GONE : View.VISIBLE);
        binding.templatesEmpty.setVisibility(empty ? View.VISIBLE : View.GONE);
        binding.templates.removeAllViews();
        if (!empty) {
            for (ProviderEarningsDto.TemplateEarnings item : data.templates) {
                ItemRowBinding row = addRow(binding.templates, item.name, getString(R.string.earnings_template_detail,
                        Rupiah.format(item.netAmount), item.sales));
                row.getRoot().setOnClickListener(v -> ProviderNav.openTemplate(this, item.id));
            }
        }
    }

    /** Server lama belum mengirim {@code months}: bagian grafik disembunyikan, sisanya tetap tampil. */
    private void bindMonths(@Nullable List<ProviderEarningsDto.MonthlyEarnings> months) {
        boolean missing = months == null || months.isEmpty();
        binding.month.setVisibility(missing ? View.GONE : View.VISIBLE);
        binding.chartSection.setVisibility(missing ? View.GONE : View.VISIBLE);
        if (missing) {
            return;
        }
        binding.month.setText(getString(R.string.earnings_month,
                Rupiah.format(months.get(months.size() - 1).netAmount)));
        List<AreaChartView.Point> points = new ArrayList<>();
        // Grafik digambar di canvas, jadi pembaca layar mendapat isinya sebagai teks.
        List<String> spoken = new ArrayList<>();
        boolean sold = false;
        for (ProviderEarningsDto.MonthlyEarnings item : months) {
            YearMonth month = YearMonth.parse(item.month);
            points.add(new AreaChartView.Point(month.format(AXIS), month.format(DETAIL), item.netAmount));
            spoken.add(month.format(DETAIL) + " " + Rupiah.format(item.netAmount));
            sold |= item.netAmount > 0;
        }
        binding.chart.setPoints(points, 1);
        binding.chart.setContentDescription(String.join(", ", spoken));
        binding.chartEmpty.setVisibility(sold ? View.GONE : View.VISIBLE);
    }

    private void addInfoRow(String title, String detail) {
        ItemRowBinding row = addRow(binding.summary, title, detail);
        row.chevron.setVisibility(View.GONE);
        row.getRoot().setClickable(false);
        row.getRoot().setFocusable(false);
    }

    private ItemRowBinding addRow(ViewGroup parent, String title, String detail) {
        ItemRowBinding row = ItemRowBinding.inflate(getLayoutInflater(), parent, true);
        row.title.setText(title);
        row.detail.setText(detail);
        row.detail.setVisibility(View.VISIBLE);
        return row;
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
