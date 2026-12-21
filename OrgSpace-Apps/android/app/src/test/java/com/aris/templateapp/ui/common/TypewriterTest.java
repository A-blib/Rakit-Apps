package com.aris.templateapp.ui.common;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class TypewriterTest {

    @Test
    public void deletesFirstLineThenTypesNextAndLoops() {
        Typewriter typewriter = new Typewriter(new String[]{"ab", "xyz"});
        assertEquals("ab", typewriter.text());
        assertTrue(typewriter.isHolding());

        assertEquals(Typewriter.DELETE_MS, typewriter.step());
        assertEquals("a", typewriter.text());
        assertFalse(typewriter.isHolding());
        assertEquals(Typewriter.EMPTY_MS, typewriter.step());
        assertEquals("", typewriter.text());

        assertEquals(Typewriter.TYPE_MS, typewriter.step());
        assertEquals("x", typewriter.text());
        assertEquals("xyz", typewriter.fullLine());
        assertEquals(Typewriter.TYPE_MS, typewriter.step());
        assertEquals(Typewriter.HOLD_MS, typewriter.step());
        assertEquals("xyz", typewriter.text());
        assertTrue(typewriter.isHolding());

        typewriter.step();
        typewriter.step();
        typewriter.step();
        typewriter.step();
        assertEquals("a", typewriter.text());
        assertEquals("ab", typewriter.fullLine());
    }
}
