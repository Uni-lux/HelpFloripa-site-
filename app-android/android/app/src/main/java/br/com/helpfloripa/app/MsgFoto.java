package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ScaleGestureDetector;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.MediaController;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.VideoView;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

/** Foto (pinça, toque duplo, arrastar para baixo fecha) ou vídeo da conversa em tela cheia. "marca" = conteúdo protegido: @ de quem vê e sem baixar. */
final class MsgFoto {
    private MsgFoto() {}
    static void marca(Canvas c, int w, int h, String t, float dp) {
        if (t == null || t.isEmpty()) return;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setTextAlign(Paint.Align.CENTER); p.setFakeBoldText(true); p.setTextSize(14 * dp);
        for (float y = 60 * dp; y < h + 60 * dp; y += 150 * dp) for (float x = 100 * dp; x < w + 120 * dp; x += 240 * dp) { c.save(); c.rotate(-24, x, y); p.setColor(0x3A000000); c.drawText(t, x + dp, y + dp, p); p.setColor(0x52FFFFFF); c.drawText(t, x, y, p); c.restore(); }
    }
    static Dialog abrir(Activity a, MsgVisual v, String url, String quem, String quando, String marca, boolean video, Runnable baixar) {
        Dialog d = new Dialog(a, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        FrameLayout r = new FrameLayout(a); r.setBackgroundColor(0xFF000000);
        ProgressBar roda = new ProgressBar(a);
        TextView falhou = v.txt(15, 0xFFFFFFFF, false); falhou.setText("Não deu para abrir. Confira a internet e tente de novo."); falhou.setGravity(Gravity.CENTER); falhou.setVisibility(View.GONE);
        if (video) {
            VideoView vv = new VideoView(a); MediaController mc = new MediaController(a); mc.setAnchorView(vv); vv.setMediaController(mc);
            r.addView(vv, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
            vv.setOnPreparedListener(m -> { roda.setVisibility(View.GONE); vv.start(); });
            vv.setOnErrorListener((m, x, y) -> { roda.setVisibility(View.GONE); falhou.setVisibility(View.VISIBLE); return true; });
            vv.setVideoURI(Uri.parse(url)); d.setOnDismissListener(x -> vv.stopPlayback());
        } else {
            Zoom z = new Zoom(a, d::dismiss); r.addView(z, new FrameLayout.LayoutParams(-1, -1));
            MsgMidia.Pronto p = b -> { roda.setVisibility(View.GONE); if (b != null) z.por(b); else falhou.setVisibility(View.VISIBLE); };
            Bitmap b = MsgMidia.imagem(a, url, 2400, p); if (b != null) p.ok(b);
        }
        if (!marca.isEmpty()) { View m = new View(a) { @Override protected void onDraw(Canvas c) { marca(c, getWidth(), getHeight(), marca, v.dp); } }; r.addView(m, new FrameLayout.LayoutParams(-1, -1)); m.setClickable(false); }
        r.addView(roda, new FrameLayout.LayoutParams(v.px(40), v.px(40), Gravity.CENTER)); r.addView(falhou, new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER));
        LinearLayout topo = v.fila(Gravity.CENTER_VERTICAL); topo.setBackgroundColor(0x99000000);
        topo.addView(v.botao("voltar", "Fechar", 0xFFFFFFFF, 48, 24, x -> d.dismiss()));
        LinearLayout tx = v.coluna(); TextView n = v.umaLinha(v.txt(16, 0xFFFFFFFF, true)); n.setText(quem); TextView q = v.txt(12.5f, 0xCCFFFFFF, false); q.setText(quando); tx.addView(n); tx.addView(q); topo.addView(tx, MsgVisual.lp(0, -2, 1));
        if (marca.isEmpty() && baixar != null) topo.addView(v.botao("baixar", "Baixar", 0xFFFFFFFF, 48, 23, x -> baixar.run()));
        r.addView(topo, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));
        d.setContentView(r, new ViewGroup.LayoutParams(-1, -1));
        if (d.getWindow() != null) {
            WindowCompat.setDecorFitsSystemWindows(d.getWindow(), false); d.getWindow().setNavigationBarColor(0xFF000000); WindowCompat.getInsetsController(d.getWindow(), r).setAppearanceLightStatusBars(false);
            if ((a.getWindow().getAttributes().flags & android.view.WindowManager.LayoutParams.FLAG_SECURE) != 0 || !marca.isEmpty()) d.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE); // conteúdo protegido: print sai preto
            ViewCompat.setOnApplyWindowInsetsListener(r, (x, i) -> { androidx.core.graphics.Insets s = i.getInsets(WindowInsetsCompat.Type.systemBars()); topo.setPadding(0, s.top, 0, 0); return i; });
        }
        d.show(); return d;
    }

    static final class Zoom extends ImageView {
        private final Matrix m = new Matrix(); private float base = 1, k = 1, x, y, ux, uy, desceu; private boolean varios; private Bitmap b; private final ScaleGestureDetector pinca; private final GestureDetector toque; private final Runnable fechar;
        Zoom(Activity a, Runnable fechar) {
            super(a); this.fechar = fechar; setScaleType(ScaleType.MATRIX); setContentDescription("Foto");
            pinca = new ScaleGestureDetector(a, new ScaleGestureDetector.SimpleOnScaleGestureListener() { @Override public boolean onScale(ScaleGestureDetector g) { escalar(g.getScaleFactor(), g.getFocusX(), g.getFocusY()); return true; } });
            toque = new GestureDetector(a, new GestureDetector.SimpleOnGestureListener() { @Override public boolean onDown(MotionEvent e) { return true; } @Override public boolean onDoubleTap(MotionEvent e) { if (k > 1.05f) { k = 1; x = y = 0; aplicar(); } else escalar(2.5f, e.getX(), e.getY()); return true; } });
        }
        void por(Bitmap n) { b = n; setImageBitmap(n); encaixar(); }
        @Override protected void onSizeChanged(int w, int h, int a, int c) { encaixar(); }
        private void encaixar() { if (b == null || getWidth() == 0) return; base = Math.min(getWidth() / (float) b.getWidth(), getHeight() / (float) b.getHeight()); k = 1; x = y = 0; aplicar(); }
        private void escalar(float f, float fx, float fy) { float n = Math.max(1, Math.min(6, k * f)), r = n / k; float cx = fx - getWidth() / 2f, cy = fy - getHeight() / 2f; x = cx - (cx - x) * r; y = cy - (cy - y) * r; k = n; aplicar(); }
        private void aplicar() {
            if (b == null) return; float w = b.getWidth() * base * k, h = b.getHeight() * base * k, mx = Math.max(0, (w - getWidth()) / 2), my = Math.max(0, (h - getHeight()) / 2);
            x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
            m.setRectToRect(new RectF(0, 0, b.getWidth(), b.getHeight()), new RectF((getWidth() - w) / 2 + x, (getHeight() - h) / 2 + y, (getWidth() + w) / 2 + x, (getHeight() + h) / 2 + y), Matrix.ScaleToFit.FILL); setImageMatrix(m);
        }
        @Override public boolean onTouchEvent(MotionEvent e) {
            pinca.onTouchEvent(e); toque.onTouchEvent(e);
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN: case MotionEvent.ACTION_POINTER_DOWN: case MotionEvent.ACTION_POINTER_UP: ux = e.getRawX(); uy = e.getRawY(); desceu = 0; varios = e.getPointerCount() > 1; break;
                case MotionEvent.ACTION_MOVE: {
                    float rx = e.getRawX(), ry = e.getRawY(); // da tela, não da foto (que anda junto com o dedo)
                    if (e.getPointerCount() == 1 && !varios) { if (k > 1.02f) { x += rx - ux; y += ry - uy; aplicar(); } else { desceu += ry - uy; setTranslationY(Math.max(0, desceu)); } }
                    if (e.getPointerCount() == 1) varios = false;
                    ux = rx; uy = ry; break;
                }
                case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: if (k <= 1.02f && desceu > getHeight() / 6f) fechar.run(); else animate().translationY(0).setDuration(160); desceu = 0; break;
            }
            return true;
        }
    }
}
