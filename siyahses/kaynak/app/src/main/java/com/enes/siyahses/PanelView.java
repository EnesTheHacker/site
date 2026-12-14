package com.enes.siyahses;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewParent;
import android.view.animation.OvershootInterpolator;
import android.view.animation.PathInterpolator;

/**
 * Ses barı. Dört tema:
 * iOS: kenarda ince çubuk, dokununca genişler.
 * Ada: ekranın üstünde, kameranın etrafında açılan siyah hap.
 * Halka: kenarda küçük daire, ses arttıkça halka dolar.
 * Noktalar: kenarda, ses arttıkça yanan noktalar.
 */
final class PanelView extends View {
    interface Listener {
        /** Parmakla sürüklenince yeni seviye (0..1). */
        void onLevel(float level);
        void onTouching(boolean down);
        void onOutside();
    }

    static final int THEME_IOS = 0, THEME_ISLAND = 1, THEME_RING = 2, THEME_DOTS = 3;
    static final String[] THEME_NAMES = {"iOS", "Ada", "Halka", "Noktalar"};
    static final int ALIGN_LEFT = -1, ALIGN_CENTER = 0, ALIGN_RIGHT = 1;

    // Ölçüler dp cinsinden.
    private static final float PAD = 14f;        // yan temalarda esneme payı
    private static final float SIDE_W = 64f;     // yan temalarda dokunma alanı, şekilden geniş
    private static final float BAR_W = 10f, BAR_W_WIDE = 46f, BAR_H = 160f, BAR_PRESS = 4f;
    private static final int DOT_COUNT = 12;
    private static final float DOTS_W = 18f, DOTS_W_WIDE = 26f, DOTS_H = 170f;
    private static final float RING_D = 52f, RING_D_WIDE = 64f, RING_BOX = 84f;
    static final float ISLAND_H = 36f;
    private static final float ISLAND_W = 196f, ISLAND_W_WIDE = 250f, ISLAND_H_WIDE = 44f;
    private static final float ISLAND_SIDE = 20f; // adanın iki yanında esneme payı

    private final float dp;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path clip = new Path();
    private final Path shape = new Path();
    private final RectF rect = new RectF();
    private final RectF arc = new RectF();
    private final PathInterpolator ease = new PathInterpolator(0.2f, 0f, 0f, 1f);
    private final Runnable release = () -> animatePulse(0f, 220);
    private final Runnable collapse = () -> setExpanded(false);

    private int theme = THEME_IOS;
    private int align = ALIGN_RIGHT;
    private int bg = 0xFF000000;
    private int fill = 0xFFFFFFFF;
    private boolean preview;

    private float level = 0.5f;
    private float expand, pulse;
    private float stretchTop, stretchBottom;  // Ada'da: sağa ve sola esneme
    private float appear = 1f;                // Ada'nın açılma animasyonu
    private ValueAnimator levelAnim, expandAnim, pulseAnim, bounceAnim, showAnim, hideAnim;

    private boolean dragging;
    private float startX, startY, startLevel;
    private Listener listener;

    PanelView(Context c) {
        super(c);
        dp = getResources().getDisplayMetrics().density;
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setStrokeCap(Paint.Cap.ROUND);
    }

    void setListener(Listener l) { listener = l; }

    void setTheme(int t) {
        if (t < 0 || t >= THEME_NAMES.length) t = THEME_IOS;
        if (theme == t) return;
        theme = t;
        requestLayout();
        invalidate();
    }

    void setAlign(int a) {
        align = a;
        invalidate();
    }

    void setColors(int bg, int fill) {
        this.bg = bg;
        this.fill = fill;
        invalidate();
    }

    /** Ayarlar ekranındaki önizleme: Ada temasında kamerayı da çizer. */
    void setPreview(boolean p) {
        preview = p;
        invalidate();
    }

    void setLevel(float l) {
        cancel(levelAnim);
        level = clamp(l);
        invalidate();
    }

