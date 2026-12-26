package br.com.helpfloripa.app;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.os.SystemClock;
import android.view.View;
import org.json.JSONArray;
import org.json.JSONException;

/**
 * Publicação em baralho (27/12/2026, pedido do dono: "passando muito rápido", passar com o dedo como no Instagram). A página manda as fotos e as medidas
 * (["m", x, y, w, h, carta x, carta y, carta w, carta h, cantos, borda, qual baralho, qual está em cima, nº na página, [fotos]]; retrato.js) e aqui a carta de cima acompanha o dedo:
 * para a esquerda passa, para a direita volta a anterior; tocar também passa. As mesmas contas da página (pub-modelos.js). Tudo pelo relógio.
 */
final class MsgBaralho {
    interface Foto { void desenhar(Canvas c, JSONArray item); }
    private static final int A_VISTA = 5; // cartas empilhadas à vista
    private final View v; private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    RectF area, carta; String id; int n; private float canto, borda; private JSONArray dados; private JSONArray[] fotos = new JSONArray[0];
    int topo; float t; // t: quanto a carta andou (0 parada, 1 passou, -1 voltou a anterior)
    private float de, para; private long em; private int dur; private boolean anda, solto;
    private final Runnable aoPassar;

    MsgBaralho(View v, Runnable aoPassar) { this.v = v; this.aoPassar = aoPassar; }
    private static float f(JSONArray x, int i) { return (float) x.optDouble(i, 0); }
    /** O desenho que veio da página. A carta em que a pessoa está fica; só muda se foi a página que passou. */
    void por(JSONArray x) {
        area = new RectF(f(x, 1), f(x, 2), f(x, 1) + f(x, 3), f(x, 2) + f(x, 4)); carta = new RectF(area.left + f(x, 5), area.top + f(x, 6), area.left + f(x, 5) + f(x, 7), area.top + f(x, 6) + f(x, 8));
        canto = f(x, 9); borda = f(x, 10); JSONArray u = x.optJSONArray(14); if (u == null) u = new JSONArray(); int era = dados == null ? -1 : dados.optInt(12), vem = x.optInt(12); boolean mesmo = id != null && id.equals(x.optString(11));
        id = x.optString(11); dados = x; n = x.optInt(13); fotos = new JSONArray[u.length()]; float b = borda;
        for (int i = 0; i < fotos.length; i++) try { fotos[i] = new JSONArray().put("i").put(carta.left + b).put(carta.top + b).put(carta.width() - 2 * b).put(carta.height() - 2 * b).put(Math.max(0, canto - b)).put(u.optString(i)).put(1).put(1); } catch (JSONException e) { fotos[i] = new JSONArray(); }
        if (!mesmo) { topo = certo(vem); t = 0; anda = false; } else if (vem != era && certo(vem) != topo) { boolean proxima = !anda && certo(vem) == certo(topo + 1); if (proxima) levar(1, 620, false); else { topo = certo(vem); t = 0; anda = false; } }
        topo = certo(topo);
    }
    private int certo(int i) { int q = fotos.length; return q == 0 ? 0 : ((i % q) + q) % q; }
    boolean tem(float x, float y) { return fotos.length > 1 && area.contains(x, y); }
    /** As fotos que precisam ficar abertas: as empilhadas à vista e a anterior. */
    JSONArray[] perto() { int q = Math.min(fotos.length, A_VISTA + 2); JSONArray[] r = new JSONArray[q]; for (int i = 0; i < q; i++) r[i] = fotos[certo(topo - 1 + i)]; return r; }

    // ---------- dedo ----------
    void pegar() { if (anda) acabar(); }
    void mover(float dx) { t = Math.max(-1, Math.min(1, -dx / (carta.width() * 1.15f))); v.invalidate(); }
    /** v: velocidade do dedo em px do site por segundo. */
    void soltar(float vel) { int lado = t > 0 ? 1 : t < 0 ? -1 : 0; boolean vai = lado != 0 && (Math.abs(t) > .25f || Math.abs(vel) > 400 && Math.signum(-vel) == lado); levar(vai ? lado : 0, vai ? Math.round(200 + 300 * (1 - Math.abs(t))) : 260, true); }
    void passar() { if (anda) acabar(); levar(1, 620, false); }
    private void levar(float para, int ms, boolean solto) { de = t; this.para = para; dur = ms; this.solto = solto; em = SystemClock.uptimeMillis(); anda = true; v.postInvalidateOnAnimation(); }
    private void acabar() {
        boolean foi = para != 0; anda = false; t = 0; if (foi) { topo = certo(topo + (int) para); try { if (dados.optInt(12) != topo) { dados.put(12, topo); aoPassar.run(); } } catch (JSONException ignored) {} }
        v.invalidate();
    }

