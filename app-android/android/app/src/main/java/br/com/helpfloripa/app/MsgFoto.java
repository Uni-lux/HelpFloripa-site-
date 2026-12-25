package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Bitmap;
import android.graphics.Matrix;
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

/** Foto (pinça, toque duplo, arrastar para baixo fecha) ou vídeo da conversa em tela cheia. Conteúdo protegido ("pr"): sem baixar, e o print sai preto. */
final class MsgFoto {
    private MsgFoto() {}
    interface Fonte { void obter(org.json.JSONObject o, MsgAudio.Dado d); }
    /** itens = uma foto/vídeo ou o álbum inteiro (arrastar para o lado passa). */
    static Dialog abrir(Activity a, MsgVisual v, java.util.List<org.json.JSONObject> itens, int primeiro, String quem, String dia, Fonte fonte, MsgAudio.Dado baixar) {
        Dialog d = new Dialog(a, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        FrameLayout r = new FrameLayout(a), palco = new FrameLayout(a); r.setBackgroundColor(0xFF000000); r.addView(palco, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout topo = v.fila(Gravity.CENTER_VERTICAL); topo.setBackgroundColor(0x99000000); topo.addView(v.botao("voltar", "Fechar", 0xFFFFFFFF, 48, 24, x -> d.dismiss()));
        LinearLayout tx = v.coluna(); TextView n = v.umaLinha(v.txt(16, 0xFFFFFFFF, true)); n.setText(quem); TextView q = v.txt(12.5f, 0xCCFFFFFF, false); tx.addView(n); tx.addView(q); topo.addView(tx, MsgVisual.lp(0, -2, 1));
        final int[] i = {primeiro}; final String[] url = {""}; final VideoView[] tocando = {null}; final java.util.function.IntConsumer[] ir = {null}; boolean prot = false; for (org.json.JSONObject o : itens) prot |= !o.optString("pr").isEmpty();
        View bx = v.botao("baixar", "Baixar", 0xFFFFFFFF, 48, 23, x -> { if (!url[0].isEmpty()) baixar.ok(url[0]); }); if (!prot) topo.addView(bx);
        r.addView(topo, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));
        View antes = v.botao("voltar", "Anterior", 0xFFFFFFFF, 44, 22, x -> ir[0].accept(-1)), depois = v.botao("voltar", "Próxima", 0xFFFFFFFF, 44, 22, x -> ir[0].accept(1)); depois.setRotation(180);
        for (View s : new View[]{antes, depois}) { s.setBackground(v.forma(0x66000000, 22)); FrameLayout.LayoutParams l = new FrameLayout.LayoutParams(v.px(44), v.px(44), Gravity.CENTER_VERTICAL | (s == antes ? Gravity.START : Gravity.END)); l.setMargins(v.px(8), 0, v.px(8), 0); r.addView(s, l); }
        Runnable pintar = () -> {
            org.json.JSONObject o = itens.get(i[0]); boolean video = "video".equals(o.optString("k")); if (tocando[0] != null) { tocando[0].stopPlayback(); tocando[0] = null; } palco.removeAllViews(); url[0] = "";
            q.setText(dia + ", " + o.optString("h") + (itens.size() > 1 ? "  ·  " + (i[0] + 1) + " de " + itens.size() : "")); antes.setVisibility(i[0] > 0 ? View.VISIBLE : View.GONE); depois.setVisibility(i[0] < itens.size() - 1 ? View.VISIBLE : View.GONE);
            ProgressBar roda = new ProgressBar(a); TextView falhou = v.txt(15, 0xFFFFFFFF, false); falhou.setText("Não deu para abrir. Confira a internet e tente de novo."); falhou.setGravity(Gravity.CENTER); falhou.setVisibility(View.GONE); final int agora = i[0];
            fonte.obter(o, u0 -> {
                if (agora != i[0] || !d.isShowing() && palco.getWindowToken() != null) return; if (u0.isEmpty()) { roda.setVisibility(View.GONE); falhou.setVisibility(View.VISIBLE); return; }
                String u = u0.startsWith("data:") || !u0.contains("#") ? u0 : u0.substring(0, u0.indexOf('#')); url[0] = u;
                if (video) {
                    VideoView vv = new VideoView(a); tocando[0] = vv; MediaController mc = new MediaController(a); mc.setAnchorView(vv); vv.setMediaController(mc); palco.addView(vv, 0, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
                    vv.setOnPreparedListener(m -> { roda.setVisibility(View.GONE); vv.start(); }); vv.setOnErrorListener((m, x, y) -> { roda.setVisibility(View.GONE); falhou.setVisibility(View.VISIBLE); return true; }); vv.setVideoURI(Uri.parse(u));
                } else {
                    Zoom z = new Zoom(a, d::dismiss, x -> ir[0].accept(x)); palco.addView(z, 0, new FrameLayout.LayoutParams(-1, -1));
                    MsgMidia.Pronto p = b -> { roda.setVisibility(View.GONE); if (b != null) z.por(b); else falhou.setVisibility(View.VISIBLE); }; Bitmap b = MsgMidia.imagem(a, u, 2400, p); if (b != null) p.ok(b);
                }
            });
            palco.addView(roda, new FrameLayout.LayoutParams(v.px(40), v.px(40), Gravity.CENTER)); palco.addView(falhou, new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER)); if (!url[0].isEmpty() && palco.getChildAt(0) instanceof Zoom && ((Zoom) palco.getChildAt(0)).b != null) roda.setVisibility(View.GONE);
        };
        ir[0] = x -> { int k = i[0] + x; if (k < 0 || k >= itens.size()) return; i[0] = k; pintar.run(); };
        d.setContentView(r, new ViewGroup.LayoutParams(-1, -1)); d.setOnDismissListener(x -> { if (tocando[0] != null) tocando[0].stopPlayback(); });
        if (d.getWindow() != null) {
            WindowCompat.setDecorFitsSystemWindows(d.getWindow(), false); d.getWindow().setNavigationBarColor(0xFF000000); WindowCompat.getInsetsController(d.getWindow(), r).setAppearanceLightStatusBars(false);
            if ((a.getWindow().getAttributes().flags & android.view.WindowManager.LayoutParams.FLAG_SECURE) != 0 || prot) d.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE); // conteúdo protegido: print sai preto
            ViewCompat.setOnApplyWindowInsetsListener(r, (x, in) -> { androidx.core.graphics.Insets s = in.getInsets(WindowInsetsCompat.Type.systemBars()); topo.setPadding(0, s.top, 0, 0); return in; });
        }
        d.show(); pintar.run(); return d;
    }

