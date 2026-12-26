package br.com.helpfloripa.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.DecelerateInterpolator;

/**
 * Zoom com dois dedos numa foto das telas desenhadas pelo app (Diário, Perfil; 26/12/2026, pedido do dono): a foto sai do lugar por cima de tudo, cresce e
 * anda com os dedos, e volta para o lugar quando solta. Nas páginas quem faz é o zoom-foto.js.
 */
final class ZoomFoto extends View {
    private final Bitmap foto; private final RectF lugar; private final Matrix m = new Matrix(); private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final float d0, mx, my; private float k = 1, x, y; private boolean saindo;

    private ZoomFoto(Context c, Bitmap foto, RectF lugar, float d0, float mx, float my) { super(c); this.foto = foto; this.lugar = lugar; this.d0 = Math.max(1, d0); this.mx = mx; this.my = my; }

    /** lugar = onde a foto está, em pontos da raiz; o evento vem em pontos do vidro (raw). */
    static ZoomFoto abrir(ViewGroup raiz, Bitmap foto, RectF lugar, float dist, float mx, float my) {
        ZoomFoto z = new ZoomFoto(raiz.getContext(), foto, lugar, dist, mx, my); z.setTranslationZ(900); raiz.addView(z, new ViewGroup.LayoutParams(-1, -1)); return z;
    }
    static float dist(MotionEvent e) { return (float) Math.hypot(e.getX(0) - e.getX(1), e.getY(0) - e.getY(1)); }
    /** Os dedos andaram: distância e meio de agora. */
    void mover(float dist, float cx, float cy) { if (saindo) return; k = Math.max(1, Math.min(5, dist / d0)); x = cx - mx; y = cy - my; invalidate(); }
    float escala() { return k; }
    void soltar() {
        if (saindo) return; saindo = true; float k0 = k, x0 = x, y0 = y; ValueAnimator a = ValueAnimator.ofFloat(1, 0); a.setDuration(220); a.setInterpolator(new DecelerateInterpolator(1.6f));
        a.addUpdateListener(v -> { float f = (float) v.getAnimatedValue(); k = 1 + (k0 - 1) * f; x = x0 * f; y = y0 * f; invalidate(); });
        a.addListener(new android.animation.AnimatorListenerAdapter() { @Override public void onAnimationEnd(android.animation.Animator q) { ViewGroup pai = (ViewGroup) getParent(); if (pai != null) pai.removeView(ZoomFoto.this); } });
        a.start();
    }
    @Override protected void onDraw(Canvas c) {
        c.drawColor(Math.round(Math.min(.8f, (k - 1) * .55f) * 255) << 24);
        m.setRectToRect(new RectF(0, 0, foto.getWidth(), foto.getHeight()), lugar, Matrix.ScaleToFit.FILL); m.postScale(k, k, mx, my); m.postTranslate(x, y); c.drawBitmap(foto, m, p);
    }
    @Override public boolean onTouchEvent(MotionEvent e) { return false; }
}
