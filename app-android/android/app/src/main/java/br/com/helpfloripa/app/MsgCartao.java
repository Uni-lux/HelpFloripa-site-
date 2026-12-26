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
    interface Toque { void botao(int n); default void segurar(int n) {} /** dois toques rápidos (curtir) */ default void duplo(int n) {} /** a fileira que anda uma foto por vez parou em x */ default void trilho(int n, float x) {} /** um toque no vídeo */ default void video() {} /** baralho: passou para a carta topo */ default void baralho(int n, int topo) {} }
    private JSONArray l = new JSONArray();
    private float w = 1, h = 1; private final float dp;
    private Toque toque;
    private int apertado = -1;
    private static final class Bt { RectF r; float raio; int n; String nome; boolean segura, marcado; Faixa f; }
    /** Fileira que rola para o lado. */
    private static final class Faixa { RectF r; float larg, desl; boolean pagina; int n; }
    /** Área em que dois toques rápidos curtem. */
    private static final class Duplo { RectF r; int n; }
    private final List<Duplo> duplos = new ArrayList<>(); private JSONArray video; private boolean buraco;
    private final List<Faixa> faixas = new ArrayList<>(); private Faixa rolando;
    private final List<Bt> botoes = new ArrayList<>();
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
    private final Map<String, IconeMsg> icones = new HashMap<>();
    private final Map<String, Path> tracos = new HashMap<>();
    // As fotos deste cartão ficam com ele enquanto está na tela. Só na memória comum, uma expulsava a outra e o cartão se redesenhava sem parar (vídeo do
    // dono, 26/12/2026: a publicação em baralho, com 4 fotos, piscava).
    private final Map<String, Bitmap> fotos = new HashMap<>(); private int pedidos; private Faixa naFaixa;
    private final Ajuda ajuda;

    MsgCartao(Context c) {
        super(c); dp = c.getResources().getDisplayMetrics().density;
        ajuda = new Ajuda(); ViewCompat.setAccessibilityDelegate(this, ajuda);
    }
    void por(JSONObject c, Toque t) {
        JSONArray monte = null; toque = t; w = (float) c.optDouble("w", 1); h = (float) c.optDouble("h", 1); l = c.optJSONArray("l"); if (l == null) l = new JSONArray();
        List<Faixa> antes = new ArrayList<>(faixas); faixas.clear(); Faixa dentro = null;
        int mexendo = antes.indexOf(rolando); botoes.clear(); duplos.clear(); video = null; StringBuilder fala = new StringBuilder();
        for (int i = 0; i < l.length(); i++) {
            JSONArray x = l.optJSONArray(i); if (x == null) continue;
            if ("b".equals(x.optString(0))) { Bt b = new Bt(); b.r = caixa(x); JSONArray q = x.optJSONArray(5); b.raio = q != null ? (float) q.optDouble(0) : f(x, 5); b.n = x.optInt(6); b.nome = x.optString(7); b.segura = x.optInt(8) == 1; b.marcado = x.optInt(9) == 1; b.f = dentro; botoes.add(b); }
            else if ("h".equals(x.optString(0))) {
                dentro = new Faixa(); dentro.r = caixa(x); dentro.larg = f(x, 5); dentro.desl = f(x, 6); dentro.pagina = x.optInt(7) == 1; dentro.n = x.optInt(8); int k = faixas.size();
                if (k < antes.size() && Math.abs(antes.get(k).larg - dentro.larg) < 1) dentro.desl = antes.get(k).desl; // continua onde a pessoa deixou
                faixas.add(dentro);
            } else if ("j".equals(x.optString(0))) dentro = null;
            else if ("d".equals(x.optString(0))) { Duplo d = new Duplo(); d.r = caixa(x); d.n = x.optInt(6); duplos.add(d); }
            else if ("v".equals(x.optString(0)) && video == null) video = x;
            else if ("m".equals(x.optString(0))) monte = x;
            else if ("t".equals(x.optString(0))) fala.append(x.optString(5)).append(' ');
        }
        // O desenho chegou de novo com o dedo na fileira: ela continua sendo a mesma (parava de responder no meio de passar várias fotos).
        if (mexendo >= 0) rolando = mexendo < faixas.size() ? faixas.get(mexendo) : null;
        if (monte == null) { baralho = null; noBaralho = false; } else { if (baralho == null) baralho = new MsgBaralho(this, () -> { limparFotos(); if (toque != null && baralho != null) toque.baralho(baralho.n, baralho.topo); }); baralho.por(monte); }
        setContentDescription(fala.toString().trim());
        limparFotos();
        ajuda.invalidateRoot(); requestLayout(); invalidate();
    }
    private MsgBaralho baralho; private boolean noBaralho;
    private void limparFotos() { java.util.Set<String> usa = new java.util.HashSet<>(); if (baralho != null) for (JSONArray x : baralho.perto()) usa.add(chave(x)); for (int i = 0; i < l.length(); i++) { JSONArray x = l.optJSONArray(i); if (x != null && "i".equals(x.optString(0))) usa.add(chave(x)); } fotos.keySet().retainAll(usa); }
    /** ["v", x, y, w, h, cantos, endereço, sem som?, cobre?] ou null. */
    JSONArray video() { return video; }
    /** O vídeo que está por baixo já tem imagem: o cartão abre um buraco no lugar dele. */
    void buraco(boolean sim) { if (buraco == sim) return; buraco = sim; setLayerType(sim ? LAYER_TYPE_HARDWARE : LAYER_TYPE_NONE, null); invalidate(); }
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
            if (soFoto && !"icfhjqkzm".contains(x.optString(0))) continue; // no zoom vai só a foto, sem o "1/3" nem os botões por cima
            try {
                switch (x.optString(0)) {
                    case "r": fundo(c, x); break;
                    case "i": foto(c, x); break;
                    case "m": if (baralho != null) baralho.desenhar(c, this::foto); break;
                    case "s": { RectF r = caixa(x); String k = x.optString(5) + x.optInt(6); IconeMsg ic = icones.get(k); if (ic == null) icones.put(k, ic = new IconeMsg(x.optString(5), com(x.optInt(6), f(x, 7)))); c.save(); c.translate(r.left, r.top); c.scale(r.width() / 240f, r.height() / 240f); ic.setBounds(0, 0, 240, 240); ic.draw(c); c.restore(); break; }
                    case "p": desenho(c, x); break;
                    case "v": if (buraco) { p.reset(); p.setAntiAlias(true); p.setXfermode(new android.graphics.PorterDuffXfermode(android.graphics.PorterDuff.Mode.CLEAR)); c.drawPath(redondo(caixa(x), x.opt(5)), p); p.setXfermode(null); } break;
                    case "t": texto(c, x); break;
                    case "c": c.save(); pilha++; c.clipPath(redondo(caixa(x), x.opt(5))); break;
                    case "h": { Faixa q = faixas.get(faixa++); naFaixa = q.pagina ? q : null; c.save(); pilha++; c.clipRect(q.r); c.translate(-q.desl, 0); break; }
                    case "j": naFaixa = null; if (pilha > 0) { c.restore(); pilha--; } break;
                    // inclinado (["q", eixo x, eixo y, graus] … ["z"]) e recortado numa forma (["k", x, y, w, h, [pontos]] … ["z"])
                    case "q": c.save(); pilha++; c.rotate(f(x, 3), f(x, 1), f(x, 2)); break;
                    case "k": { c.save(); pilha++; JSONArray q = x.optJSONArray(5); if (q != null && q.length() > 5) { Path t = new Path(); for (int k = 0; k + 1 < q.length(); k += 2) { float a = f(x, 1) + f(q, k), b = f(x, 2) + f(q, k + 1); if (k == 0) t.moveTo(a, b); else t.lineTo(a, b); } t.close(); c.clipPath(t); } break; }
                    case "z": if (pilha > 0) { c.restore(); pilha--; } break;
                    case "f": if (pilha > 0) { c.restore(); pilha--; } break;
                    case "b": if (x.optInt(6) == apertado) { p.reset(); p.setAntiAlias(true); p.setColor(0x22808080); c.drawPath(redondo(caixa(x), x.opt(5)), p); } break;
                }
            } catch (RuntimeException ignored) {} // um pedaço estranho não derruba o cartão
        }
        while (pilha-- > 0) c.restore();
        if (!soFoto) pulo(c);
        c.restore();
    }
    // ---------- coração que pula na foto (dois toques) ----------
    private static final Path CORACAO = PathParser.createPathFromPathData("M12 20.7 4.3 13.2a5.1 5.1 0 0 1 7.2-7.2l.5.5.5-.5a5.1 5.1 0 0 1 7.2 7.2z");
    private long puloEm; private RectF puloR;
    private void pular(RectF r) { puloR = r; puloEm = android.os.SystemClock.uptimeMillis(); invalidate(); }
    private void pulo(Canvas c) { // pelo relógio: vale com as animações do celular desligadas
        if (puloR == null) return; float t = (android.os.SystemClock.uptimeMillis() - puloEm) / 760f; if (t >= 1) { puloR = null; return; }
        float k = t < .22f ? 1.18f * t / .22f : t < .36f ? 1.18f - .18f * (t - .22f) / .14f : 1, a = t < .7f ? 1 : 1 - (t - .7f) / .3f, tam = Math.min(104, Math.min(puloR.width(), puloR.height()) * .42f) * k;
        c.save(); c.translate(puloR.centerX() - tam / 2, puloR.centerY() - tam / 2); c.scale(tam / 24, tam / 24); p.reset(); p.setAntiAlias(true); p.setColor(0xFFFF3B5C); p.setAlpha(Math.round(255 * a)); c.drawPath(CORACAO, p); c.restore(); postInvalidateOnAnimation();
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
        RectF r = caixa(x); String ch = chave(x);
        // Publicação com várias fotos (até 20): só a que aparece e as duas de cada lado ficam abertas.
        if (naFaixa != null && naFaixa.r.width() > 1) { float longe = Math.abs(r.left - naFaixa.r.left - naFaixa.desl) / naFaixa.r.width(); if (longe > 2.5f) { fotos.remove(ch); return; } if (longe >= 1.02f) { if (!fotos.containsKey(ch)) pedirFoto(x, ch); return; } }
        Bitmap b = fotos.get(ch);
        if (b == null) { b = pedirFoto(x, ch); if (b == null) return; }
        boolean cobre = x.optInt(7, 1) == 1; float k = cobre ? Math.max(r.width() / b.getWidth(), r.height() / b.getHeight()) : Math.min(r.width() / b.getWidth(), r.height() / b.getHeight());
        float bw = b.getWidth() * k, bh = b.getHeight() * k; RectF d = new RectF(r.centerX() - bw / 2, r.centerY() - bh / 2, r.centerX() + bw / 2, r.centerY() + bh / 2);
        p.reset(); p.setAntiAlias(true); p.setFilterBitmap(true); p.setAlpha(Math.round(255 * (x.isNull(8) ? 1 : f(x, 8))));
        c.save(); c.clipPath(redondo(r, x.opt(5))); c.drawBitmap(b, (Rect) null, d, p); c.restore();
    }
    private int lado(JSONArray x) { return (int) Math.min(1400, Math.max(200, Math.max(f(x, 3), f(x, 4)) * dp * 1.2f)); }
    private String chave(JSONArray x) { return lado(x) + "|" + x.optString(6); }
    private Bitmap pedirFoto(JSONArray x, String ch) {
        pedidos++; Bitmap b = MsgMidia.imagem(getContext(), x.optString(6), lado(x), k -> { if (k == null || !usaFoto(ch)) return; fotos.put(ch, k); invalidate(); });
        if (b != null) fotos.put(ch, b); return b;
    }
    private boolean usaFoto(String ch) { if (baralho != null) for (JSONArray x : baralho.perto()) if (ch.equals(chave(x))) return true; for (int i = 0; i < l.length(); i++) { JSONArray x = l.optJSONArray(i); if (x != null && "i".equals(x.optString(0)) && ch.equals(chave(x))) return true; } return false; }
    /** Quantas vezes este cartão pediu foto (teste: parado, não pode crescer). */
    int pedidosDeFoto() { return pedidos; }
    /** Quantas fotos estão abertas (teste: com 20 na publicação, só as de perto). */
    int fotosAbertas() { return fotos.size(); }
    /** Antes de aparecer: as fotos já vão sendo abertas. */
    void adiantar() { if (baralho != null) for (JSONArray x : baralho.perto()) { String ch = chave(x); if (!fotos.containsKey(ch)) pedirFoto(x, ch); } int na = -1; for (int i = 0; i < l.length(); i++) { JSONArray x = l.optJSONArray(i); if (x == null) continue; if ("h".equals(x.optString(0))) na = 0; else if ("j".equals(x.optString(0))) na = -1; if (!"i".equals(x.optString(0)) || (na >= 0 && na++ > 1)) continue; String ch = chave(x); if (!fotos.containsKey(ch)) pedirFoto(x, ch); } }
    private void desenho(Canvas c, JSONArray x) {
        RectF r = caixa(x); JSONArray ps = x.optJSONArray(7); if (ps == null) return;
        float op = f(x, 8);
        c.save(); c.translate(r.left, r.top); c.scale(r.width() / f(x, 5), r.height() / f(x, 6));
        for (int i = 0; i < ps.length(); i++) {
            JSONArray q = ps.optJSONArray(i); String d = q.optString(0); Path t = tracos.get(d);
            if (t == null) { try { t = PathParser.createPathFromPathData(d); } catch (RuntimeException e) { t = new Path(); } tracos.put(d, t); }
            p.reset(); p.setAntiAlias(true); JSONArray g = q.optJSONArray(4), gc = g == null ? null : g.optJSONArray(4), gp = g == null ? null : g.optJSONArray(5);
            if (gc != null && gp != null && gc.length() > 1 && gc.length() == gp.length()) { int[] cs = new int[gc.length()]; float[] on = new float[cs.length]; for (int k = 0; k < cs.length; k++) { cs[k] = com(gc.optInt(k), op); on[k] = (float) gp.optDouble(k); } p.setShader(new LinearGradient(f(g, 0), f(g, 1), f(g, 2), f(g, 3), cs, on, Shader.TileMode.CLAMP)); }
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
        // A linha de base como o WebView calcula (subida da letra e posição em pontos inteiros do vidro): ao trocar da tela do app para a página o texto não anda.
        Paint.FontMetrics m = tp.getFontMetrics(); float sobe = Math.round(-m.ascent * dp), y = Math.abs((sobe + Math.round(m.descent * dp)) / dp - f(x, 4)) < .8f ? Math.round(f(x, 2) * dp + sobe) / dp : f(x, 2) + (f(x, 4) - (m.descent - m.ascent)) / 2 - m.ascent;
        if (Math.abs(k - 1) > .0005f) { c.save(); c.translate(f(x, 1), 0); c.scale(k, 1); c.drawText(t, 0, y, tp); c.restore(); } else c.drawText(t, f(x, 1), y, tp);
    }

    private static Typeface sora;
    private static Typeface marca(Context c) { if (sora == null) { try { sora = androidx.core.content.res.ResourcesCompat.getFont(c, R.font.marca_sora); } catch (RuntimeException ignored) {} if (sora == null) sora = Typeface.DEFAULT; } return sora; }

    // ---------- toque ----------
    private float ultX = -1, ultY = -1;
    /** Onde o dedo tocou dentro do botão n, de 0 a 1 (a página refaz o toque no mesmo ponto: fatia da pizza); null = pelo leitor de tela. */
    float[] onde(int n) { if (ultX < 0) return null; for (Bt b : botoes) if (b.n == n) { float a = ultX / dp + (b.f == null ? 0 : b.f.desl) - b.r.left, q = ultY / dp - b.r.top; return new float[]{Math.max(0, Math.min(1, a / Math.max(1, b.r.width()))), Math.max(0, Math.min(1, q / Math.max(1, b.r.height())))}; } return null; }
    private float x0, y0, desl0; private boolean segurou, andou; private Bt alvo; private VelocityTracker vel; private OverScroller anda;
    private final Runnable segurar = () -> { Bt b = alvo; if (b == null || apertado != b.n || toque == null) return; segurou = true; soltar(); performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS); toque.segurar(b.n); };
    private Bt em(float x, float y) { // o de dentro ganha
        Bt r = null; float a = x / dp, h = y / dp;
        for (Bt b : botoes) if (b.f == null ? b.r.contains(a, h) : b.f.r.contains(a, h) && b.r.contains(a + b.f.desl, h)) r = b;
        return r;
    }
    // ---------- zoom com dois dedos (ZoomFoto) ----------
    /** A foto neste ponto do cartão (px): onde ela aparece agora, em px do cartão; null = nenhuma grande aqui, ou é vídeo. */
    RectF fotoEm(float x, float y) {
        float a = x / dp, h = y / dp; Faixa d = null; int f = 0; RectF r = null;
        for (int i = 0; i < l.length(); i++) {
            JSONArray q = l.optJSONArray(i); if (q == null) continue; String t = q.optString(0);
            if ("h".equals(t)) d = faixas.get(f++); else if ("j".equals(t)) d = null;
            else if ("m".equals(t)) { if (baralho != null && baralho.carta.contains(a, h)) { RectF b = baralho.carta; r = new RectF(b.left * dp, b.top * dp, b.right * dp, b.bottom * dp); } }
            else if ("i".equals(t) || "v".equals(t)) {
                RectF b = caixa(q); if (d != null) { b.offset(-d.desl, 0); if (!d.r.contains(a, h)) continue; }
                if (b.width() < 120 || b.height() < 120 || !b.contains(a, h)) continue; r = "v".equals(t) ? null : new RectF(b.left * dp, b.top * dp, b.right * dp, b.bottom * dp);
            }
        }
        return r;
    }
    private boolean soFoto;
    /** O pedaço do cartão onde está a foto, desenhado com mais pontos do que a tela tem (dá para aproximar sem borrar). */
    Bitmap pedaco(RectF r) { return pedaco(r, 2); }
    private Bitmap pedaco(RectF r, float max) {
        float k = Math.min(max, 2400f / Math.max(1, Math.max(r.width(), r.height())));
        for (; k > .4f; k /= 2) try { Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(r.width() * k)), Math.max(1, Math.round(r.height() * k)), Bitmap.Config.ARGB_8888); Canvas c = new Canvas(b); c.scale(k, k); c.translate(-r.left, -r.top); soFoto = true; try { onDraw(c); } finally { soFoto = false; } return b; } catch (OutOfMemoryError e) { continue; }
        return null;
    }
    private Duplo duploEm(float x, float y) { Duplo r = null; for (Duplo d : duplos) if (d.r.contains(x / dp, y / dp)) r = d; return r; }
    // Um toque só vale depois de 280 ms quando ali também se toca duas vezes (foto que abre): botão pequeno por cima responde na hora.
    private Runnable espera; private long duploEm0; private float dx0, dy0;
    private boolean espalha(Bt b, Duplo d) { return b == null || b.r.width() * b.r.height() > d.r.width() * d.r.height() * .3f / Math.max(1, Math.round(d.r.width() / Math.max(1, b.r.width()))); }
    /** Soltou sem arrastar em cima de uma área de dois toques: true = cuidou. */
    private boolean toqueNoDuplo(float x, float y, int n, long agora) {
        Duplo d = duploEm(x, y); if (d == null || toque == null) return false; Bt b = null; for (Bt q : botoes) if (q.n == n) b = q; if (!espalha(b, d)) return false;
        if (agora - duploEm0 < 320 && Math.hypot(x - dx0, y - dy0) < 60 * dp) { duploEm0 = 0; if (espera != null) removeCallbacks(espera); espera = null; performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY); pular(d.r); toque.duplo(d.n); return true; }
        duploEm0 = agora; dx0 = x; dy0 = y; boolean noVideo = video != null && caixa(video).contains(x / dp, y / dp);
        boolean noMonte = baralho != null && baralho.tem(x / dp, y / dp); espera = () -> { espera = null; if (noMonte && baralho != null) baralho.passar(); else if (n >= 0) { playSoundEffect(android.view.SoundEffectConstants.CLICK); toque.botao(n); } else if (noVideo) toque.video(); }; postDelayed(espera, 290); return true;
    }
    @Override protected void onDetachedFromWindow() { super.onDetachedFromWindow(); fotos.clear(); if (baralho != null) baralho.pegar(); if (espera != null) removeCallbacks(espera); espera = null; }
    private Faixa faixaEm(float x, float y) { for (Faixa f : faixas) if (f.r.contains(x / dp, y / dp)) return f; return null; }
    /** Há uma fileira aqui que ainda anda para esse lado? (o dedo para o lado é dela, não da troca de aba) */
    boolean rolaPara(float x, float y, int lado) { if (baralho != null && baralho.tem(x / dp, y / dp)) return true; Faixa f = faixaEm(x, y); if (f != null && f.pagina) return f.larg > f.r.width() + 1; /* várias fotos: também na primeira e na última, sem trocar de aba sem querer */ return f != null && (lado > 0 ? f.desl > 1 : f.desl < f.larg - f.r.width() - 1); }
    private void por(Faixa f, float v) { float fim = Math.max(0, f.larg - f.r.width()), d = Math.max(0, Math.min(fim, v)); if (f.pagina) d += Math.max(-44, Math.min(44, (v - d) * .28f)); /* no fim, estica e volta */ f.desl = d; invalidate(); }
    @Override public void computeScroll() { if (anda != null && rolando != null && anda.computeScrollOffset()) { por(rolando, anda.getCurrX() / dp); postInvalidateOnAnimation(); if (anda.isFinished()) parou(); } }
    /** Uma foto por vez: encaixa na mais perto (ou na do lado do empurrão). */
    private void encaixar(float v) {
        Faixa q = rolando; float w = q.r.width(), fim = Math.max(0, q.larg - w), i = q.desl / w; int de = Math.round(desl0 / w), k = Math.abs(v) > 350 * dp ? de + (v < 0 ? 1 : -1) : Math.abs(i - de) > .22f ? de + (i > de ? 1 : -1) : de; /* um quarto da foto já passa */ k = Math.max(de - 1, Math.min(de + 1, k)); float alvo = Math.max(0, Math.min(fim, k * w));
        if (anda == null) anda = new OverScroller(getContext()); anda.startScroll(Math.round(q.desl * dp), 0, Math.round((alvo - q.desl) * dp), 0, 320); if (Math.abs(alvo - q.desl) < .5f) parou(); postInvalidateOnAnimation();
    }
    private void parou() { if (rolando != null && rolando.pagina && toque != null && Math.abs(rolando.desl - desl0) > 1) toque.trilho(rolando.n, rolando.desl); }
    @Override public boolean onTouchEvent(MotionEvent e) {
        float folga = ViewConfiguration.get(getContext()).getScaledTouchSlop();
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: {
                Bt b = em(e.getX(), e.getY()); Faixa q = faixaEm(e.getX(), e.getY()); boolean m = baralho != null && baralho.tem(e.getX() / dp, e.getY() / dp); noBaralho = false; if (m) { baralho.pegar(); q = null; } if (anda != null) anda.abortAnimation(); if (b == null && q == null && !m && duploEm(e.getX(), e.getY()) == null) return false;
                x0 = ultX = e.getX(); y0 = ultY = e.getY(); segurou = false; andou = false; alvo = b; rolando = q; if (vel != null) { vel.recycle(); vel = null; } if (q != null || m) { if (q != null) desl0 = q.desl; vel = VelocityTracker.obtain(); vel.addMovement(e); }
                if (b != null) { apertado = b.n; invalidate(); if (b.segura) postDelayed(segurar, 430); } return true;
            }
            case MotionEvent.ACTION_MOVE: {
                if (vel != null) vel.addMovement(e); float dx = e.getX() - x0, dy = e.getY() - y0;
                if (Math.hypot(dx, dy) > folga) { andou = true; boolean ainda = apertado >= 0; soltar(); if (rolando != null && (ainda || alvo == null) && Math.abs(dx) > Math.abs(dy) && getParent() != null) getParent().requestDisallowInterceptTouchEvent(true); }
                if (vel != null && rolando == null && baralho != null) {
                    if (!noBaralho && andou && Math.abs(dx) > folga && Math.abs(dx) > Math.abs(dy)) { noBaralho = true; x0 = e.getX(); dx = 0; if (getParent() != null) getParent().requestDisallowInterceptTouchEvent(true); }
                    if (noBaralho) baralho.mover(dx / dp); return true;
                }
                if (rolando != null && apertado < 0 && Math.abs(dx) > folga / 2) por(rolando, desl0 - dx / dp); return true;
            }
            case MotionEvent.ACTION_UP: {
                if (noBaralho && baralho != null) { noBaralho = false; soltar(); vel.addMovement(e); vel.computeCurrentVelocity(1000); baralho.soltar(vel.getXVelocity() / dp); vel.recycle(); vel = null; return true; }
                int n = apertado; soltar(); if (!andou && !segurou && toqueNoDuplo(e.getX(), e.getY(), n, e.getEventTime())) { if (rolando != null && rolando.pagina) encaixar(0); }
                else if (!andou && !segurou && rolando == null && baralho != null && baralho.tem(e.getX() / dp, e.getY() / dp)) baralho.passar();
                else if (n >= 0 && !segurou && toque != null) { playSoundEffect(android.view.SoundEffectConstants.CLICK); toque.botao(n); }
                else if (vel != null && rolando != null && n < 0 && rolando.pagina) { vel.addMovement(e); vel.computeCurrentVelocity(1000); encaixar(andou ? vel.getXVelocity() : 0); }
                else if (vel != null && rolando != null && n < 0) { vel.addMovement(e); vel.computeCurrentVelocity(1000); if (anda == null) anda = new OverScroller(getContext()); anda.fling(Math.round(rolando.desl * dp), 0, Math.round(-vel.getXVelocity()), 0, 0, Math.round(Math.max(0, rolando.larg - rolando.r.width()) * dp), 0, 0); postInvalidateOnAnimation(); }
                if (vel != null) { vel.recycle(); vel = null; } return true;
            }
            case MotionEvent.ACTION_CANCEL: soltar(); if (noBaralho && baralho != null) { noBaralho = false; baralho.soltar(0); } if (rolando != null && rolando.pagina) encaixar(0); if (vel != null) { vel.recycle(); vel = null; } return true;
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
        @Override protected boolean onPerformActionForVirtualView(int i, int a, android.os.Bundle x) { ultX = -1; if (a == AccessibilityNodeInfoCompat.ACTION_LONG_CLICK && i < botoes.size() && botoes.get(i).segura && toque != null) { toque.segurar(botoes.get(i).n); return true; } if (a != AccessibilityNodeInfoCompat.ACTION_CLICK || i >= botoes.size() || toque == null) return false; toque.botao(botoes.get(i).n); sendEventForVirtualView(i, AccessibilityEvent.TYPE_VIEW_CLICKED); return true; }
    }
}
