package com.aris.templateapp.ui.provider;

import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Event;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.model.ApiError;
import com.aris.templateapp.data.remote.dto.ProviderEarningsDto;
import com.aris.templateapp.data.repository.BillingRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

/** Data tab Pendapatan provider. */
@HiltViewModel
public class EarningsViewModel extends ViewModel {

    private final BillingRepository repository;
    private final AppExecutors executors;
    private final MutableLiveData<Resource<ProviderEarningsDto>> earnings = new MutableLiveData<>();
    private final MutableLiveData<Event<ApiError>> refreshFailed = new MutableLiveData<>();

    @Inject
    public EarningsViewModel(BillingRepository repository, AppExecutors executors) {
        this.repository = repository;
        this.executors = executors;
    }

    LiveData<Resource<ProviderEarningsDto>> getEarnings() {
        return earnings;
    }

    LiveData<Event<ApiError>> getRefreshFailed() {
        return refreshFailed;
    }

    /** Data lama tetap tampil selama memuat ulang, juga jika gagal (layar cukup memberi tahu lewat snackbar). */
    void load() {
        boolean loaded = earnings.getValue() != null && earnings.getValue().getData() != null;
        if (!loaded) {
            earnings.setValue(Resource.loading());
        }
        executors.networkIO().execute(() -> {
            Resource<ProviderEarningsDto> result = repository.earnings();
            if (loaded && result.getData() == null) {
                refreshFailed.postValue(new Event<>(result.getError()));
            } else {
                earnings.postValue(result);
            }
        });
    }
}