    /** Seviyeyi yumuşakça değiştirir. Parmak bardayken dokunmaz. */
    void animateLevel(float target) {
        if (dragging) return;
        cancel(levelAnim);
        levelAnim = ValueAnimator.ofFloat(level, clamp(target));
        levelAnim.setDuration(180);
        levelAnim.setInterpolator(ease);
        levelAnim.addUpdateListener(a -> { level = (float) a.getAnimatedValue(); invalidate(); });
        levelAnim.start();
    }

    void setExpanded(boolean e) {
        float to = e ? 1f : 0f;
        cancel(expandAnim);
        if (expand == to) return;
        expandAnim = ValueAnimator.ofFloat(expand, to);
        expandAnim.setDuration(e ? 240 : 300);
        expandAnim.setInterpolator(ease);
        expandAnim.addUpdateListener(a -> { expand = (float) a.getAnimatedValue(); invalidate(); });
        expandAnim.start();
    }

    /** Ses tuşuna basılınca bar bir an kalınlaşır; basılı tutunca kalın kalır. */
    void press() {
        removeCallbacks(release);
        if (pulse < 1f && (pulseAnim == null || !pulseAnim.isRunning())) animatePulse(1f, 90);
        postDelayed(release, 160);
    }

    private void animatePulse(float to, long dur) {
        cancel(pulseAnim);
        pulseAnim = ValueAnimator.ofFloat(pulse, to);
        pulseAnim.setDuration(dur);
        pulseAnim.setInterpolator(ease);
        pulseAnim.addUpdateListener(a -> { pulse = (float) a.getAnimatedValue(); invalidate(); });
        pulseAnim.start();
    }

    /** Ses zaten en yüksekte/en düşükteyken bar o yöne esneyip geri gelir. */
    void bounce(boolean up) {
        if (bounceAnim != null && bounceAnim.isRunning()) return;
        bounceAnim = ValueAnimator.ofFloat(0f, 1f, 0f);
        bounceAnim.setDuration(380);
        bounceAnim.addUpdateListener(a -> {
            float v = (float) a.getAnimatedValue() * PAD * 0.8f * dp;
            if (up) stretchTop = v; else stretchBottom = v;
            invalidate();
        });
        bounceAnim.start();
    }

    /** Pencereye eklemeden önce: görünmez ve başlangıç yerinde. */
    void prepareIn() {
        reset();
        appear = 0f;
        setAlpha(0f);
        setTranslationX(theme == THEME_ISLAND ? 0f : edgeOffset());
    }

    /** Belirme animasyonu. Kaybolurken çağrılırsa geri getirir. */
    void animateIn() {
        cancel(hideAnim);
        animate().cancel();
        if (theme == THEME_ISLAND) {
            setTranslationX(0f);
            if (showAnim != null && showAnim.isRunning()) return;
            if (appear >= 1f) { setAlpha(1f); return; }
            showAnim = ValueAnimator.ofFloat(appear, 1f);
            showAnim.setDuration(appear < 0.5f ? 420 : 250);
            showAnim.setInterpolator(new OvershootInterpolator(1.1f));
            showAnim.addUpdateListener(a -> setAppear((float) a.getAnimatedValue()));
            showAnim.start();
        } else {
            appear = 1f;
            animate().alpha(1f).translationX(0f).setDuration(220).setInterpolator(ease).start();
        }
    }

    /** Kaybolma animasyonu; bitince end çalışır. animateIn() araya girerse çalışmaz. */
    void animateOut(Runnable end) {
        cancel(showAnim);
        animate().cancel();
        if (theme == THEME_ISLAND) {
            hideAnim = ValueAnimator.ofFloat(appear, 0f);
            hideAnim.setDuration(300);
            hideAnim.setInterpolator(ease);
            hideAnim.addUpdateListener(a -> setAppear((float) a.getAnimatedValue()));
            hideAnim.addListener(new AnimatorListenerAdapter() {
                private boolean cancelled;
                @Override public void onAnimationCancel(Animator a) { cancelled = true; }
                @Override public void onAnimationEnd(Animator a) { if (!cancelled) end.run(); }
            });
            hideAnim.start();
        } else {
            animate().alpha(0f).translationX(edgeOffset()).setDuration(200).setInterpolator(ease)
                    .withEndAction(end).start();
        }
    }

