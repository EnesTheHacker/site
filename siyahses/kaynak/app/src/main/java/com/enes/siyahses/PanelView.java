package com.enes.siyahses;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.View;

/** Dikey ses barı: arka plan rengi, dolu kısım rengi, hoparlör simgesi ve yüzde. */
final class PanelView extends View {
    interface Listener {
        void onLevel(float level);
        void onOutside();
    }

    private final float dp;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint text = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path clip = new Path();
    private final Path shape = new Path();
    private final RectF rect = new RectF();
    private int bg = 0xFF000000;
    private int fill = 0xFFFFFFFF;
    private float level = 0.5f;
    private Listener listener;

    PanelView(Context c) {
        super(c);
        dp = getResources().getDisplayMetrics().density;
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setStrokeCap(Paint.Cap.ROUND);
        text.setTextAlign(Paint.Align.CENTER);
        text.setTextSize(13 * dp);
        text.setFakeBoldText(true);
    }

    void setListener(Listener l) { listener = l; }

    void setColors(int bg, int fill) {
        this.bg = bg;
        this.fill = fill;
        invalidate();
    }

    void setLevel(float l) {
        level = Math.max(0f, Math.min(1f, l));
        invalidate();
    }

    @Override
    protected void onMeasure(int w, int h) {
        setMeasuredDimension((int) (66 * dp), (int) (236 * dp));
    }

    @Override
    protected void onDraw(Canvas c) {
        float w = getWidth(), h = getHeight(), r = 24 * dp;
        rect.set(0, 0, w, h);
        clip.reset();
        clip.addRoundRect(rect, r, r, Path.Direction.CW);
        c.save();
        c.clipPath(clip);
        c.drawColor(bg);

        float fy = h - h * level;
        paint.setColor(fill);
        c.drawRect(0, fy, w, h, paint);

        // Dolu olmayan yerde simge dolgu renginde, dolu yerde arka plan renginde görünür.
        c.save();
        c.clipRect(0, 0, w, fy);
        drawContent(c, w, h, fill);
        c.restore();
        c.save();
        c.clipRect(0, fy, w, h);
        drawContent(c, w, h, bg);
        c.restore();
        c.restore();

        stroke.setColor(0x26FFFFFF);
        stroke.setStrokeWidth(1 * dp);
        rect.inset(0.5f * dp, 0.5f * dp);
        c.drawRoundRect(rect, r, r, stroke);
    }

    private void drawContent(Canvas c, float w, float h, int color) {
        text.setColor(color);
        text.setAlpha(210);
        c.drawText(Math.round(level * 100) + "", w / 2, 30 * dp, text);

        float cx = w / 2 - 3 * dp, cy = h - 30 * dp;
        paint.setColor(color);
        shape.reset();
        shape.moveTo(cx - 9 * dp, cy - 4 * dp);
        shape.lineTo(cx - 4 * dp, cy - 4 * dp);
        shape.lineTo(cx + 2 * dp, cy - 9 * dp);
        shape.lineTo(cx + 2 * dp, cy + 9 * dp);
        shape.lineTo(cx - 4 * dp, cy + 4 * dp);
        shape.lineTo(cx - 9 * dp, cy + 4 * dp);
        shape.close();
        c.drawPath(shape, paint);

        stroke.setColor(color);
        stroke.setStrokeWidth(2.2f * dp);
        if (level <= 0f) {
            float x = cx + 9 * dp, s = 3.5f * dp;
            c.drawLine(x - s, cy - s, x + s, cy + s, stroke);
            c.drawLine(x - s, cy + s, x + s, cy - s, stroke);
        } else {
            RectF a = new RectF(cx - 2 * dp, cy - 5 * dp, cx + 8 * dp, cy + 5 * dp);
            c.drawArc(a, -50, 100, false, stroke);
            if (level > 0.5f) {
                a.set(cx - 5 * dp, cy - 10 * dp, cx + 13 * dp, cy + 10 * dp);
                c.drawArc(a, -50, 100, false, stroke);
            }
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_OUTSIDE:
                if (listener != null) listener.onOutside();
                return true;
            case MotionEvent.ACTION_DOWN:
                getParent().requestDisallowInterceptTouchEvent(true);
                // fall through
            case MotionEvent.ACTION_MOVE:
            case MotionEvent.ACTION_UP:
                float l = (getHeight() - e.getY()) / getHeight();
                setLevel(l);
                if (listener != null) listener.onLevel(level);
                return true;
        }
        return super.onTouchEvent(e);
    }
}
