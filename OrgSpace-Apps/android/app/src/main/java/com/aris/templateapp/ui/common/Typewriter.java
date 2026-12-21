package com.aris.templateapp.ui.common;

/**
 * Urutan efek mengetik untuk teks yang bergantian: ketik huruf demi huruf → tahan → hapus mundur → ketik kalimat
 * berikutnya (berulang). Hanya menghitung; yang menjadwalkan dan menampilkan adalah pemanggilnya.
 */
public final class Typewriter {

    public static final long TYPE_MS = 70;
    public static final long DELETE_MS = 35;
    public static final long HOLD_MS = 3500;
    /** Jeda singkat saat teks kosong sebelum kalimat berikutnya mulai diketik. */
    public static final long EMPTY_MS = 600;

    private final String[] lines;
    private int index;
    private int shown;
    private boolean deleting;

    /** Mulai dari kalimat pertama yang sudah tampil utuh. */
    public Typewriter(String[] lines) {
        this.lines = lines;
        shown = lines[0].length();
    }

    /** Maju satu langkah (satu huruf); mengembalikan jeda sebelum langkah berikutnya. */
    public long step() {
        if (deleting) {
            if (shown > 0) {
                shown--;
                return shown == 0 ? EMPTY_MS : DELETE_MS;
            }
            deleting = false;
            index = (index + 1) % lines.length;
        }
        if (shown < lines[index].length()) {
            shown++;
            return shown == lines[index].length() ? HOLD_MS : TYPE_MS;
        }
        deleting = true;
        shown--;
        return DELETE_MS;
    }

    /** Bagian kalimat yang sedang terlihat. */
    public String text() {
        return lines[index].substring(0, shown);
    }

    /** Kalimat utuh yang sedang diketik/dihapus (untuk pembaca layar). */
    public String fullLine() {
        return lines[index];
    }

    /** Kalimat sudah utuh dan sedang ditahan (kursor boleh berkedip). */
    public boolean isHolding() {
        return !deleting && shown == lines[index].length();
    }
}
