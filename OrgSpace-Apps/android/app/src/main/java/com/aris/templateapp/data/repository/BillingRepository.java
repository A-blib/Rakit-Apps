package com.aris.templateapp.data.repository;

import androidx.annotation.Nullable;
import androidx.annotation.WorkerThread;

import com.aris.templateapp.core.network.ApiErrorParser;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.api.BillingApi;
import com.aris.templateapp.data.remote.dto.BillingSummaryDto;
import com.aris.templateapp.data.remote.dto.PaymentOrderDto;
import com.aris.templateapp.data.remote.dto.ProviderEarningsDto;
import com.aris.templateapp.data.remote.dto.TemplatePricingDto;

import java.io.IOException;
import java.util.Collections;

import javax.inject.Inject;
import javax.inject.Singleton;

import retrofit2.Call;
import retrofit2.Response;

/** Langganan, pembayaran (Midtrans), dan harga template premium. */
@Singleton
public class BillingRepository {

    private final BillingApi api;
    private final ApiErrorParser errorParser;

    @Inject
    public BillingRepository(BillingApi api, ApiErrorParser errorParser) {
        this.api = api;
        this.errorParser = errorParser;
    }

    @WorkerThread
    public Resource<BillingSummaryDto> summary() {
        return execute(api.summary());
    }

    /**
     * @param templateId null = langganan; selain itu beli template premium
     * @param plan       paket langganan (monthly / quarterly / yearly); diabaikan untuk template
     */
    @WorkerThread
    public Resource<PaymentOrderDto> createOrder(@Nullable String templateId, @Nullable String plan) {
        return execute(templateId == null
                ? api.subscribe(Collections.singletonMap("plan", plan))
                : api.buyTemplate(templateId));
    }

    @WorkerThread
    public Resource<PaymentOrderDto> order(String orderCode) {
        return execute(api.order(orderCode));
    }

    @WorkerThread
    public Resource<ProviderEarningsDto> earnings() {
        return execute(api.earnings());
    }

    @WorkerThread
    public Resource<TemplatePricingDto> updatePricing(String templateId, boolean premium, @Nullable Integer price) {
        return execute(api.updatePricing(templateId, new TemplatePricingDto(premium, price)));
    }

    private <T> Resource<T> execute(Call<T> call) {
        try {
            Response<T> response = call.execute();
            T body = response.body();
            return response.isSuccessful() && body != null
                    ? Resource.success(body)
                    : Resource.error(errorParser.parse(response));
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }
}
