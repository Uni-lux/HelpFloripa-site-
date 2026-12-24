package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.text.TextPaint;
import android.text.TextUtils;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.accessibility.AccessibilityEvent;
import androidx.core.graphics.PathParser;
import androidx.core.view.ViewCompat;
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat;
import androidx.customview.widget.ExploreByTouchHelper;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Um cartão da conversa (pedido, Pix, mapa, presente, Help...) desenhado a partir da lista tirada do cartão da página
 * (conversa-nativa.js, retratar): as mesmas medidas (1 px do site = 1 dp), cores e botões. Tocar num botão avisa a página pelo número.
 */
final class MsgCartao extends View {
    interface Toque { void botao(int n); }
    private JSONArray l = new JSONArray();
    private float w = 1, h = 1; private final float dp;
    private Toque toque;
    private int apertado = -1;
    private static final class Bt { RectF r; float raio; int n; String nome; }
    private final List<Bt> botoes = new ArrayList<>();
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
    private final Map<String, IconeMsg> icones = new HashMap<>();
    private final Map<String, Path> tracos = new HashMap<>();
    private final Ajuda ajuda;

    MsgCartao(Context c) {
        super(c); dp = c.getResources().getDisplayMetrics().density;
        ajuda = new Ajuda(); ViewCompat.setAccessibilityDelegate(this, ajuda);
    }
    void por(JSONObject c, Toque t) {
        toque = t; w = (float) c.optDouble("w", 1); h = (float) c.optDouble("h", 1); l = c.optJSONArray("l"); if (l == null) l = new JSONArray();
        botoes.clear(); StringBuilder fala = new StringBuilder();
        for (int i = 0; i < l.length(); i++) {
            JSONArray x = l.optJSONArray(i); if (x == null) continue;
            if ("b".equals(x.optString(0))) { Bt b = new Bt(); b.r = caixa(x); JSONArray q = x.optJSONArray(5); b.raio = q != null ? (float) q.optDouble(0) : f(x, 5); b.n = x.optInt(6); b.nome = x.optString(7); botoes.add(b); }
            else if ("t".equals(x.optString(0))) fala.append(x.optString(5)).append(' ');
        }
        setContentDescription(fala.toString().trim());
        ajuda.invalidateRoot(); requestLayout(); invalidate();
    }
    private static float f(JSONArray x, int i) { return (float) x.optDouble(i, 0); }
    private static RectF caixa(JSONArray x) { return new RectF(f(x, 1), f(x, 2), f(x, 1) + f(x, 3), f(x, 2) + f(x, 4)); }
    @Override protected void onMeasure(int a, int b) { setMeasuredDimension(Math.round(w * dp), Math.round(h * dp)); }

    private static Path redondo(RectF r, Object raio) {
        Path q = new Path();
        if (raio instanceof JSONArray) { JSONArray a = (JSONArray) raio; float[] v = new float[8]; for (int i = 0; i < 4; i++) v[i * 2] = v[i * 2 + 1] = (float) a.optDouble(i); q.addRoundRect(r, v, Path.Direction.CW); }
        else { float v = raio instanceof Number ? ((Number) raio).floatValue() : 0; q.addRoundRect(r, v, v, Path.Direction.CW); }
        return q;
    }
    static Shader degrade(RectF r, JSONArray g) {
        double a = Math.toRadians(g.optDouble(0)); int n = g.length() - 1; int[] cs = new int[n]; for (int i = 0; i < n; i++) cs[i] = g.optInt(i + 1);
        float dx = (float) Math.sin(a), dy = (float) -Math.cos(a), t = (Math.abs(r.width() * dx) + Math.abs(r.height() * dy)) / 2;
        return new LinearGradient(r.centerX() - dx * t, r.centerY() - dy * t, r.centerX() + dx * t, r.centerY() + dy * t, cs, null, Shader.TileMode.CLAMP);
    }
    private static int com(int cor, float op) { return op >= 1 ? cor : (Math.round((cor >>> 24) * op) << 24) | (cor & 0xFFFFFF); }