    // ---------- desenho ----------
    private static float giro(int k) { return k == 0 ? 0 : k % 2 == 1 ? 6 : -5; }
    void desenhar(Canvas c, Foto f) {
        int q = fotos.length; if (q == 0) return;
        if (anda) {
            float k = Math.min(1, (SystemClock.uptimeMillis() - em) / (float) dur), e = solto ? 1 - (1 - k) * (1 - k) * (1 - k) : k < .5f ? 4 * k * k * k : 1 - (float) Math.pow(-2 * k + 2, 3) / 2;
            t = de + (para - de) * e; if (k >= 1) acabar(); else v.postInvalidateOnAnimation();
        }
        float u = Math.abs(t); boolean volta = t < 0; c.save(); c.clipRect(area);
        // A que acabou de sair vai aparecendo atrás das outras.
        if (!volta && u > .6f && q - 1 < A_VISTA && q > 1) uma(c, f, topo, q - 1, (u - .6f) / .4f);
        for (int k = Math.min(q - 1, A_VISTA); k >= (volta ? 0 : 1); k--) { if (volta && k == q - 1) continue; float d = volta ? k + u : k - u; if (d < A_VISTA) uma(c, f, certo(topo + k), d, d > A_VISTA - 1 ? A_VISTA - d : 1); }
        naMao(c, f, volta ? certo(topo - 1) : topo, volta ? 1 - u : u); c.restore();
        String s = (certo(topo + (u > .5f ? volta ? -1 : 1 : 0)) + 1) + "/" + q; p.reset(); p.setAntiAlias(true); p.setTextSize(12); p.setTypeface(android.graphics.Typeface.DEFAULT_BOLD); float w = p.measureText(s) + 20;
        RectF r = new RectF(area.right - 12 - w, area.top + 10, area.right - 12, area.top + 34); p.setColor(0x99000000); c.drawRoundRect(r, 12, 12, p); p.setColor(0xFFFFFFFF); c.drawText(s, r.left + 10, r.centerY() + 4.3f, p);
    }
    /** Carta empilhada na profundidade d (0 = em cima). */
    private void uma(Canvas c, Foto f, int i, float d, float alfa) {
        int b = (int) Math.floor(d); float g = giro(b) + (giro(b + 1) - giro(b)) * (d - b), e = 1 - .05f * d; c.save(); c.translate(d * .06f * carta.width(), 0); c.rotate(g, carta.centerX(), carta.centerY()); c.scale(e, e, carta.centerX(), carta.centerY());
        folha(c, f, i, Math.min(1, d) * .2f, alfa); c.restore();
    }
    /** A carta que o dedo leva: e = 0 no lugar, 1 = já saiu. */
    private void naMao(Canvas c, Foto f, int i, float e) { c.save(); c.translate(-1.35f * e * carta.width(), 0); c.rotate(-16 * e, carta.centerX(), carta.centerY()); folha(c, f, i, 0, e > .7f ? Math.max(0, 1 - (e - .7f) / .3f) : 1); c.restore(); }
    private void folha(Canvas c, Foto f, int i, float escuro, float alfa) {
        if (alfa <= .01f) return; int s = -1; if (alfa < 1) { RectF r = new RectF(carta); s = c.saveLayerAlpha(r.left, r.top, r.right, r.bottom, Math.round(255 * alfa)); }
        p.reset(); p.setAntiAlias(true); if (borda > 0) { p.setColor(0xFFFFFFFF); c.drawRoundRect(carta, canto, canto, p); } RectF d = new RectF(carta); d.inset(borda, borda); float q = Math.max(0, canto - borda); p.setColor(0xFF15191C); c.drawRoundRect(d, q, q, p); f.desenhar(c, fotos[i]);
        if (escuro > 0) { p.reset(); p.setAntiAlias(true); p.setColor(Math.round(255 * escuro) << 24); c.drawRoundRect(carta, canto, canto, p); } if (s >= 0) c.restoreToCount(s);
    }
}
