package br.com.helpfloripa.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** O cartão 9:16 do editor do Flash: foto (ou fundo do texto), traços do pincel, figurinhas e os dedos. Posições em fração do cartão, como na página. */
final class EditorPalco extends FrameLayout {
    interface Ao {
        void mexeu(String id, float x, float y, float f, Float r); void tocar(String id, JSONObject d); void apagar(String id); void foto(float z, float ox, float oy); void traco(JSONObject t);
        void movendo(boolean sim, boolean fig); void lixo(boolean sobre); void vazio(); float[] lixeira(); float colunaX(float y);
    }
    /** Um traço do pincel: pontos em fração (x, y, x, y...). */
    static final class Traco { String modo = "caneta"; int cor = Color.WHITE; float larg = .016f; float[] p = new float[64]; int n;
        void ponto(float x, float y) { if (n + 2 > p.length) p = java.util.Arrays.copyOf(p, p.length * 2); p[n++] = x; p[n++] = y; } }
    private static final class Fig { String id, tipo = "tx", visto = ""; JSONObject d; View v; int ver = -1; float x = .5f, y = .5f, r, k = 1, w = .1f, h = .1f, tw, th, f = 1, larg, alt; boolean card, some; }

    private final Activity a; private final Ao ao; private final float dp;
    private final Map<String, Fig> figs = new LinkedHashMap<>(); private JSONArray itens = new JSONArray();
    private final Map<String, Object[]> imagens = new HashMap<>(); // id → {versão, Bitmap | JSONObject}
    private Bitmap foto; private float fw = 1, fh = 1, z = 1, ox, oy; private boolean comFoto, fixa, texto, video; private int c1, c2; private Shader fundo, luz;
    private final List<Traco> tracos = new ArrayList<>(); private Bitmap risco; private Traco agora; private Traco pincel; // pincel = molde escolhido (null = fechado)
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), rosa = new Paint(); private final Matrix m = new Matrix();
    View area; // o campo do modo Texto

    EditorPalco(Activity a, Ao ao) { super(a); this.a = a; this.ao = ao; dp = a.getResources().getDisplayMetrics().density; setWillNotDraw(false); setClipChildren(true); setMotionEventSplittingEnabled(false); rosa.setColor(0xFFFF3D7F); rosa.setStrokeWidth(1.5f * dp); }

    // ---------- o que vem da página ----------
    void estado(boolean comFoto, boolean video, boolean texto, boolean fixa, int c1, int c2) { this.comFoto = comFoto; this.video = video; this.texto = texto; this.fixa = fixa; if (c1 != this.c1 || c2 != this.c2) { this.c1 = c1; this.c2 = c2; fundo = null; } invalidate(); }
    void foto(Bitmap b, float w, float h) { foto = b; fw = Math.max(1, w); fh = Math.max(1, h); invalidate(); }
    void posicao(float z, float ox, float oy) { if (fotoNoDedo) return; this.z = z; this.ox = ox * getWidth(); this.oy = oy * getWidth(); invalidate(); }
    void tracos(List<Traco> l) { tracos.clear(); tracos.addAll(l); refazerRisco(); }
    void pincel(Traco molde) { pincel = molde; agora = null; invalidate(); }
    boolean temTraco() { return !tracos.isEmpty(); }
    void tirarTraco() { if (!tracos.isEmpty()) { tracos.remove(tracos.size() - 1); refazerRisco(); } }
    void itens(JSONArray l) { itens = l; sincronizar(); }
    void imagem(String id, int versao, Object o) { imagens.put(id, new Object[]{versao, o}); sincronizar(); }

    /** O texto que está sendo editado some do cartão enquanto isso. */
    void editando(String id) { for (Fig f : figs.values()) if (f.v != null) f.v.setVisibility(f.id.equals(id) ? INVISIBLE : VISIBLE); }
    private void sincronizar() {
        for (Fig f : figs.values()) f.some = true;
        for (int i = 0; i < itens.length(); i++) {
            JSONObject d = itens.optJSONObject(i); if (d == null) continue; String id = d.optString("i"); Fig f = figs.get(id); Object[] im = imagens.get(id); int ver = d.optInt("v");
            boolean chegou = im != null && (int) im[0] == ver;
            if (f == null) { if (!chegou) continue; f = new Fig(); f.id = id; figs.put(id, f); }
            f.some = false; if (f == nas) continue; if (f.ver != ver && !chegou) { continue; }
            if (f.ver != ver) {
                f.ver = ver; boolean card = d.optInt("c") == 1;
                if (f.v == null || f.card != card) { if (f.v != null) removeView(f.v); f.card = card; f.v = card ? new MsgCartao(a) : new ImageView(a); addView(f.v, new LayoutParams(-2, -2)); }
                if (card) { JSONObject q = (JSONObject) im[1]; f.larg = (float) q.optDouble("w") * dp; f.alt = (float) q.optDouble("h") * dp; ((MsgCartao) f.v).por(q, null); } else { ImageView v = (ImageView) f.v; v.setImageBitmap((Bitmap) im[1]); v.setScaleType(ImageView.ScaleType.FIT_XY); v.setContentDescription(d.optJSONObject("tx") != null ? d.optJSONObject("tx").optString("t") : "Figurinha"); }
                f.visto = "";
            }
            String s = d.toString(); if (s.equals(f.visto)) continue; f.visto = s; f.d = d; f.tipo = d.optString("tp"); f.f = 1;
            f.x = (float) d.optDouble("x"); f.y = (float) d.optDouble("y"); f.r = (float) d.optDouble("r"); f.k = (float) d.optDouble("k", 1); f.w = (float) d.optDouble("w"); f.h = (float) d.optDouble("h"); f.tw = (float) d.optDouble("tw", f.w); f.th = (float) d.optDouble("th", f.h); f.v.setAlpha((float) d.optDouble("a", 1));
            if (!f.card) { LayoutParams l = (LayoutParams) f.v.getLayoutParams(); int w = Math.max(1, Math.round(f.w * getWidth())), h = Math.max(1, Math.round(f.h * getWidth())); if (l.width != w || l.height != h) { l.width = w; l.height = h; f.v.setLayoutParams(l); } }
            por(f);
        }
        for (java.util.Iterator<Fig> i = figs.values().iterator(); i.hasNext(); ) { Fig f = i.next(); if (f.some) { if (f == nas) largar(); if (f.v != null) removeView(f.v); imagens.remove(f.id); i.remove(); } }
        // A ordem da lista é a ordem de cima para baixo na tela.
        int n = 0; for (int i = 0; i < itens.length(); i++) { Fig f = figs.get(itens.optJSONObject(i).optString("i")); if (f == null || f.v == null) continue; f.v.setElevation(0); f.v.setTranslationZ(++n * .01f); }
    }
    private void por(Fig f) {
        if (f.v == null) return; float w = f.w * getWidth(), h = f.h * getWidth(), e = f.k * f.f * (f == nas && noLixo ? .45f : 1);
        if (f.card && f.larg > 0) { e *= w / f.larg; w = f.larg; h = f.alt; } // o cartão tem a medida de quando a página o desenhou
        f.v.setPivotX(w / 2); f.v.setPivotY(h / 2);
        f.v.setTranslationX(f.x * getWidth() - w / 2); f.v.setTranslationY(f.y * getHeight() - h / 2); f.v.setScaleX(e); f.v.setScaleY(e); f.v.setRotation(f.r);
    }
    @Override protected void onSizeChanged(int w, int h, int ow, int oh) { fundo = null; if (ow > 0) { ox = ox * w / ow; oy = oy * w / ow; } for (Fig f : figs.values()) { f.visto = ""; } refazerRisco(); post(this::sincronizar); }

    // ---------- desenho ----------
    @Override protected void onDraw(Canvas c) {
        int W = getWidth(), H = getHeight(); if (W == 0) return;
        if (video) c.drawColor(0, PorterDuff.Mode.CLEAR);
        else if (texto) {
            if (fundo == null) { fundo = new LinearGradient(0, 0, W * .6f, H, c1, c2, Shader.TileMode.CLAMP); luz = new RadialGradient(W * .25f, H * .12f, W * .9f, 0x2EFFFFFF, 0x00FFFFFF, Shader.TileMode.CLAMP); }
            p.setShader(fundo); c.drawRect(0, 0, W, H, p); p.setShader(luz); c.drawRect(0, 0, W, H, p); p.setShader(null);
        } else { c.drawColor(comFoto ? 0xFF000000 : 0xFF14181B); if (comFoto && foto != null) { float s = Math.max(W / fw, H / fh) * z, bs = s * fw / foto.getWidth(); m.reset(); m.postScale(bs, s * fh / foto.getHeight()); m.postTranslate(W / 2f + ox - fw * s / 2, H / 2f + oy - fh * s / 2); p.setColor(0xFFFFFFFF); c.drawBitmap(foto, m, p); if (EsperaFlash.aberta()) EsperaFlash.pronto(false); /* desenhada de verdade: a foto que veio da câmera pode sair da frente */ } }
        if (video) return;
        if (agora != null) { int n = c.saveLayer(0, 0, W, H, null); if (risco != null) c.drawBitmap(risco, 0, 0, p); pintar(c, agora, W, H); c.restoreToCount(n); } else if (risco != null) c.drawBitmap(risco, 0, 0, p);
    }
    @Override protected void dispatchDraw(Canvas c) { super.dispatchDraw(c); if (guiaV) c.drawLine(getWidth() / 2f, 0, getWidth() / 2f, getHeight(), rosa); if (guiaH) c.drawLine(0, getHeight() / 2f, getWidth(), getHeight() / 2f, rosa); }
    private void refazerRisco() {
        int W = getWidth(), H = getHeight(); if (tracos.isEmpty() || W == 0) { risco = null; invalidate(); return; }
        try { if (risco == null || risco.getWidth() != W || risco.getHeight() != H) risco = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); else risco.eraseColor(0); Canvas c = new Canvas(risco); for (Traco t : tracos) pintar(c, t, W, H); } catch (OutOfMemoryError e) { risco = null; }
        invalidate();
    }
    /** O mesmo desenho do pintarTracos da página. */
    private static void pintar(Canvas c, Traco t, int W, int H) {
        if (t.n < 2) return; Path q = new Path(); float[] a = t.p; int n = t.n / 2; q.moveTo(a[0] * W, a[1] * H); if (n == 1) q.lineTo(a[0] * W + .1f, a[1] * H + .1f);
        for (int i = 1; i < n - 1; i++) { float x = a[i * 2] * W, y = a[i * 2 + 1] * H; q.quadTo(x, y, (x + a[i * 2 + 2] * W) / 2, (y + a[i * 2 + 3] * H) / 2); } if (n > 1) q.lineTo(a[n * 2 - 2] * W, a[n * 2 - 1] * H);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setStyle(Paint.Style.STROKE); p.setStrokeJoin(Paint.Join.ROUND); p.setStrokeCap(Paint.Cap.ROUND); float l = Math.max(1, t.larg * W); p.setColor(t.cor);
        switch (t.modo) {
            case "borracha": p.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.CLEAR)); p.setStrokeWidth(l * 2); c.drawPath(q, p); break;
            case "marcador": p.setStrokeCap(Paint.Cap.BUTT); p.setAlpha(107); p.setStrokeWidth(l * 2.2f); c.drawPath(q, p); break;
            case "neon": p.setStrokeWidth(l * 1.3f); p.setShadowLayer(l * 1.2f, 0, 0, t.cor); c.drawPath(q, p); p.setShadowLayer(l * .4f, 0, 0, t.cor); p.setColor(Color.WHITE); p.setStrokeWidth(l * .55f); c.drawPath(q, p); break;
            default: p.setStrokeWidth(l); c.drawPath(q, p);
        }
    }

    // ---------- dedos ----------
    private Fig nas; private boolean mexeu, dois, noLixo, guiaV, guiaH, fotoNoDedo, vazio; private float bx, by, tx, ty, bd, ba, bf, br, bz, box, boy, ix, iy; private final float[] q1 = new float[2], q2 = new float[2];
    private Fig em(float x, float y) {
        Fig r = null; for (int i = 0; i < itens.length(); i++) { Fig f = figs.get(itens.optJSONObject(i).optString("i")); if (f == null || f.v == null || "or".equals(f.tipo)) continue; float e = f.k * getWidth(); if (EditorContas.dentro(x, y, f.x * getWidth(), f.y * getHeight(), f.tw * e, f.th * e, f.r, 10 * dp)) r = f; } return r;
    }
    @Override public boolean onInterceptTouchEvent(MotionEvent e) {
        if (pincel != null || area == null || area.getVisibility() != VISIBLE) return true;
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) return em(e.getX(), e.getY()) != null || !(e.getX() >= area.getLeft() && e.getX() <= area.getRight() && e.getY() >= area.getTop() && e.getY() <= area.getBottom()); return false;
    }
    @Override public boolean onTouchEvent(MotionEvent e) {
        if (pincel != null) return riscar(e);
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: largar(); nas = em(e.getX(), e.getY()); ix = e.getX(); iy = e.getY(); fotoNoDedo = nas == null && comFoto && !fixa; vazio = nas == null; mexeu = dois = false; base(e, -1); return true;
            case MotionEvent.ACTION_POINTER_DOWN: base(e, -1); vazio = false; return true;
            case MotionEvent.ACTION_MOVE: if (nas != null) moverFig(e); else if (fotoNoDedo) moverFoto(e); return true;
            case MotionEvent.ACTION_POINTER_UP: base(e, e.getActionIndex()); return true;
            case MotionEvent.ACTION_UP: soltou(true); return true;
            case MotionEvent.ACTION_CANCEL: soltou(false); return true;
            default: return true;
        }
    }
    /** Ponto de partida do gesto (de novo a cada dedo que entra ou sai). fora = o dedo que está saindo. */
    private void base(MotionEvent e, int fora) {
        int n = 0; for (int i = 0; i < e.getPointerCount() && n < 2; i++) { if (i == fora) continue; float[] q = n == 0 ? q1 : q2; q[0] = e.getX(i); q[1] = e.getY(i); n++; }
        dois = n == 2; if (dois) { bx = (q1[0] + q2[0]) / 2; by = (q1[1] + q2[1]) / 2; bd = Math.max(1, (float) Math.hypot(q1[0] - q2[0], q1[1] - q2[1])); ba = (float) Math.toDegrees(Math.atan2(q2[1] - q1[1], q2[0] - q1[0])); } else { bx = q1[0]; by = q1[1]; }
        if (nas != null) { tx = nas.x; ty = nas.y; bf = nas.f; br = nas.r; } bz = z; box = ox; boy = oy;
    }
    private void comecou(boolean fig) { if (mexeu) return; mexeu = true; vazio = false; ao.movendo(true, fig); }
    private void moverFig(MotionEvent e) {
        int W = getWidth(), H = getHeight(); Fig f = nas; float x = e.getX(), y = e.getY();
        if (dois && e.getPointerCount() >= 2) {
            float x2 = e.getX(1), y2 = e.getY(1); x = (x + x2) / 2; y = (y + y2) / 2; comecou(true); f.f = EditorContas.entre(bf * (float) Math.hypot(e.getX() - x2, e.getY() - y2) / bd, (float) f.d.optDouble("mn", .3), (float) f.d.optDouble("mx", 3));
            if (f.d.optInt("g") == 1) { float g = EditorContas.giro(br + (float) Math.toDegrees(Math.atan2(y2 - e.getY(), x2 - e.getX())) - ba); if (g == 0 && f.r != 0) toque(); f.r = g; girou = true; }
        } else { if (!mexeu && Math.hypot(x - ix, y - iy) < 6 * dp) return; comecou(true); }
        f.x = tx + (x - bx) / W; f.y = ty + (y - by) / H; prender(f);
        if (!dois) {
            boolean v = Math.abs(f.x - .5f) < .02f, h = Math.abs(f.y - .5f) < .012f && !"in".equals(f.tipo); if (v) f.x = .5f; if (h) f.y = .5f; if ((v && !guiaV) || (h && !guiaH)) toque(); guias(v, h);
            float[] l = ao.lixeira(); boolean s = Math.hypot(x - l[0], y - l[1]) < Math.max(52 * dp, l[2]); if (s != noLixo) { noLixo = s; ao.lixo(s); if (s) performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); }
        } else guias(false, false);
        por(f);
    }
    private boolean girou;
    private void prender(Fig f) { float e = f.k * f.f * getWidth(); float[] l = EditorContas.limitar(f.tipo, f.x, f.y, f.tw * e, f.th * e, getWidth(), getHeight(), dp); f.x = l[0]; f.y = l[1]; }
    private void moverFoto(MotionEvent e) {
        float x = e.getX(), y = e.getY(); if (dois && e.getPointerCount() >= 2) { float x2 = e.getX(1), y2 = e.getY(1); z = EditorContas.entre(bz * (float) Math.hypot(x - x2, y - y2) / bd, 1, 5); x = (x + x2) / 2; y = (y + y2) / 2; comecou(false); } else { if (!mexeu && Math.hypot(x - ix, y - iy) < 6 * dp) return; comecou(false); }
        float kz = z / bz; ox = box * kz + (x - bx); oy = boy * kz + (y - by); prenderFoto(); boolean v = Math.abs(ox) < 7 * dp, h = Math.abs(oy) < 7 * dp; if (v) ox = 0; if (h) oy = 0; guias(v, h); invalidate();
    }
    private void prenderFoto() { float[] l = EditorContas.foto(ox, oy, z, fw, fh, getWidth(), getHeight()); ox = l[0]; oy = l[1]; }
    private void guias(boolean v, boolean h) { if (v != guiaV || h != guiaH) { guiaV = v; guiaH = h; invalidate(); } }
    private void toque() { performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); }
    private long ultimo; private float ux, uy;
    private void soltou(boolean valeu) {
        Fig f = nas; boolean m = mexeu, l = noLixo, g = girou, eraFoto = fotoNoDedo && mexeu, toqueVazio = vazio && !mexeu && valeu; largar();
        if (f != null) {
            if (valeu && l) { f.some = true; ao.apagar(f.id); return; }
            if (m) { float c = ao.colunaX(f.y * getHeight()); if (c > 0 && f.x * getWidth() > c) f.x = Math.max(.05f, (c - 14 * dp) / getWidth()); por(f); ao.mexeu(f.id, f.x, f.y, f.f, g ? f.r : null); } else if (valeu) ao.tocar(f.id, f.d); return;
        }
        if (eraFoto) ao.foto(z, ox / getWidth(), oy / getWidth());
        else if (toqueVazio) {
            long t = android.os.SystemClock.uptimeMillis(); if (comFoto && !fixa && t - ultimo < 300 && Math.hypot(ix - ux, iy - uy) < 40 * dp) { z = 1; ox = oy = 0; invalidate(); ao.foto(1, 0, 0); ultimo = 0; return; } ultimo = t; ux = ix; uy = iy; ao.vazio();
        }
    }
    private void largar() { boolean m = mexeu; Fig f = nas; nas = null; mexeu = dois = noLixo = fotoNoDedo = girou = vazio = false; guias(false, false); if (f != null) por(f); if (m) { ao.lixo(false); ao.movendo(false, f != null); } }
    private boolean riscar(MotionEvent e) {
        float W = getWidth(), H = getHeight();
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: agora = new Traco(); agora.modo = pincel.modo; agora.cor = pincel.cor; agora.larg = pincel.larg; agora.ponto(e.getX() / W, e.getY() / H); ao.movendo(true, false); invalidate(); break;
            case MotionEvent.ACTION_MOVE: if (agora == null) break; for (int i = 0; i < e.getHistorySize(); i++) if (agora.n < 1700) agora.ponto(e.getHistoricalX(i) / W, e.getHistoricalY(i) / H); if (agora.n < 1790) agora.ponto(e.getX() / W, e.getY() / H); invalidate(); break;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: { Traco t = agora; agora = null; ao.movendo(false, false); if (t == null) break; tracos.add(t); if (risco == null || !new java.util.HashSet<>(java.util.Arrays.asList("caneta", "marcador", "neon", "borracha")).contains(t.modo)) refazerRisco(); else { pintar(new Canvas(risco), t, getWidth(), getHeight()); invalidate(); }
                JSONArray p = new JSONArray(); for (int i = 0; i < t.n; i++) p.put((Object) (Math.round(t.p[i] * 10000) / 10000.0)); try { ao.traco(new JSONObject().put("m", t.modo).put("c", EditorFlash.hex(t.cor)).put("l", t.larg).put("p", p)); } catch (org.json.JSONException ignored) {} break; }
            default: break;
        }
        return true;
    }
}