    private void setAppear(float v) {
        appear = v;
        setAlpha(Math.min(1f, Math.max(0f, v) * 3f));
        invalidate();
    }

    private float edgeOffset() {
        return align == ALIGN_RIGHT ? 18 * dp : align == ALIGN_LEFT ? -18 * dp : 0f;
    }

    /** Pencere kapanınca her şeyi başa al. */
    void reset() {
        for (ValueAnimator a : new ValueAnimator[]{levelAnim, expandAnim, pulseAnim, bounceAnim, showAnim, hideAnim}) {
            cancel(a);
        }
        animate().cancel();
        removeCallbacks(release);
        removeCallbacks(collapse);
        expand = 0f;
        pulse = 0f;
        stretchTop = stretchBottom = 0f;
        dragging = false;
        invalidate();
    }

    /** Testlerde belli bir anı çizmek için. */
    void debugState(float level, float expand, float pulse, float stretchTop, float stretchBottom, float appear) {
        reset();
        this.level = level;
        this.expand = expand;
        this.pulse = pulse;
        this.stretchTop = stretchTop;
        this.stretchBottom = stretchBottom;
        this.appear = appear;
        invalidate();
    }

    @Override
    protected void onMeasure(int w, int h) {
        float W, H;
        switch (theme) {
            case THEME_ISLAND:
                W = ISLAND_W_WIDE + 2 * ISLAND_SIDE;
                H = ISLAND_H_WIDE + 6;
                break;
            case THEME_RING:
                W = H = RING_BOX;
                break;
            case THEME_DOTS:
                W = SIDE_W;
                H = DOTS_H + 2 * PAD;
                break;
            default:
                W = SIDE_W;
                H = BAR_H + 2 * PAD;
        }
        setMeasuredDimension(Math.round(W * dp), Math.round(H * dp));
    }

    @Override
    protected void onDraw(Canvas c) {
        switch (theme) {
            case THEME_ISLAND: drawIsland(c); break;
            case THEME_RING: drawRing(c); break;
            case THEME_DOTS: drawDots(c); break;
            default: drawBar(c);
        }
    }

    /** Yan temalarda şeklin sol kenarı: sağdaysa view'un sağ kenarına yaslanır. */
    private float sideX(float w) {
        float W = getWidth();
        return align == ALIGN_RIGHT ? W - w : align == ALIGN_LEFT ? 0f : (W - w) / 2;
    }

    // ---- iOS ----

    private void drawBar(Canvas c) {
        float stretch = stretchTop + stretchBottom;
        float bw = (BAR_W + (BAR_W_WIDE - BAR_W) * expand + BAR_PRESS * pulse) * dp - stretch * 0.3f;
        float top = PAD * dp - stretchTop;
        float bottom = (PAD + BAR_H) * dp + stretchBottom;
        float x0 = sideX(bw);
        float r = bw / 2;

        rect.set(x0, top, x0 + bw, bottom);
        clip.reset();
        clip.addRoundRect(rect, r, r, Path.Direction.CW);
        c.save();
        c.clipPath(clip);
        c.drawColor(bg);

        float fy = bottom - (bottom - top) * level;
        paint.setColor(fill);
        c.drawRect(x0, fy, x0 + bw, bottom, paint);

        if (expand > 0.02f) {
            // Simge, dolu olmayan yerde dolgu renginde, dolu yerde arka plan renginde.
            int alpha = Math.round(255 * expand * expand);
            float cx = x0 + bw / 2, cy = bottom - 22 * dp;
            c.save();
            c.clipRect(x0, top, x0 + bw, fy);
            drawIcon(c, cx, cy, fill, alpha);
            c.restore();
            c.save();
            c.clipRect(x0, fy, x0 + bw, bottom);
            drawIcon(c, cx, cy, bg, alpha);
            c.restore();
        }
        c.restore();
        hairline(c, r);
    }

    // ---- Noktalar ----

