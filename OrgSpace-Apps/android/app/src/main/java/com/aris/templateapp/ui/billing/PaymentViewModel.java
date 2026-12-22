package com.aris.templateapp.ui.billing;

import androidx.annotation.Nullable;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Event;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.model.ApiError;
import com.aris.templateapp.data.remote.dto.BillingSummaryDto;
import com.aris.templateapp.data.remote.dto.PaymentOrderDto;
import com.aris.templateapp.data.repository.BillingRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

/**
 * Satu pembayaran: buat order → buka halaman Midtrans → cek status saat user kembali ke app. Status "paid" hanya
 * datang dari server (yang bertanya ke Midtrans), bukan dari app.
 */
@HiltViewModel
public class PaymentViewModel extends ViewModel {

    enum Phase { IDLE, WORKING, WAITING, PAID, FAILED }

    static final class State {
        final Phase phase;
        @Nullable
        final PaymentOrderDto order;
        @Nullable
        final ApiError error;
        /** Cek status selesai tetapi belum lunas (untuk pesan "belum diterima"). */
        final boolean checkedPending;

        State(Phase phase, @Nullable PaymentOrderDto order, @Nullable ApiError error, boolean checkedPending) {
            this.phase = phase;
            this.order = order;
            this.error = error;
            this.checkedPending = checkedPending;
        }
    }

    private final BillingRepository repository;
    private final AppExecutors executors;
    private final MutableLiveData<State> state = new MutableLiveData<>(new State(Phase.IDLE, null, null, false));
    private final MutableLiveData<BillingSummaryDto> summary = new MutableLiveData<>();
    private final MutableLiveData<Event<String>> openUrl = new MutableLiveData<>();

    @Inject
    public PaymentViewModel(BillingRepository repository, AppExecutors executors) {
        this.repository = repository;
        this.executors = executors;
    }

    LiveData<State> getState() {
        return state;
    }

    LiveData<BillingSummaryDto> getSummary() {
        return summary;
    }

    LiveData<Event<String>> getOpenUrl() {
        return openUrl;
    }

    void loadSummary() {
        executors.networkIO().execute(() -> {
            Resource<BillingSummaryDto> result = repository.summary();
            if (result.getData() != null) {
                summary.postValue(result.getData());
            }
        });
    }

    /** @param templateId null = langganan */
    void pay(@Nullable String templateId) {
        State current = state.getValue();
        if (current != null && current.phase == Phase.WAITING && current.order != null && current.order.redirectUrl != null) {
            openUrl.setValue(new Event<>(current.order.redirectUrl));
            return;
        }
        state.setValue(new State(Phase.WORKING, null, null, false));
        executors.networkIO().execute(() -> {
            Resource<PaymentOrderDto> result = repository.createOrder(templateId);
            PaymentOrderDto order = result.getData();
            if (order == null || order.redirectUrl == null) {
                state.postValue(new State(Phase.FAILED, null, result.getError(), false));
                return;
            }
            state.postValue(new State(Phase.WAITING, order, null, false));
            openUrl.postValue(new Event<>(order.redirectUrl));
        });
    }

    /** Dipanggil saat user kembali dari browser, atau tombol Cek status. */
    void check(boolean userAsked) {
        State current = state.getValue();
        if (current == null || current.order == null || current.phase != Phase.WAITING) {
            return;
        }
        PaymentOrderDto order = current.order;
        executors.networkIO().execute(() -> {
            Resource<PaymentOrderDto> result = repository.order(order.orderCode);
            PaymentOrderDto updated = result.getData();
            if (updated == null) {
                state.postValue(new State(Phase.WAITING, order, result.getError(), userAsked));
            } else if (PaymentOrderDto.PAID.equals(updated.status)) {
                state.postValue(new State(Phase.PAID, updated, null, false));
            } else if (PaymentOrderDto.PENDING.equals(updated.status)) {
                state.postValue(new State(Phase.WAITING, updated, null, userAsked));
            } else {
                state.postValue(new State(Phase.FAILED, updated, null, false));
            }
        });
    }
}
