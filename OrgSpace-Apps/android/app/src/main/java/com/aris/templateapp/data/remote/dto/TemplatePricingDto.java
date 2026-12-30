package com.aris.templateapp.data.remote.dto;

import androidx.annotation.Nullable;

/** Body & balasan PATCH /providers/me/templates/{id}/pricing. price null jika gratis. */
public class TemplatePricingDto {
    public boolean premium;
    @Nullable
    public Integer price;

    public TemplatePricingDto(boolean premium, @Nullable Integer price) {
        this.premium = premium;
        this.price = price;
    }
}
