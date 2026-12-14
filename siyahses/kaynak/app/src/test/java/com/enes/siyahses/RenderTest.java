package com.enes.siyahses;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/**
 * Temaları gerçek çizim koduyla resme döker: app/build/render/*.png.
 * Telefonda denemeden nasıl göründüklerini görmek için.
 */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 34, qualifiers = "xxhdpi")
public class RenderTest {
    private static final int WALLPAPER = 0xFF1B1D3A;

    @Test
    public void renderThemes() throws Exception {
        Context ctx = RuntimeEnvironment.getApplication();
        float dp = ctx.getResources().getDisplayMetrics().density;
        float s = 14 * 0.8f * dp; // en büyük esneme
        // level, expand, pulse, stretchTop, stretchBottom, appear
        float[][] side = {
                {0.6f, 0, 0, 0, 0, 1},  // normal
                {0.6f, 0, 1, 0, 0, 1},  // tuşa basılı
                {1f, 0, 0, s, 0, 1},    // en yüksekte esneme
                {0f, 0, 0, 0, s, 1},    // en kısıkta esneme
                {0.6f, 1, 0, 0, 0, 1},  // dokununca
                {0.3f, 1, 0, 0, 0, 1},
                {0f, 1, 0, 0, 0, 1},
                {1f, 1, 0, 0, 0, 1},
        };
        float[][] island = {
                {0.6f, 0, 0, 0, 0, 0f},    // açılıyor: kameranın etrafında daire
                {0.6f, 0, 0, 0, 0, 0.45f},
                {0.6f, 0, 0, 0, 0, 0.8f},
                {0.6f, 0, 0, 0, 0, 1},     // normal
                {0.6f, 0, 1, 0, 0, 1},     // tuşa basılı
                {1f, 0, 0, s, 0, 1},       // en yüksekte esneme
                {0f, 0, 0, 0, s, 1},       // en kısıkta esneme
                {0.6f, 1, 0, 0, 0, 1},     // dokununca
                {0f, 1, 0, 0, 0, 1},
        };
        File dir = new File("build/render");
        dir.mkdirs();
        for (int t = 0; t < PanelView.THEME_NAMES.length; t++) {
            boolean isl = t == PanelView.THEME_ISLAND;
            float[][] states = isl ? island : side;
            PanelView v = new PanelView(ctx);
            v.setTheme(t);
            v.setAlign(isl ? PanelView.ALIGN_CENTER : PanelView.ALIGN_RIGHT);
            v.setPreview(isl);
            v.measure(0, 0);
            int w = v.getMeasuredWidth(), h = v.getMeasuredHeight();
            v.layout(0, 0, w, h);

            int cols = isl ? 3 : states.length;
            int rows = (states.length + cols - 1) / cols;
            int gap = Math.round(10 * dp);
            Bitmap out = Bitmap.createBitmap(cols * (w + gap) + gap, rows * (h + gap) + gap, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(out);
            c.drawColor(WALLPAPER);
            for (int i = 0; i < states.length; i++) {
                float[] st = states[i];
                v.debugState(st[0], st[1], st[2], st[3], st[4], st[5]);
                c.save();
                c.translate(gap + (i % cols) * (w + gap), gap + (i / cols) * (h + gap));
                v.draw(c);
                c.restore();
            }
            try (FileOutputStream f = new FileOutputStream(new File(dir, t + "-" + PanelView.THEME_NAMES[t] + ".png"))) {
                out.compress(Bitmap.CompressFormat.PNG, 100, f);
            }
        }
    }
}
