package com.aris.templateapp.ui.billing;

import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.dto.BillingSummaryDto;

import java.util.HashSet;
import java.util.Set;

/**
 * Pop-up "langgananmu udah habis" saat app dibuka: sekali per akun setiap kali app dijalankan, jika akun itu pernah
 * berlangganan dan masa aktifnya sudah lewat.
 */
public final class ExpiredReminder {

    // Static = hanya selama proses app hidup, jadi pop-up muncul lagi saat app dibuka berikutnya.
    private static final Set<String> CHECKED = new HashSet<>();

    private ExpiredReminder() {
    }

    public static void check(Fragment host, String userId) {
        if (!CHECKED.add(userId)) {
            return;
        }
        PaymentViewModel viewModel = new ViewModelProvider(host).get(PaymentViewModel.class);
        viewModel.getSummary().observe(host.getViewLifecycleOwner(), summary -> {
            if (summary != null && summary.getStatus() == Resource.Status.SUCCESS && ended(summary.getData())) {
                BillingDialogs.remindEnded(host);
            }
        });
        viewModel.loadSummary();
    }

    static boolean ended(@Nullable BillingSummaryDto summary) {
        return summary != null && !summary.subscriptionActive && summary.subscriptionEnd != null;
    }
}
