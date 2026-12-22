package com.aris.templateapp.ui.provider;

import androidx.annotation.Nullable;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Event;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.model.ApiError;
import com.aris.templateapp.data.remote.dto.CommentSettingsDto;
import com.aris.templateapp.data.remote.dto.TemplateDetailDto;
import com.aris.templateapp.data.remote.dto.DraftDto;
import com.aris.templateapp.data.remote.dto.ProviderEarningsDto;
import com.aris.templateapp.data.remote.dto.TemplatePricingDto;
import com.aris.templateapp.data.repository.BillingRepository;
import com.aris.templateapp.data.repository.ProviderRepository;
import com.aris.templateapp.data.repository.TemplateCommentRepository;
import com.aris.templateapp.data.repository.UploadRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

/** Detail template + hasil pengecekan terakhir (alur-provider.md bagian 4.5 & 6.2). */
@HiltViewModel
public class TemplateDetailViewModel extends ViewModel {

    private final ProviderRepository repository;
    private final UploadRepository uploadRepository;
    private final TemplateCommentRepository commentRepository;
    private final BillingRepository billingRepository;
    private final AppExecutors executors;
    private final MutableLiveData<ProviderEarningsDto> earnings = new MutableLiveData<>();
    private final MutableLiveData<Event<Resource<TemplatePricingDto>>> pricingSaved = new MutableLiveData<>();
    private final MutableLiveData<Resource<TemplateDetailDto>> detail = new MutableLiveData<>();
    private final MutableLiveData<Event<ApiError>> settingsError = new MutableLiveData<>();
    private final MutableLiveData<Event<Boolean>> settingsUpdated = new MutableLiveData<>();
    private String templateId;

    @Inject
    public TemplateDetailViewModel(ProviderRepository repository, UploadRepository uploadRepository,
                                   TemplateCommentRepository commentRepository, BillingRepository billingRepository,
                                   AppExecutors executors) {
        this.repository = repository;
        this.uploadRepository = uploadRepository;
        this.commentRepository = commentRepository;
        this.billingRepository = billingRepository;
        this.executors = executors;
    }

    public LiveData<Resource<TemplateDetailDto>> getDetail() {
        return detail;
    }

    public LiveData<Event<ApiError>> getSettingsError() {
        return settingsError;
    }

    public LiveData<Event<Boolean>> getSettingsUpdated() {
        return settingsUpdated;
    }

    /** Ringkasan penjualan semua template premium milik provider. */
    public LiveData<ProviderEarningsDto> getEarnings() {
        return earnings;
    }

    public LiveData<Event<Resource<TemplatePricingDto>>> getPricingSaved() {
        return pricingSaved;
    }

    /** @param price rupiah; diabaikan server jika gratis */
    public void savePricing(boolean premium, @Nullable Integer price) {
        String id = templateId;
        executors.networkIO().execute(() -> {
            Resource<TemplatePricingDto> res = billingRepository.updatePricing(id, premium, premium ? price : null);
            executors.mainThread().execute(() -> {
                Resource<TemplateDetailDto> current = detail.getValue();
                if (res.getData() != null && current != null && current.getData() != null) {
                    current.getData().premium = res.getData().premium;
                    current.getData().price = res.getData().price;
                }
                pricingSaved.setValue(new Event<>(res));
            });
        });
    }

    public void setCommentsEnabled(boolean enabled) {
        String id = templateId;
        if (id == null) {
            return;
        }
        executors.networkIO().execute(() -> {
            Resource<CommentSettingsDto> res = commentRepository.updateCommentsSettings(id, enabled);
            executors.mainThread().execute(() -> {
                if (res.getStatus() == Resource.Status.SUCCESS && res.getData() != null) {
                    Resource<TemplateDetailDto> current = detail.getValue();
                    if (current != null && current.getData() != null) {
                        current.getData().commentsEnabled = res.getData().commentsEnabled;
                        detail.setValue(Resource.success(current.getData()));
                    }
                    settingsUpdated.setValue(new Event<>(res.getData().commentsEnabled));
                } else {
                    Resource<TemplateDetailDto> current = detail.getValue();
                    if (current != null && current.getData() != null) {
                        detail.setValue(Resource.success(current.getData()));
                    }
                    settingsError.setValue(new Event<>(res.getError()));
                }
            });
        });
    }

    /** Hanya memuat sekali per template (layar diputar tidak memuat ulang). */
    public void start(String templateId) {
        if (templateId.equals(this.templateId)) {
            return;
        }
        this.templateId = templateId;
        load();
    }

    /** Langkah terakhir draft diambil dulu agar "Lanjutkan draft" membuka tepat di langkah itu. */
    interface StepCallback {
        void onStep(int step);
    }

    void resumeDraft(StepCallback callback) {
        String id = templateId;
        executors.networkIO().execute(() -> {
            Resource<DraftDto> draft = uploadRepository.draft(id);
            int step = draft.getStatus() == Resource.Status.SUCCESS ? draft.getData().wizardStep : 3;
            executors.mainThread().execute(() -> callback.onStep(step));
        });
    }

    /** "Ini keliru? Laporkan", lalu muat ulang agar tautannya berubah menjadi "Sudah dilaporkan". */
    void report(String issueId, String reason) {
        executors.networkIO().execute(() -> {
            uploadRepository.report(issueId, reason);
            detail.postValue(repository.template(templateId));
        });
    }

    public void load() {
        detail.setValue(Resource.loading());
        String id = templateId;
        executors.networkIO().execute(() -> {
            detail.postValue(repository.template(id));
            Resource<ProviderEarningsDto> sales = billingRepository.earnings();
            if (sales.getData() != null) {
                earnings.postValue(sales.getData());
            }
        });
    }
}