    private void drawDots(Canvas c) {
        float stretch = stretchTop + stretchBottom;
        float cw = (DOTS_W + (DOTS_W_WIDE - DOTS_W) * expand) * dp - stretch * 0.15f;
        float top = PAD * dp - stretchTop;
        float bottom = (PAD + DOTS_H) * dp + stretchBottom;
        float x0 = sideX(cw);
        float r = cw / 2;
        rect.set(x0, top, x0 + cw, bottom);
        paint.setColor(bg);
        c.drawRoundRect(rect, r, r, paint);
        hairline(c, r);

        float d = (7f + 3f * expand) * dp;
        float inset = Math.max((cw - d) / 2, 4 * dp);
        float first = bottom - inset - d / 2, last = top + inset + d / 2;
        float step = (first - last) / (DOT_COUNT - 1);
        float lit = level * DOT_COUNT;
        int edge = Math.round(lit) - 1;  // en üstteki (yarıdan fazla) yanan nokta
        float cx = x0 + cw / 2;
        for (int i = 0; i < DOT_COUNT; i++) {
            float cy = first - i * step;
            float rad = d / 2 * (i == edge ? 1f + 0.45f * pulse : 1f);
            paint.setColor(withAlpha(fill, 0x40));
            c.drawCircle(cx, cy, rad, paint);
            float on = clamp(lit - i);
            if (on > 0f) {
                paint.setColor(withAlpha(fill, Math.round(255 * on)));
                c.drawCircle(cx, cy, rad, paint);
            }
        }
    }

    // ---- Halka ----

    private void drawRing(Canvas c) {
        float d = (RING_D + (RING_D_WIDE - RING_D) * expand + 4f * pulse) * dp
                + stretchTop * 0.7f - stretchBottom * 0.5f;
        float r = d / 2;
        float cx = sideX(d) + r, cy = getHeight() / 2f;
        paint.setColor(bg);
        c.drawCircle(cx, cy, r, paint);
        stroke.setColor(0x2EFFFFFF);
        stroke.setStrokeWidth(dp);
        c.drawCircle(cx, cy, r - 0.5f * dp, stroke);

        float rr = r - 9f * dp;
        stroke.setStrokeWidth(3.5f * dp);
        stroke.setColor(withAlpha(fill, 0x40));
        c.drawCircle(cx, cy, rr, stroke);
        if (level > 0f) {
            stroke.setColor(fill);
            arc.set(cx - rr, cy - rr, cx + rr, cy + rr);
            c.drawArc(arc, -90f, 360f * level, false, stroke);
        }
        drawIcon(c, cx, cy, fill, 255);
    }

    // ---- Ada ----

    private void drawIsland(Canvas c) {
        float a = appear;
        float squeeze = (stretchTop + stretchBottom) * 0.15f;
        float fullW = (ISLAND_W + (ISLAND_W_WIDE - ISLAND_W) * expand + 6f * pulse) * dp;
        float fullH = (ISLAND_H + (ISLAND_H_WIDE - ISLAND_H) * expand + 2f * pulse) * dp - squeeze;
        float s = ISLAND_H * dp;  // kapalıyken kameranın etrafındaki daire
        float w = s + (fullW - s) * a;
        float h = s + (fullH - s) * clamp(a);
        float cx = getWidth() / 2f;
        float left = cx - w / 2 - stretchBottom, right = cx + w / 2 + stretchTop;
        float top = 0f;
        float r = h / 2;
        rect.set(left, top, right, top + h);
        paint.setColor(bg);
        c.drawRoundRect(rect, r, r, paint);
        if (preview) {
            paint.setColor(0xFF161616);  // kamera
            c.drawCircle(cx, top + s / 2, 6.5f * dp, paint);
        }

        float ca = clamp((a - 0.55f) / 0.45f);  // içerik açılmanın sonunda belirir
        if (ca <= 0f) return;
        int alpha = Math.round(255 * ca);
        float cy = top + h / 2;
        drawIcon(c, left + 26 * dp, cy, fill, alpha);
        // Çizgi kameranın sağında, kameranın üstünden geçmesin.
        float bx0 = cx + 16 * dp, bx1 = right - 20 * dp;
        stroke.setStrokeWidth((4f + 2f * expand) * dp);
        stroke.setColor(withAlpha(fill, Math.round(0x40 * ca)));
        c.drawLine(bx0, cy, bx1, cy, stroke);
        if (level > 0f) {
            stroke.setColor(withAlpha(fill, alpha));
            c.drawLine(bx0, cy, bx0 + (bx1 - bx0) * level, cy, stroke);
        }
    }

