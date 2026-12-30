package com.aris.templateapp.billing.dto;

/** @param plan monthly / quarterly / yearly; kosong = monthly */
public record SubscriptionOrderRequest(String plan) {
}
