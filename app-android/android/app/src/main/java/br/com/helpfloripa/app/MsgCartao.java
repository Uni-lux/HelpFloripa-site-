package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.SweepGradient;
import android.graphics.Typeface;
import android.text.TextPaint;
import android.text.TextUtils;
import android.view.MotionEvent;
import android.view.VelocityTracker;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.accessibility.AccessibilityEvent;
import android.widget.OverScroller;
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
 * (retrato.js): as mesmas medidas (1 px do site = 1 dp), cores e botões. Tocar num botão avisa a página pelo número.
 */
final class MsgCartao extends View {
    interface Toque { void botao(int n); default void segurar(int n) {} }
    private JSONArray l = new JSONArray();
    private float w = 1, h = 1; private final float dp;
    private Toque toque;
    private int apertado = -1;
    private static final class Bt { RectF r; float raio; int n; String nome; boolean segura, marcado; Faixa f; }
    /** Fileira que rola para o lado. */
    private static final class Faixa { RectF r; float larg, desl; }
    private final List<Faixa> faixas = new ArrayList<>(); private Faixa rolando;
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
        List<Faixa> antes = new ArrayList<>(faixas); faixas.clear(); Faixa dentro = null;
        botoes.clear(); StringBuilder fala = new StringBuilder();
        for (int i = 0; i < l.length(); i++) {
            JSONArray x = l.optJSONArray(i); if (x == null) continue;
            if ("b".equals(x.optString(0))) { Bt b = new Bt(); b.r = caixa(x); JSONArray q = x.optJSONArray(5); b.raio = q != null ? (float) q.optDouble(0) : f(x, 5); b.n = x.optInt(6); b.nome = x.optString(7); b.segura = x.optInt(8) == 1; b.marcado = x.optInt(9) == 1; b.f = dentro; botoes.add(b); }
            else if ("h".equals(x.optString(0))) {
                dentro = new Faixa(); dentro.r = caixa(x); dentro.larg = f(x, 5); dentro.desl = f(x, 6); int k = faixas.size();
                if (k < antes.size() && Math.abs(antes.get(k).larg - dentro.larg) < 1) dentro.desl = antes.get(k).desl; // continua onde a pessoa deixou
                faixas.add(dentro);
            } else if ("j".equals(x.optString(0))) dentro = null;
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
    /** Degradê com paradas: reto (l), redondo (r) ou em leque (c). */
    static Shader rico(RectF r, JSONObject o) {
        JSONArray c = o.optJSONArray("c"), s = o.optJSONArray("s"), g = o.optJSONArray("g"); if (c == null || s == null || c.length() < 2 || s.length() != c.length()) return null;
        int n = c.length(); int[] cs = new int[n]; float[] ps = new float[n]; for (int i = 0; i < n; i++) { cs[i] = c.optInt(i); ps[i] = (float) s.optDouble(i); }
        String t = o.optString("t");
        if ("l".equals(t)) {
            double a = Math.toRadians(o.optDouble("a", 180)); float dx = (float) Math.sin(a), dy = (float) -Math.cos(a), k = (Math.abs(r.width() * dx) + Math.abs(r.height() * dy)) / 2;
            return new LinearGradient(r.centerX() - dx * k, r.centerY() - dy * k, r.centerX() + dx * k, r.centerY() + dy * k, cs, ps, Shader.TileMode.CLAMP);
        }
        if (g == null) return null; Matrix m = new Matrix(); float x = r.left + (float) g.optDouble(0), y = r.top + (float) g.optDouble(1);
        if ("c".equals(t)) { Shader h = new SweepGradient(x, y, cs, ps); m.setRotate((float) o.optDouble("a", 0) - 90, x, y); h.setLocalMatrix(m); return h; }
        float rx = (float) g.optDouble(2), ry = (float) g.optDouble(3); if (!(rx > 0) || !(ry > 0)) return null;
        Shader h = new RadialGradient(0, 0, 1, cs, ps, Shader.TileMode.CLAMP); m.setScale(rx, ry); m.postTranslate(x, y); h.setLocalMatrix(m); return h;
    }
    private static int com(int cor, float op) { return op >= 1 ? cor : (Math.round((cor >>> 24) * op) << 24) | (cor & 0xFFFFFF); }

    @Override protected void onDraw(Canvas c) {
        c.save(); c.scale(dp, dp); int pilha = 0, faixa = 0;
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
                    case "h": { Faixa q = faixas.get(faixa++); c.save(); pilha++; c.clipRect(q.r); c.translate(-q.desl, 0); break; }
                    case "j": if (pilha > 0) { c.restore(); pilha--; } break;
                    case "f": if (pilha > 0) { c.restore(); pilha--; } break;
                    case "b": if (x.optInt(6) == apertado) { p.reset(); p.setAntiAlias(true); p.setColor(0x22808080); c.drawPath(redondo(caixa(x), x.opt(5)), p); } break;
                }
            } catch (RuntimeException ignored) {} // um pedaço estranho não derruba o cartão
        }
        while (pilha-- > 0) c.restore();
        c.restore();
    }
    private void fundo(Canvas c, JSONArray x) {
        RectF r = caixa(x); float op = x.isNull(11) ? 1 : f(x, 11); JSONArray g = x.optJSONArray(7); JSONObject gr = x.optJSONObject(7);
        p.reset(); p.setAntiAlias(true); int cor = x.optInt(6);
        if (cor != 0) { p.setColor(com(cor, op)); c.drawPath(redondo(r, x.opt(5)), p); }
        if (g != null && g.length() > 2) { p.setColor(0xFFFFFFFF); p.setAlpha(Math.round(255 * op)); p.setShader(degrade(r, g)); c.drawPath(redondo(r, x.opt(5)), p); p.setShader(null); }
        if (gr != null) { Shader sh = rico(r, gr); if (sh != null) { p.setColor(0xFFFFFFFF); p.setAlpha(Math.round(255 * op)); p.setShader(sh); c.drawPath(redondo(r, x.opt(5)), p); p.setShader(null); } }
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
        int peso = x.optInt(13); tp.setLetterSpacing(x.isNull(12) || f(x, 6) <= 0 ? 0 : f(x, 12) / f(x, 6));
        Typeface tf = x.optInt(11) == 1 ? marca(getContext()) : Typeface.DEFAULT;
        if (peso > 0 && android.os.Build.VERSION.SDK_INT >= 28) tp.setTypeface(Typeface.create(tf, peso, (est & 1) != 0));
        else tp.setTypeface(Typeface.create(tf, (x.optInt(7) == 1 ? Typeface.BOLD : 0) | ((est & 1) != 0 ? Typeface.ITALIC : 0)));
        tp.setStrikeThruText((est & 2) != 0); tp.setUnderlineText((est & 4) != 0);
        String t = x.optString(5); float larg = f(x, 3), tem = tp.measureText(t);
        // A letra do WebView e a do app podem diferir por uma fração: aperta até 6%; mais que isso é texto cortado na página ("…").
        float k = tem > larg || tem > 0 && larg / tem < 1.09f ? larg / tem : 1; // e estica um pouco: valores alinhados à direita terminam juntos
        if (k < .94f && x.optInt(14) == 0) { t = TextUtils.ellipsize(t, tp, larg + .5f, TextUtils.TruncateAt.END).toString(); k = 1; }
        Paint.FontMetrics m = tp.getFontMetrics(); float y = f(x, 2) + (f(x, 4) - (m.descent - m.ascent)) / 2 - m.ascent;
        if (k < 1) { c.save(); c.translate(f(x, 1), 0); c.scale(k, 1); c.drawText(t, 0, y, tp); c.restore(); } else c.drawText(t, f(x, 1), y, tp);
    }

    private static Typeface sora;
    private static Typeface marca(Context c) { if (sora == null) { try { sora = androidx.core.content.res.ResourcesCompat.getFont(c, R.font.marca_sora); } catch (RuntimeException ignored) {} if (sora == null) sora = Typeface.DEFAULT; } return sora; }

    // ---------- toque ----------
    private float x0, y0, desl0; private boolean segurou; private Bt alvo; private VelocityTracker vel; private OverScroller anda;
    private final Runnable segurar = () -> { Bt b = alvo; if (b == null || apertado != b.n || toque == null) return; segurou = true; soltar(); performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS); toque.segurar(b.n); };
    private Bt em(float x, float y) { // o de dentro ganha
        Bt r = null; float a = x / dp, h = y / dp;
        for (Bt b : botoes) if (b.f == null ? b.r.contains(a, h) : b.f.r.contains(a, h) && b.r.contains(a + b.f.desl, h)) r = b;
        return r;
    }
    private Faixa faixaEm(float x, float y) { for (Faixa f : faixas) if (f.r.contains(x / dp, y / dp)) return f; return null; }
    /** Há uma fileira aqui que ainda anda para esse lado? (o dedo para o lado é dela, não da troca de aba) */
    boolean rolaPara(float x, float y, int lado) { Faixa f = faixaEm(x, y); return f != null && (lado > 0 ? f.desl > 1 : f.desl < f.larg - f.r.width() - 1); }
    private void por(Faixa f, float v) { f.desl = Math.max(0, Math.min(Math.max(0, f.larg - f.r.width()), v)); invalidate(); }
    @Override public void computeScroll() { if (anda != null && rolando != null && anda.computeScrollOffset()) { por(rolando, anda.getCurrX() / dp); postInvalidateOnAnimation(); } }
    @Override public boolean onTouchEvent(MotionEvent e) {
        float folga = ViewConfiguration.get(getContext()).getScaledTouchSlop();
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: {
                Bt b = em(e.getX(), e.getY()); Faixa q = faixaEm(e.getX(), e.getY()); if (anda != null) anda.abortAnimation(); if (b == null && q == null) return false;
                x0 = e.getX(); y0 = e.getY(); segurou = false; alvo = b; rolando = q; if (q != null) { desl0 = q.desl; vel = VelocityTracker.obtain(); vel.addMovement(e); }
                if (b != null) { apertado = b.n; invalidate(); if (b.segura) postDelayed(segurar, 430); } return true;
            }
            case MotionEvent.ACTION_MOVE: {
                if (vel != null) vel.addMovement(e); float dx = e.getX() - x0, dy = e.getY() - y0;
                if (Math.hypot(dx, dy) > folga) { boolean ainda = apertado >= 0; soltar(); if (rolando != null && (ainda || alvo == null) && Math.abs(dx) > Math.abs(dy) && getParent() != null) getParent().requestDisallowInterceptTouchEvent(true); }
                if (rolando != null && apertado < 0 && Math.abs(dx) > folga / 2) por(rolando, desl0 - dx / dp); return true;
            }
            case MotionEvent.ACTION_UP: {
                int n = apertado; soltar(); if (n >= 0 && !segurou && toque != null) { playSoundEffect(android.view.SoundEffectConstants.CLICK); toque.botao(n); }
                else if (vel != null && rolando != null && n < 0) { vel.addMovement(e); vel.computeCurrentVelocity(1000); if (anda == null) anda = new OverScroller(getContext()); anda.fling(Math.round(rolando.desl * dp), 0, Math.round(-vel.getXVelocity()), 0, 0, Math.round(Math.max(0, rolando.larg - rolando.r.width()) * dp), 0, 0); postInvalidateOnAnimation(); }
                if (vel != null) { vel.recycle(); vel = null; } return true;
            }
            case MotionEvent.ACTION_CANCEL: soltar(); if (vel != null) { vel.recycle(); vel = null; } return true;
        }
        return false;
    }
    private void soltar() { removeCallbacks(segurar); if (apertado >= 0) { apertado = -1; invalidate(); } }
    @Override public boolean dispatchHoverEvent(MotionEvent e) { return ajuda.dispatchHoverEvent(e) || super.dispatchHoverEvent(e); }
    /** O nome do botão n (a página confere antes de apertar). */
    String nome(int n) { for (Bt b : botoes) if (b.n == n) return b.nome; return ""; }
    /** Leitor de tela: cada botão do cartão pode ser achado e tocado. */
    private final class Ajuda extends ExploreByTouchHelper {
        Ajuda() { super(MsgCartao.this); }
        @Override protected int getVirtualViewAt(float x, float y) { Bt b = em(x, y); return b == null ? HOST_ID : botoes.indexOf(b); }
        @Override protected void getVisibleVirtualViews(List<Integer> v) { for (int i = 0; i < botoes.size(); i++) v.add(i); }
        @Override protected void onPopulateNodeForVirtualView(int i, AccessibilityNodeInfoCompat n) {
            Bt b = i >= 0 && i < botoes.size() ? botoes.get(i) : null; Rect r = new Rect(0, 0, 1, 1);
            float an = b == null || b.f == null ? 0 : b.f.desl; if (b != null) r.set(Math.round((b.r.left - an) * dp), Math.round(b.r.top * dp), Math.max(1, Math.round((b.r.right - an) * dp)), Math.max(1, Math.round(b.r.bottom * dp)));
            n.setContentDescription(b == null || b.nome.isEmpty() ? "Abrir" : b.nome); n.setBoundsInParent(r); n.setClassName("android.widget.Button"); if (b != null) { n.setSelected(b.marcado); if (b.segura) n.addAction(AccessibilityNodeInfoCompat.ACTION_LONG_CLICK); } n.addAction(AccessibilityNodeInfoCompat.ACTION_CLICK);
        }
        @Override protected boolean onPerformActionForVirtualView(int i, int a, android.os.Bundle x) { if (a == AccessibilityNodeInfoCompat.ACTION_LONG_CLICK && i < botoes.size() && botoes.get(i).segura && toque != null) { toque.segurar(botoes.get(i).n); return true; } if (a != AccessibilityNodeInfoCompat.ACTION_CLICK || i >= botoes.size() || toque == null) return false; toque.botao(botoes.get(i).n); sendEventForVirtualView(i, AccessibilityEvent.TYPE_VIEW_CLICKED); return true; }
    }
}
