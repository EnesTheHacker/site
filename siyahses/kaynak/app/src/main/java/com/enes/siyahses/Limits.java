package com.enes.siyahses;

/** Sesin sınırında titreşim kararı. Ayrı sınıf, test edilebilsin diye. */
final class Limits {
    private Limits() { }

    /**
     * Ses en yükseğe ya da en kısığa yeni geldiyse, ya da zaten oradayken tuşa
     * yeniden basıldıysa true. Tuş basılı tutulurken sınırda tekrar tekrar titremez.
     *
     * @param repeat basılı tutmanın ürettiği tekrar adımı mı
     */
    static boolean shouldBuzz(int before, int after, int min, int max, boolean up, boolean repeat) {
        if (max <= min) return false;
        int limit = up ? max : min;
        if (after != limit) return false;
        return before != after || !repeat;
    }

    /** Basılı tutarken her adımda kaç kademe: kademe çoksa tam tur yine ~1 saniye sürsün. */
    static int stepsPerRepeat(int min, int max) {
        return Math.max(1, (int) Math.ceil((max - min) / 20f));
    }
}