    // ---- ortak ----

    /** Siyah duvar kağıdında da görünsün diye çok ince bir kenar. rect'i değiştirir. */
    private void hairline(Canvas c, float r) {
        stroke.setColor(0x2EFFFFFF);
        stroke.setStrokeWidth(dp);
        rect.inset(0.5f * dp, 0.5f * dp);
        c.drawRoundRect(rect, r - 0.5f * dp, r - 0.5f * dp, stroke);
    }

    private void drawIcon(Canvas c, float cx, float cy, int color, int alpha) {
        float s = dp;
        float ox = cx - 3 * s;
        paint.setColor(color);
        paint.setAlpha(alpha);
        shape.reset();
        shape.moveTo(ox - 7 * s, cy - 3.5f * s);
        shape.lineTo(ox - 3 * s, cy - 3.5f * s);
        shape.lineTo(ox + 2 * s, cy - 8 * s);
        shape.lineTo(ox + 2 * s, cy + 8 * s);
        shape.lineTo(ox - 3 * s, cy + 3.5f * s);
        shape.lineTo(ox - 7 * s, cy + 3.5f * s);
        shape.close();
        c.drawPath(shape, paint);

        stroke.setColor(color);
        stroke.setAlpha(alpha);
        stroke.setStrokeWidth(1.8f * s);
        if (level <= 0.001f) {
            float x = ox + 8 * s, d = 3 * s;
            c.drawLine(x - d, cy - d, x + d, cy + d, stroke);
            c.drawLine(x - d, cy + d, x + d, cy - d, stroke);
        } else {
            arc.set(ox - 2 * s, cy - 4.5f * s, ox + 7 * s, cy + 4.5f * s);
            c.drawArc(arc, -55, 110, false, stroke);
            if (level > 0.5f) {
                arc.set(ox - 5 * s, cy - 9 * s, ox + 12 * s, cy + 9 * s);
                c.drawArc(arc, -55, 110, false, stroke);
            }
        }
    }

    private float dragLength() {
        switch (theme) {
            case THEME_ISLAND: return 120f;
            case THEME_DOTS: return DOTS_H;
            default: return BAR_H;
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_OUTSIDE:
                if (listener != null) listener.onOutside();
                return true;
            case MotionEvent.ACTION_DOWN: {
                ViewParent p = getParent();
                if (p != null) p.requestDisallowInterceptTouchEvent(true);
                cancel(levelAnim);
                removeCallbacks(collapse);
                dragging = true;
                startX = e.getX();
                startY = e.getY();
                startLevel = level;
                setExpanded(true);
                if (listener != null) listener.onTouching(true);
                return true;
            }
            case MotionEvent.ACTION_MOVE: {
                if (!dragging) return true;
                // Ada'da sağa sola, diğerlerinde yukarı aşağı.
                float delta = theme == THEME_ISLAND ? e.getX() - startX : startY - e.getY();
                float l = clamp(startLevel + delta / (dragLength() * dp));
                if (l != level) {
                    level = l;
                    invalidate();
                    if (listener != null) listener.onLevel(level);
                }
                return true;
            }
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                dragging = false;
                postDelayed(collapse, 900);
                if (listener != null) listener.onTouching(false);
                return true;
        }
        return super.onTouchEvent(e);
    }

    private static int withAlpha(int color, int alpha) {
        return (color & 0x00FFFFFF) | (Math.max(0, Math.min(255, alpha)) << 24);
    }

    private static void cancel(ValueAnimator a) {
        if (a != null) a.cancel();
    }

    private static float clamp(float v) {
        return Math.max(0f, Math.min(1f, v));
    }
}
