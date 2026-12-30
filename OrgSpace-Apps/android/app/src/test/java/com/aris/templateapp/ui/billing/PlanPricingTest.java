package com.aris.templateapp.ui.billing;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertSame;

import com.aris.templateapp.data.remote.dto.BillingSummaryDto;

import org.junit.Test;

import java.util.Arrays;
import java.util.List;

public class PlanPricingTest {

    private static BillingSummaryDto.Plan plan(String id, int months, int price) {
        BillingSummaryDto.Plan plan = new BillingSummaryDto.Plan();
        plan.id = id;
        plan.months = months;
        plan.days = months * 30;
        plan.price = price;
        return plan;
    }

    @Test
    public void yearlyIsBestAndQuarterlyMoreExpensiveGetsNoBadge() {
        BillingSummaryDto.Plan monthly = plan("monthly", 1, 75_000);
        BillingSummaryDto.Plan quarterly = plan("quarterly", 3, 350_000);
        BillingSummaryDto.Plan yearly = plan("yearly", 12, 600_000);
        List<BillingSummaryDto.Plan> plans = Arrays.asList(monthly, quarterly, yearly);

        assertEquals(0, SubscriptionDialog.PlanPricing.savingPercent(plans, monthly));
        // 3 × Rp75.000 = Rp225.000 < Rp350.000: tidak lebih murah, tidak boleh ditulis "hemat".
        assertEquals(0, SubscriptionDialog.PlanPricing.savingPercent(plans, quarterly));
        // 12 × Rp75.000 = Rp900.000; Rp600.000 hemat 33%.
        assertEquals(33, SubscriptionDialog.PlanPricing.savingPercent(plans, yearly));
        assertSame(yearly, SubscriptionDialog.PlanPricing.best(plans));
    }

    @Test
    public void noCheaperPlanMeansNoBest() {
        List<BillingSummaryDto.Plan> plans = Arrays.asList(plan("monthly", 1, 75_000), plan("yearly", 12, 900_000));
        assertNull(SubscriptionDialog.PlanPricing.best(plans));
        assertNull(SubscriptionDialog.PlanPricing.find(plans, "weekly"));
    }
}
