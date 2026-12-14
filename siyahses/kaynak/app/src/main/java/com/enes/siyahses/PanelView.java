package com.enes.siyahses;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewParent;
import android.view.animation.PathInterpolator;

/**
 * iOS tarzı ince ses barı. Normalde ince bir çubuk; dokununca genişleyip
 * hoparlör simgesini gösterir, parmakla yukarı aşağı sürükleyerek ses ayarlanır.
 */
final class PanelView extends View {
    interface Listener {
        /** Parmakla sürüklenince yeni seviye (0..1). */
        void onLevel(float level);
        void onTouching(boolean down);
        void onOutside();
    }

    static final int ALIGN_LEFT = -1, ALIGN_CENTER = 0, ALIGN_RIGHT = 1;

    // dp cinsinden ölçüler
    private static final float THIN = 10f;     // normal genişlik
    private static final float WIDE = 46f;     // dokununca
    private static final float PRESS = 4f;     // tuşa basılınca eklenen kalınlık
    private static final float BAR_H = 160f;
    private static final float PAD = 14f;      // esneme payı (üst ve alt)
    private static final float TOUCH_W = 64f;  // dokunma alanı çubuktan geniş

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

    private int bg = 0xFF000000;
    private int fill = 0xFFFFFFFF;
    private int align = ALIGN_RIGHT;

    private float level = 0.5f;
    private float expand = 0f;
    private float pulse = 0f;
    private float stretchTop = 0f, stretchBottom = 0f;
    private ValueAnimator levelAnim, expandAnim, pulseAnim, bounceAnim;

    private boolean dragging;
    private float startY, startLevel;
    private Listener listener;

    PanelView(Context c) {
        super(c);
        dp = getResources().getDisplayMetrics().density;
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setStrokeCap(Paint.Cap.ROUND);
    }

    void setListener(Listener l) { listener = l; }

    void setAlign(int a) {
        align = a;
        invalidate();
    }

    void setColors(int bg, int fill) {
        this.bg = bg;
        this.fill = fill;
        invalidate();
    }

    float getLevel() { return level; }

    void setLevel(float l) {
        if (levelAnim != null) levelAnim.cancel();
        level = clamp(l);
        invalidate();
    }

    /** Seviyeyi yumuşakça değiştirir. Parmak bardayken dokunmaz. */
    void animateLevel(float target) {
        if (dragging) return;
        target = clamp(target);
        if (levelAnim != null) levelAnim.cancel();
        levelAnim = ValueAnimator.ofFloat(level, target);
        levelAnim.setDuration(180);
        levelAnim.setInterpolator(ease);
        levelAnim.addUpdateListener(a -> { level = (float) a.getAnimatedValue(); invalidate(); });
        levelAnim.start();
    }

    void setExpanded(boolean e) {
        float to = e ? 1f : 0f;
        if (expandAnim != null) expandAnim.cancel();
        if (expand == to) return;
        expandAnim = ValueAnimator.ofFloat(expand, to);
        expandAnim.setDuration(e ? 240 : 300);
        expandAnim.setInterpolator(ease);
        expandAnim.addUpdateListener(a -> { expand = (float) a.getAnimatedValue(); invalidate(); });
        expandAnim.start();
    }

    /** Ses tuşuna basılınca çubuk bir an kalınlaşır; basılı tutunca kalın kalır. */
    void press() {
        removeCallbacks(release);
        if (pulse < 1f && (pulseAnim == null || !pulseAnim.isRunning())) animatePulse(1f, 90);
        postDelayed(release, 160);
    }

    private void animatePulse(float to, long dur) {
        if (pulseAnim != null) pulseAnim.cancel();
        pulseAnim = ValueAnimator.ofFloat(pulse, to);
        pulseAnim.setDuration(dur);
        pulseAnim.setInterpolator(ease);
        pulseAnim.addUpdateListener(a -> { pulse = (float) a.getAnimatedValue(); invalidate(); });
        pulseAnim.start();
    }

    /** Ses zaten en yüksekte/en düşükteyken çubuk o yöne esneyip geri gelir. */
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

    /** Pencere kapanınca her şeyi başa al. */
    void reset() {
        for (ValueAnimator a : new ValueAnimator[]{levelAnim, expandAnim, pulseAnim, bounceAnim}) {
            if (a != null) a.cancel();
        }
        removeCallbacks(release);
        removeCallbacks(collapse);
        expand = 0f;
        pulse = 0f;
        stretchTop = stretchBottom = 0f;
        dragging = false;
        invalidate();
    }

    @Override
    protected void onMeasure(int w, int h) {
        setMeasuredDimension(Math.round(TOUCH_W * dp), Math.round((BAR_H + 2 * PAD) * dp));
    }

    @Override
    protected void onDraw(Canvas c) {
        float W = getWidth();
        float stretch = stretchTop + stretchBottom;
        float bw = (THIN + (WIDE - THIN) * expand + PRESS * pulse) * dp - stretch * 0.3f;
        float top = PAD * dp - stretchTop;
        float bottom = (PAD + BAR_H) * dp + stretchBottom;
        float x0 = align == ALIGN_RIGHT ? W - bw : align == ALIGN_LEFT ? 0 : (W - bw) / 2;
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

        // Siyah duvar kağıdında da görünsün diye çok ince bir kenar.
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

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_OUTSIDE:
                if (listener != null) listener.onOutside();
                return true;
            case MotionEvent.ACTION_DOWN: {
                ViewParent p = getParent();
                if (p != null) p.requestDisallowInterceptTouchEvent(true);
                if (levelAnim != null) levelAnim.cancel();
                removeCallbacks(collapse);
                dragging = true;
                startY = e.getY();
                startLevel = level;
                setExpanded(true);
                if (listener != null) listener.onTouching(true);
                return true;
            }
            case MotionEvent.ACTION_MOVE: {
                if (!dragging) return true;
                float l = clamp(startLevel + (startY - e.getY()) / (BAR_H * dp));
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

    private static float clamp(float v) {
        return Math.max(0f, Math.min(1f, v));
    }
}
