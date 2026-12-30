package com.aris.templateapp.data.remote.api;

import com.aris.templateapp.data.remote.dto.BillingSummaryDto;
import com.aris.templateapp.data.remote.dto.PaymentOrderDto;
import com.aris.templateapp.data.remote.dto.ProviderEarningsDto;
import com.aris.templateapp.data.remote.dto.TemplatePricingDto;

import java.util.Map;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.PATCH;
import retrofit2.http.POST;
import retrofit2.http.Path;

/** Langganan & template premium (docs/rancangan/demo-payment-gateway.md). Bayar lewat halaman Midtrans di browser. */
public interface BillingApi {

    @GET("billing/me")
    Call<BillingSummaryDto> summary();

    /** Body {"plan": "monthly" | "quarterly" | "yearly"}. */
    @POST("payments/subscription")
    Call<PaymentOrderDto> subscribe(@Body Map<String, String> body);

    @POST("payments/templates/{id}")
    Call<PaymentOrderDto> buyTemplate(@Path("id") String templateId);

    /** Order pending ditanyakan ulang ke Midtrans oleh server. */
    @GET("payments/{orderCode}")
    Call<PaymentOrderDto> order(@Path("orderCode") String orderCode);

    @GET("providers/me/earnings")
    Call<ProviderEarningsDto> earnings();

    @PATCH("providers/me/templates/{id}/pricing")
    Call<TemplatePricingDto> updatePricing(@Path("id") String templateId, @Body TemplatePricingDto body);
}
