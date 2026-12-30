package com.aris.templateapp.ui.billing;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class RupiahTest {

    @Test
    public void compactForChartAxis() {
        assertEquals("0", Rupiah.compact(0));
        assertEquals("500", Rupiah.compact(500));
        assertEquals("1,5 rb", Rupiah.compact(1_500));
        assertEquals("20 rb", Rupiah.compact(20_000));
        assertEquals("1,5 jt", Rupiah.compact(1_500_000));
    }
}