    static final class Zoom extends ImageView {
        private final Matrix m = new Matrix(); private float base = 1, k = 1, x, y, ux, uy, desceu; private boolean varios; private Bitmap b; private final ScaleGestureDetector pinca; private final GestureDetector toque; private final Runnable fechar; private final java.util.function.IntConsumer lado; private float foi;
        Zoom(Activity a, Runnable fechar, java.util.function.IntConsumer lado) {
            super(a); this.fechar = fechar; this.lado = lado; setScaleType(ScaleType.MATRIX); setContentDescription("Foto");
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
                case MotionEvent.ACTION_DOWN: case MotionEvent.ACTION_POINTER_DOWN: case MotionEvent.ACTION_POINTER_UP: ux = e.getRawX(); uy = e.getRawY(); desceu = foi = 0; varios = e.getPointerCount() > 1; break;
                case MotionEvent.ACTION_MOVE: {
                    float rx = e.getRawX(), ry = e.getRawY(); // da tela, não da foto (que anda junto com o dedo)
                    if (e.getPointerCount() == 1 && !varios) { if (k > 1.02f) { x += rx - ux; y += ry - uy; aplicar(); } else { desceu += ry - uy; foi += rx - ux; if (Math.abs(foi) > Math.abs(desceu)) { setTranslationX(foi * .6f); setTranslationY(0); } else { setTranslationX(0); setTranslationY(Math.max(0, desceu)); } } }
                    if (e.getPointerCount() == 1) varios = false;
                    ux = rx; uy = ry; break;
                }
                case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: if (k <= 1.02f && Math.abs(foi) > getWidth() / 6f && Math.abs(foi) > Math.abs(desceu)) { animate().translationX(0).setDuration(120); lado.accept(foi < 0 ? 1 : -1); } else if (k <= 1.02f && desceu > getHeight() / 6f && desceu > Math.abs(foi)) fechar.run(); else animate().translationX(0).translationY(0).setDuration(160); desceu = foi = 0; break;
            }
            return true;
        }
    }
}