    @Override protected void onDraw(Canvas c) {
        c.save(); c.scale(dp, dp); int pilha = 0;
        for (int i = 0; i < l.length(); i++) {
            JSONArray x = l.optJSONArray(i); if (x == null) continue;
            try {
                switch (x.optString(0)) {
                    case "r": fundo(c, x); break;
                    case "i": foto(c, x); break;
                    case "s": { RectF r = caixa(x); String k = x.optString(5) + x.optInt(6); IconeMsg ic = icones.get(k); if (ic == null) icones.put(k, ic = new IconeMsg(x.optString(5), com(x.optInt(6), f(x, 7)))); c.save(); c.translate(r.left, r.top); c.scale(r.width() / 240f, r.height() / 240f); ic.setBounds(0, 0, 240, 240); ic.draw(c); c.restore(); break; }
                    case "p": desenho(c, x); break;
                    case "t": texto(c, x); break;
                    case "c": c.save(); pilha++; c.clipPath(redondo(caixa(x), x.opt(5))); break;
                    case "f": if (pilha > 0) { c.restore(); pilha--; } break;
                    case "b": if (x.optInt(6) == apertado) { p.reset(); p.setAntiAlias(true); p.setColor(0x22808080); c.drawPath(redondo(caixa(x), x.opt(5)), p); } break;
                }
            } catch (RuntimeException ignored) {} // um pedaço estranho não derruba o cartão
        }
        while (pilha-- > 0) c.restore();
        c.restore();
    }
    private void fundo(Canvas c, JSONArray x) {
        RectF r = caixa(x); float op = x.isNull(11) ? 1 : f(x, 11); JSONArray g = x.optJSONArray(7);
        p.reset(); p.setAntiAlias(true); int cor = x.optInt(6);
        if (cor != 0) { p.setColor(com(cor, op)); c.drawPath(redondo(r, x.opt(5)), p); }
        if (g != null && g.length() > 2) { p.setColor(0xFFFFFFFF); p.setAlpha(Math.round(255 * op)); p.setShader(degrade(r, g)); c.drawPath(redondo(r, x.opt(5)), p); p.setShader(null); }
        float b = f(x, 8);
        if (b > 0) {
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(b); p.setColor(com(x.optInt(9), op));
            if (x.optInt(10) == 1) p.setPathEffect(new DashPathEffect(new float[]{4, 3}, 0));
            r.inset(b / 2, b / 2); c.drawPath(redondo(r, x.opt(5)), p);
        }
    }
    private void foto(Canvas c, JSONArray x) {
        RectF r = caixa(x); String u = x.optString(6);
        Bitmap b = MsgMidia.imagem(getContext(), u, (int) Math.min(1400, Math.max(200, Math.max(r.width(), r.height()) * dp * 1.2f)), k -> { if (k != null) invalidate(); });
        if (b == null) return;
        boolean cobre = x.optInt(7, 1) == 1; float k = cobre ? Math.max(r.width() / b.getWidth(), r.height() / b.getHeight()) : Math.min(r.width() / b.getWidth(), r.height() / b.getHeight());
        float bw = b.getWidth() * k, bh = b.getHeight() * k; RectF d = new RectF(r.centerX() - bw / 2, r.centerY() - bh / 2, r.centerX() + bw / 2, r.centerY() + bh / 2);
        p.reset(); p.setAntiAlias(true); p.setFilterBitmap(true); p.setAlpha(Math.round(255 * (x.isNull(8) ? 1 : f(x, 8))));
        c.save(); c.clipPath(redondo(r, x.opt(5))); c.drawBitmap(b, (Rect) null, d, p); c.restore();
    }
    private void desenho(Canvas c, JSONArray x) {
        RectF r = caixa(x); JSONArray ps = x.optJSONArray(7); if (ps == null) return;
        float op = f(x, 8);
        c.save(); c.translate(r.left, r.top); c.scale(r.width() / f(x, 5), r.height() / f(x, 6));
        for (int i = 0; i < ps.length(); i++) {
            JSONArray q = ps.optJSONArray(i); String d = q.optString(0); Path t = tracos.get(d);
            if (t == null) { try { t = PathParser.createPathFromPathData(d); } catch (RuntimeException e) { t = new Path(); } tracos.put(d, t); }
            p.reset(); p.setAntiAlias(true);
            if (q.optInt(1) != 0) { p.setColor(com(q.optInt(1), op)); c.drawPath(t, p); }
            if (q.optInt(2) != 0) { p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND); p.setStrokeWidth(f(q, 3)); p.setColor(com(q.optInt(2), op)); c.drawPath(t, p); }
        }
        c.restore();
    }
    private void texto(Canvas c, JSONArray x) {
        int est = x.optInt(9);
        tp.setTextSize(f(x, 6)); tp.setColor(com(x.optInt(8), f(x, 10)));
        tp.setTypeface(Typeface.create(Typeface.DEFAULT, (x.optInt(7) == 1 ? Typeface.BOLD : 0) | ((est & 1) != 0 ? Typeface.ITALIC : 0)));
        tp.setStrikeThruText((est & 2) != 0); tp.setUnderlineText((est & 4) != 0);
        String t = x.optString(5); float larg = f(x, 3), tem = tp.measureText(t);
        // A letra do WebView e a do app podem diferir por uma fração: aperta até 6%; mais que isso é texto cortado na página ("…").
        float k = tem > larg || tem > 0 && larg / tem < 1.09f ? larg / tem : 1; // e estica um pouco: valores alinhados à direita terminam juntos
        if (k < .94f) { t = TextUtils.ellipsize(t, tp, larg + .5f, TextUtils.TruncateAt.END).toString(); k = 1; }
        Paint.FontMetrics m = tp.getFontMetrics(); float y = f(x, 2) + (f(x, 4) - (m.descent - m.ascent)) / 2 - m.ascent;
        if (k < 1) { c.save(); c.translate(f(x, 1), 0); c.scale(k, 1); c.drawText(t, 0, y, tp); c.restore(); } else c.drawText(t, f(x, 1), y, tp);
    }

    // ---------- toque ----------
    private float x0, y0;
    private Bt em(float x, float y) { Bt r = null; for (Bt b : botoes) if (b.r.contains(x / dp, y / dp)) r = b; return r; } // o de dentro ganha
    @Override public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: { Bt b = em(e.getX(), e.getY()); if (b == null) return false; x0 = e.getX(); y0 = e.getY(); apertado = b.n; invalidate(); return true; }
            case MotionEvent.ACTION_MOVE: if (Math.hypot(e.getX() - x0, e.getY() - y0) > ViewConfiguration.get(getContext()).getScaledTouchSlop()) soltar(); return true;
            case MotionEvent.ACTION_UP: { int n = apertado; soltar(); if (n >= 0 && toque != null) { playSoundEffect(android.view.SoundEffectConstants.CLICK); toque.botao(n); } return true; }
            case MotionEvent.ACTION_CANCEL: soltar(); return true;
        }
        return false;
    }
    private void soltar() { if (apertado >= 0) { apertado = -1; invalidate(); } }
    @Override public boolean dispatchHoverEvent(MotionEvent e) { return ajuda.dispatchHoverEvent(e) || super.dispatchHoverEvent(e); }
    /** Leitor de tela: cada botão do cartão pode ser achado e tocado. */
    private final class Ajuda extends ExploreByTouchHelper {
        Ajuda() { super(MsgCartao.this); }
        @Override protected int getVirtualViewAt(float x, float y) { Bt b = em(x, y); return b == null ? HOST_ID : botoes.indexOf(b); }
        @Override protected void getVisibleVirtualViews(List<Integer> v) { for (int i = 0; i < botoes.size(); i++) v.add(i); }
        @Override protected void onPopulateNodeForVirtualView(int i, AccessibilityNodeInfoCompat n) {
            Bt b = i >= 0 && i < botoes.size() ? botoes.get(i) : null; Rect r = new Rect(0, 0, 1, 1);
            if (b != null) r.set(Math.round(b.r.left * dp), Math.round(b.r.top * dp), Math.max(1, Math.round(b.r.right * dp)), Math.max(1, Math.round(b.r.bottom * dp)));
            n.setContentDescription(b == null || b.nome.isEmpty() ? "Abrir" : b.nome); n.setBoundsInParent(r); n.setClassName("android.widget.Button"); n.addAction(AccessibilityNodeInfoCompat.ACTION_CLICK);
        }
        @Override protected boolean onPerformActionForVirtualView(int i, int a, android.os.Bundle x) { if (a != AccessibilityNodeInfoCompat.ACTION_CLICK || i >= botoes.size() || toque == null) return false; toque.botao(botoes.get(i).n); sendEventForVirtualView(i, AccessibilityEvent.TYPE_VIEW_CLICKED); return true; }
    }
}
