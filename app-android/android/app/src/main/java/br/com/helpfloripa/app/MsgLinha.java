package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.text.Layout;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.method.LinkMovementMethod;
import android.text.style.ClickableSpan;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Uma mensagem na tela: o dia (quando muda), o balão (texto, foto, vídeo, áudio, figurinha ou cartão), hora e ✓, e as reações.
 * Gestos do balão: segurar = menu, toque duplo = ❤️, arrastar para a direita = responder. A linha é reaproveitada na rolagem.
 */
final class MsgLinha extends LinearLayout {
    interface Acoes {
        void segurou(JSONObject m); void duplo(JSONObject m); void responder(JSONObject m); void midia(JSONObject m); void citacao(String id); void reacoes(JSONObject m);
        void editada(JSONObject m); void segurouPeca(String id); void envio(String id); void visto(String id); void album(JSONObject m, int i); float progresso(String id); void link(String u); void cartao(JSONObject m, int n); void pedirArquivo(String id, MsgAudio.Dado d); MsgAudio.Pedido audio(); String[] pessoa(boolean eu); float fonte(); void proporcao(String url, float ar);
    }
    private final MsgVisual v; private final Acoes a; private final String k; private JSONObject m = new JSONObject();
    private final TextView dia; private final FrameLayout area; private final LinearLayout bolha; private final TextView reac; private final ImageView seta;
    private LinearLayout cit; private TextView citQ, citT; private FrameLayout quadro; private ImageView foto; private TextoMeta tm; private MsgAudio audio; private MsgCartao cartao; private Meta metaFoto; private Anel anel; private Album album; private final TextView visto;
    private final GestureDetector gesto; private final int folga; private float x0, y0; private boolean arrasta, avisou, segurou;
    final int largura;

    MsgLinha(MsgVisual v, Acoes a, String k, int largura) {
        super(v.c); this.v = v; this.a = a; this.k = k; this.largura = largura; setOrientation(VERTICAL); setClipChildren(false); setClipToPadding(false); setPadding(v.px(10), 0, v.px(10), 0);
        folga = ViewConfiguration.get(v.c).getScaledTouchSlop();
        dia = v.txt(12.5f, v.sub, true); dia.setGravity(Gravity.CENTER); dia.setPadding(v.px(14), v.px(5), v.px(14), v.px(5)); dia.setBackground(chip(v));
        LayoutParams ld = new LayoutParams(-2, -2); ld.gravity = Gravity.CENTER_HORIZONTAL; ld.topMargin = v.px(12); ld.bottomMargin = v.px(4); addView(dia, ld);
        area = new FrameLayout(v.c); area.setClipChildren(false); addView(area, new LayoutParams(-1, -2));
        seta = new ImageView(v.c); seta.setImageDrawable(new IconeMsg("responder", v.texto)); int p = v.px(8); seta.setPadding(p, p, p, p); seta.setBackground(v.forma(v.painel, 17)); seta.setAlpha(0f); seta.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        FrameLayout.LayoutParams ls = new FrameLayout.LayoutParams(v.px(34), v.px(34), Gravity.START | Gravity.CENTER_VERTICAL); area.addView(seta, ls);
        bolha = v.coluna(); area.addView(bolha, new FrameLayout.LayoutParams(-2, -2));
        reac = v.txt(14, v.sub, true); reac.setGravity(Gravity.CENTER); reac.setPadding(v.px(8), 0, v.px(8), 0); reac.setOnClickListener(x -> a.reacoes(m)); reac.setMinWidth(v.px(32));
        addView(reac, new LayoutParams(-2, v.px(26)));
        visto = v.txt(12, v.sub, true); visto.setGravity(Gravity.CENTER_VERTICAL | Gravity.END); visto.setPadding(v.px(12), v.px(4), v.px(6), v.px(2)); visto.setCompoundDrawablePadding(v.px(4)); visto.setOnClickListener(x -> { JSONArray q = m.optJSONArray("vi"); a.visto(q == null || q.optString(2).isEmpty() ? m.optString("id") : q.optString(2)); });
        LayoutParams lv = new LayoutParams(-2, -2); lv.gravity = Gravity.END; addView(visto, lv);
        gesto = new GestureDetector(v.c, new GestureDetector.SimpleOnGestureListener() {
            @Override public void onLongPress(MotionEvent e) { if (arrasta || !noBalao(e)) return; segurou = true; performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); String p = peca(e); if (p.isEmpty()) a.segurou(m); else a.segurouPeca(p); }
            @Override public boolean onDoubleTap(MotionEvent e) { if (!noBalao(e) || "foto".equals(k) || "video".equals(k) || "album".equals(k) || "cartao".equals(k)) return false; performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); a.duplo(m); return true; }
        });
        ViewGroup.LayoutParams l = new ViewGroup.LayoutParams(-1, -2); setLayoutParams(l);
    }
    static GradientDrawable chip(MsgVisual v) { return v.forma(v.escuro ? 0xEB0E0F10 : 0xEBFFFFFF, 14); }
    private boolean noBalao(MotionEvent e) { float x = e.getX(), y = e.getY() - area.getTop(); return y >= bolha.getTop() && y <= bolha.getBottom() && x >= area.getLeft() + bolha.getLeft() && x <= area.getLeft() + bolha.getRight(); }

    /** No álbum ou no cartão de vários arquivos: em cima de qual o dedo está ("" = a própria mensagem). */
    private String peca(MotionEvent e) {
        float x = e.getX() - area.getLeft() - bolha.getLeft(), y = e.getY() - area.getTop() - bolha.getTop();
        if (album != null) { int i = album.em(x - album.getLeft(), y - album.getTop()); JSONArray g = m.optJSONArray("g"); return i < 0 || g == null || g.optJSONObject(i) == null ? "" : g.optJSONObject(i).optString("id"); }
        JSONArray l = cartao == null ? null : m.optJSONArray("mi"); float css = l == null ? 0 : y / v.dp;
        for (int i = 0; l != null && i < l.length(); i++) { JSONArray q = l.optJSONArray(i); if (css >= q.optDouble(0) && css <= q.optDouble(1)) return q.optString(2); }
        return "";
    }
    /** Andamento do que está saindo (sem refazer a linha). */
    void progresso() { if (anel != null) anel.p(a.progresso(m.optString("id"))); if (album != null) album.progresso(); }

    void por(JSONObject o, boolean achada, boolean atual) {
        m = o; boolean eu = o.optInt("eu") == 1; bolha.animate().cancel(); bolha.setTranslationX(0); seta.setAlpha(0f); arrasta = false;
        dia.setVisibility(o.optInt("nd") == 1 ? VISIBLE : GONE); dia.setText(o.optString("dia"));
        ((LayoutParams) area.getLayoutParams()).topMargin = v.px(o.optInt("nd") == 1 ? 4 : o.optInt("p") == 1 ? 10 : 2);
        ((FrameLayout.LayoutParams) bolha.getLayoutParams()).gravity = eu ? Gravity.END : Gravity.START;
        int corT = eu ? 0xFFFFFFFF : (v.escuro ? 0xFFE9EFF3 : 0xFF0F1B22), emo = o.optInt("em");
        boolean limpo = "cartao".equals(k) || "fig".equals(k) || emo > 0, midia = "foto".equals(k) || "video".equals(k) || "album".equals(k), temTexto = !o.optString("t").isEmpty();
        bolha.setBackground(limpo ? null : fundo(eu, o.optInt("p") == 1)); if (achada) bolha.setForeground(contorno(atual)); else bolha.setForeground(null);
        int e = limpo ? 0 : midia ? v.px(4) : v.px(12), c = limpo ? 0 : midia ? v.px(4) : v.px(7); bolha.setPadding(e, c, limpo ? 0 : midia ? v.px(4) : v.px(11), c);
        int max = Math.round((largura - v.px(20)) * .84f) - (limpo ? 0 : midia ? v.px(8) : v.px(23));
        setAlpha(1); int i = 0;
        // citação
        JSONObject r = o.optJSONObject("r");
        if (r != null && cit == null) { cit = v.coluna(); cit.setPadding(v.px(12), v.px(6), v.px(10), v.px(6)); citQ = v.umaLinha(v.txt(12.5f, 0, true)); citT = v.txt(13.5f, 0, false); citT.setMaxLines(2); citT.setEllipsize(android.text.TextUtils.TruncateAt.END); cit.addView(citQ); LayoutParams lc = new LayoutParams(-2, -2); lc.topMargin = v.px(2); cit.addView(citT, lc); cit.setOnClickListener(x -> { JSONObject q = m.optJSONObject("r"); if (q != null) a.citacao(q.optString("id")); }); bolha.addView(cit, 0, new LayoutParams(-1, -2)); }
        if (cit != null) {
            cit.setVisibility(r == null ? GONE : VISIBLE);
            if (r != null) { int ac = eu ? (v.escuro ? 0xFF4FD2FF : 0xFF0087C2) : MsgVisual.AZUL; citQ.setText(r.optString("q")); citT.setText(r.optString("t")); citQ.setTextColor(eu && !v.escuro ? 0xFF0077AD : ac); citT.setTextColor(v.escuro ? 0xFFC9D6DE : 0xFF3D4F5B); citQ.setMaxWidth(max - v.px(22)); citT.setMaxWidth(max - v.px(22)); cit.setMinimumWidth(v.px(120)); cit.setBackground(new Citacao(v, eu ? (v.escuro ? 0xFF0C1F2B : 0xFFFFFFFF) : (v.escuro ? 0xFF121A20 : 0xFFEEF3F6), ac)); ((LayoutParams) cit.getLayoutParams()).bottomMargin = v.px(5); }
        }
        // corpo
        switch (k) {
            case "cartao": if (cartao == null) bolha.addView(cartao = new MsgCartao(v.c)); cartao.por(o.optJSONObject("c") == null ? new JSONObject() : o.optJSONObject("c"), n -> a.cartao(m, n)); break;
            case "audio": if (audio == null) bolha.addView(audio = new MsgAudio(v), new LayoutParams(Math.min(v.px(286), max), -2)); { String[] q = a.pessoa(eu); audio.por(o, q[0], q[1], a.audio(), corT); } break;
            case "foto": case "video": case "fig": imagem(o, max); break;
            case "album": if (album == null) { quadro = new FrameLayout(v.c); album = new Album(); quadro.addView(album); quadro.setClipToOutline(true); quadro.setOutlineProvider(contornoFoto()); bolha.addView(quadro, new LayoutParams(-2, -2)); } album.por(o.optJSONArray("g"), Math.min(v.px(262), Math.min(max, Math.round(largura * .68f)))); break;
        }
        Meta meta;
        if (midia && !temTexto) { if (metaFoto == null) { metaFoto = new Meta(v); metaFoto.setBackground(v.forma(0x80000000, 11)); metaFoto.setPadding(v.px(7), v.px(2), v.px(7), v.px(2)); FrameLayout.LayoutParams lm = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.END); lm.setMargins(0, 0, v.px(6), v.px(6)); quadro.addView(metaFoto, lm); } metaFoto.setVisibility(VISIBLE); metaFoto.por(o, 0xFFFFFFFF, 0xFF5FF5B4, () -> a.editada(m)); if (tm != null) tm.setVisibility(GONE); }
        else if (!"cartao".equals(k)) {
            if (metaFoto != null) metaFoto.setVisibility(GONE);
            if (tm == null) { tm = new TextoMeta(v); bolha.addView(tm, new LayoutParams(-2, -2)); }
            tm.setVisibility(VISIBLE); boolean fora = emo > 0 || "fig".equals(k);
            tm.max = max - (midia ? v.px(10) : "audio".equals(k) && eu && !temTexto ? v.px(56) : 0); LayoutParams lt = (LayoutParams) tm.getLayoutParams(); lt.gravity = eu && fora ? Gravity.END : Gravity.NO_GRAVITY; lt.width = "audio".equals(k) || midia || r != null ? -1 : -2; lt.setMargins(midia ? v.px(6) : 0, midia ? v.px(4) : "audio".equals(k) ? -v.px(temTexto ? 0 : 15) : 0, midia ? v.px(4) : "audio".equals(k) && eu && !temTexto ? v.px(56) : 0, midia ? v.px(2) : 0); // no meu áudio a hora fica antes da foto, que está à direita
            tm.t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, emo == 1 ? 46 : emo == 2 ? 40 : emo == 3 ? 34 : a.fonte()); tm.t.setTextColor(corT); tm.t.setVisibility(temTexto ? VISIBLE : GONE);
            tm.t.setText(comLinks(o)); if (o.optJSONArray("lk") != null) { tm.t.setMovementMethod(LinkMovementMethod.getInstance()); tm.t.setLinkTextColor(corT); } else { tm.t.setMovementMethod(null); tm.t.setClickable(false); tm.t.setLongClickable(false); tm.t.setFocusable(false); }
            meta = tm.meta; meta.setBackground(fora ? chip(v) : null); int pm = fora ? v.px(8) : 0; meta.setPadding(pm, fora ? v.px(3) : 0, pm, fora ? v.px(3) : 0);
            tm.embaixo = fora; meta.por(o, fora ? v.sub : (corT & 0xFFFFFF) | (eu ? 0xD9000000 : 0xBF000000), eu && !fora ? 0xFF3EE89E : v.lida, () -> a.editada(m));
        }
        // reações
        JSONObject re = o.optJSONObject("re"); reac.setVisibility(re == null ? GONE : VISIBLE);
        if (re != null) {
            StringBuilder s = new StringBuilder(); JSONArray es = re.optJSONArray("e"); for (int q = 0; es != null && q < es.length(); q++) s.append(es.optString(q)); if (re.optInt("n") > 1) s.append(' ').append(re.optInt("n"));
            reac.setText(s); GradientDrawable g = v.forma(re.optInt("eu") == 1 ? (v.escuro ? 0xFF0A2733 : 0xFFD2EFFC) : v.escuro ? 0xFF16181A : 0xFFFFFFFF, 13); g.setStroke(v.px(1), v.linha); reac.setBackground(g); reac.setContentDescription("Reações " + s);
            LayoutParams lr = (LayoutParams) reac.getLayoutParams(); lr.gravity = eu ? Gravity.END : Gravity.START; lr.setMargins(v.px(12), -v.px(9), v.px(12), 0);
        }
        JSONArray vi = o.optJSONArray("vi"); visto.setVisibility(vi == null ? GONE : VISIBLE);
        if (vi != null) {
            int tom = vi.optInt(1); visto.setText(vi.optString(0)); visto.setTextColor(tom == 2 ? v.perigo : v.sub);
            Drawable d = null; if (tom == 1) { d = new IconeMsg("olho-visto", v.sub, 2.1f); d.setBounds(0, 0, v.px(14), v.px(14)); } visto.setCompoundDrawables(d, null, null, null);
        }
        bolha.setContentDescription(null);
        androidx.core.view.ViewCompat.replaceAccessibilityAction(bolha, androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_LONG_CLICK, "opções da mensagem", (x, y) -> { a.segurou(m); return true; });
    }
    private Drawable fundo(boolean eu, boolean primeira) {
        GradientDrawable g = eu ? new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF0B7CB3, 0xFF096896}) : new GradientDrawable();
        if (!eu) g.setColor(v.escuro ? 0xFF1B252C : 0xFFFFFFFF);
        float r = v.dp * 18, q = primeira ? v.dp * 6 : r; g.setCornerRadii(eu ? new float[]{r, r, q, q, r, r, r, r} : new float[]{q, q, r, r, r, r, r, r}); return g;
    }
    private Drawable contorno(boolean atual) { GradientDrawable g = v.forma(0, 18); g.setStroke(v.px(atual ? 3 : 2), atual ? MsgVisual.AZUL : 0x9900ADEE); return g; }
    void piscar() { bolha.setForeground(contorno(true)); bolha.postDelayed(() -> bolha.setForeground(null), 1300); }
    private CharSequence comLinks(JSONObject o) {
        String t = o.optString("t"); JSONArray l = o.optJSONArray("lk"); if (l == null) return t;
        SpannableString s = new SpannableString(t);
        for (int i = 0; i < l.length(); i++) { JSONArray q = l.optJSONArray(i); int a0 = q.optInt(0), b0 = a0 + q.optInt(1); String u = q.optString(2); if (a0 < 0 || b0 > t.length() || b0 <= a0) continue; s.setSpan(new ClickableSpan() { @Override public void onClick(View x) { if (!segurou) a.link(u); } }, a0, b0, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); }
        return s;
    }

    // ---------- foto, vídeo e figurinha ----------
    private String mostrando = "";
    private void imagem(JSONObject o, int max) {
        if (quadro == null) {
            quadro = new FrameLayout(v.c); quadro.setOnClickListener(x -> { if (!segurou) a.midia(m); });
            foto = new ImageView(v.c);
            quadro.addView(foto, new FrameLayout.LayoutParams(-1, -1));
            if ("video".equals(k)) { ImageView pl = new ImageView(v.c); pl.setImageDrawable(new IconeMsg("play", 0xFFFFFFFF)); int p = v.px(14); pl.setPadding(p, p, p, p); pl.setBackground(v.forma(0x99000000, 28)); quadro.addView(pl, new FrameLayout.LayoutParams(v.px(56), v.px(56), Gravity.CENTER)); }
            if (!"fig".equals(k)) { quadro.setClipToOutline(true); quadro.setOutlineProvider(contornoFoto()); foto.setScaleType(ImageView.ScaleType.CENTER_CROP); foto.setBackgroundColor(v.escuro ? 0xFF14191D : 0xFFDDE5EA); } else foto.setScaleType(ImageView.ScaleType.FIT_CENTER);
            bolha.addView(quadro);
        }
        int ev = o.optInt("ev"); if (ev > 0 && anel == null) { anel = new Anel(v); anel.setOnClickListener(x -> a.envio(m.optString("id"))); quadro.addView(anel, new FrameLayout.LayoutParams(v.px(56), v.px(56), Gravity.CENTER)); }
        if (anel != null) { anel.setVisibility(ev > 0 ? VISIBLE : GONE); anel.por(ev == 2, a.progresso(o.optString("id"))); }
        quadro.setContentDescription("video".equals(k) ? "Vídeo. Tocar para ver" : "fig".equals(k) ? "Figurinha" : "Foto. Tocar para ver");
        String id = o.optString("id"), u = o.optString("u"); medir(o, max, (float) o.optDouble("ar", 0));
        if (!id.equals(mostrando)) { foto.setImageDrawable(null); mostrando = id; }
        if (!o.optString("mi").isEmpty()) { carregar(id, o.optString("mi"), max, false); return; } // a minha, que acabou de sair: já está aqui
        if ("video".equals(k)) { String q = u.contains("#capa=") ? android.net.Uri.decode(u.substring(u.indexOf("#capa=") + 6)) : ""; if (!q.isEmpty()) carregar(id, q, max, false); return; }
        if ("#".equals(u)) a.pedirArquivo(id, d -> { if (id.equals(mostrando)) carregar(id, d, max, true); }); else carregar(id, u, max, true);
    }
    private android.view.ViewOutlineProvider contornoFoto() { return new android.view.ViewOutlineProvider() { @Override public void getOutline(View w, android.graphics.Outline q) { q.setRoundRect(0, 0, w.getWidth(), w.getHeight(), v.px(14)); } }; }
    /** A imagem que representa a peça: a cópia daqui, a capa do vídeo ou a própria foto. */
    static String miniatura(JSONObject o) {
        String mi = o.optString("mi"), u = o.optString("u"); if (!mi.isEmpty()) return mi;
        if (!"video".equals(o.optString("k"))) return u;
        return u.contains("#capa=") ? android.net.Uri.decode(u.substring(u.indexOf("#capa=") + 6)) : "";
    }
    /** Fotos e vídeos seguidos num quadro só: 2 lado a lado, 1 + 2 ou 2 × 2 com "+N". */
    private final class Album extends ViewGroup {
        private final FrameLayout[] cel = new FrameLayout[4]; private final ImageView[] img = new ImageView[4], pl = new ImageView[4]; private final Anel[] an = new Anel[4]; private final TextView mais; private JSONArray g = new JSONArray(); private int n; private final String[] tem = new String[4];
        Album() {
            super(v.c); mais = v.txt(25, 0xFFFFFFFF, true); mais.setGravity(Gravity.CENTER); mais.setBackgroundColor(0x8C000000);
            for (int i = 0; i < 4; i++) {
                final int q = i; FrameLayout c = cel[i] = new FrameLayout(v.c); c.setBackgroundColor(v.escuro ? 0xFF14191D : 0xFFDDE5EA); img[i] = new ImageView(v.c); img[i].setScaleType(ImageView.ScaleType.CENTER_CROP); c.addView(img[i], new FrameLayout.LayoutParams(-1, -1));
                pl[i] = new ImageView(v.c); pl[i].setImageDrawable(new IconeMsg("play", 0xFFFFFFFF)); int p = v.px(10); pl[i].setPadding(p, p, p, p); pl[i].setBackground(v.forma(0x99000000, 20)); c.addView(pl[i], new FrameLayout.LayoutParams(v.px(40), v.px(40), Gravity.CENTER));
                if (i == 3) c.addView(mais, new FrameLayout.LayoutParams(-1, -1));
                an[i] = new Anel(v); an[i].setOnClickListener(x -> a.envio(g.optJSONObject(q).optString("id"))); c.addView(an[i], new FrameLayout.LayoutParams(v.px(46), v.px(46), Gravity.CENTER));
                c.setOnClickListener(x -> { if (!segurou) a.album(m, q); }); addView(c);
            }
        }
        void por(JSONArray l, int w) {
            g = l == null ? new JSONArray() : l; n = Math.min(4, g.length()); setLayoutParams(new FrameLayout.LayoutParams(w, n == 2 ? Math.round(w * .62f) : w));
            for (int i = 0; i < 4; i++) {
                cel[i].setVisibility(i < n ? VISIBLE : GONE); if (i >= n) continue; JSONObject o = g.optJSONObject(i); final int q = i; String id = o.optString("id"), u = miniatura(o); int ev = o.optInt("ev");
                if (!id.equals(tem[i])) { tem[i] = id; img[i].setImageDrawable(null); }
                boolean video = "video".equals(o.optString("k")); pl[i].setVisibility(video && ev == 0 && !(i == 3 && g.length() > 4) ? VISIBLE : GONE); an[i].setVisibility(ev > 0 ? VISIBLE : GONE); an[i].por(ev == 2, a.progresso(id)); if (i == 3) { mais.setVisibility(g.length() > 4 && ev == 0 ? VISIBLE : GONE); mais.setText("+" + (g.length() - 3)); }
                cel[i].setContentDescription((video ? "Vídeo " : "Foto ") + (i + 1) + " de " + g.length());
                MsgMidia.Pronto p = b -> { if (b != null && id.equals(tem[q])) img[q].setImageBitmap(b); };
                if ("#".equals(u)) a.pedirArquivo(id, d -> { Bitmap b = MsgMidia.imagem(v.c, d, v.px(260), p); if (b != null) p.ok(b); }); else { Bitmap b = MsgMidia.imagem(v.c, u, v.px(260), p); if (b != null) p.ok(b); }
            }
            requestLayout();
        }
        void progresso() { for (int i = 0; i < n; i++) an[i].p(a.progresso(g.optJSONObject(i).optString("id"))); }
        int em(float x, float y) { for (int i = 0; i < n; i++) if (x >= cel[i].getLeft() && x <= cel[i].getRight() && y >= cel[i].getTop() && y <= cel[i].getBottom()) return i; return -1; }
        private int[] caixa(int i, int w, int h) { int e = v.px(3), mw = (w - e) / 2, mh = (h - e) / 2; if (n == 2) return new int[]{i * (mw + e), 0, i == 0 ? mw : w, h}; if (n == 3) return i == 0 ? new int[]{0, 0, mw, h} : new int[]{mw + e, i == 1 ? 0 : mh + e, w, i == 1 ? mh : h}; int c = i % 2, r = i / 2; return new int[]{c * (mw + e), r * (mh + e), c == 0 ? mw : w, r == 0 ? mh : h}; }
        @Override protected void onMeasure(int ws, int hs) { int w = MeasureSpec.getSize(ws), h = MeasureSpec.getSize(hs); for (int i = 0; i < n; i++) { int[] q = caixa(i, w, h); cel[i].measure(MeasureSpec.makeMeasureSpec(q[2] - q[0], MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(q[3] - q[1], MeasureSpec.EXACTLY)); } setMeasuredDimension(w, h); }
        @Override protected void onLayout(boolean z, int l, int t, int r, int b) { for (int i = 0; i < n; i++) { int[] q = caixa(i, r - l, b - t); cel[i].layout(q[0], q[1], q[2], q[3]); } }
    }
    /** Andamento por cima do que está saindo: tocar cancela; não foi = tentar de novo. */
    static final class Anel extends View {
        private final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG); private final MsgVisual v; private float f; private boolean erro; private final Drawable x, de;
        Anel(MsgVisual v) { super(v.c); this.v = v; x = new IconeMsg("fechar", 0xFFFFFFFF, 2.2f); de = new IconeMsg("enviar", 0xFFFFFFFF, 2.2f); }
        void por(boolean e, float q) { erro = e; setContentDescription(e ? "Não foi enviado. Tentar de novo" : "Cancelar envio"); p(q); }
        void p(float q) { f = q; invalidate(); }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), m = w / 2, r = m - v.dp * 3; p.setStyle(android.graphics.Paint.Style.FILL); p.setColor(erro ? 0xFFE5484D : 0xB8000000); c.drawCircle(m, m, r, p);
            if (!erro) { p.setStyle(android.graphics.Paint.Style.STROKE); p.setStrokeWidth(v.dp * 3); p.setStrokeCap(android.graphics.Paint.Cap.ROUND); p.setColor(0xFFFFFFFF); float q = r - v.dp * 3; c.drawArc(m - q, m - q, m + q, m + q, -90, Math.max(8, 360 * f), false, p); }
            Drawable d = erro ? de : x; int t = Math.round(w * .2f), n = Math.round(m); d.setBounds(n - t, n - t, n + t, n + t); d.draw(c);
        }
    }
    private void medir(JSONObject o, int max, float ar) {
        LayoutParams l = (LayoutParams) quadro.getLayoutParams(); int w, h;
        if ("fig".equals(k)) w = h = v.px(150);
        else { w = Math.min(v.px(260), Math.min(max, Math.round(largura * .64f))); if (ar <= 0) ar = "video".equals(k) ? .75f : 1; h = Math.min(v.px(340), Math.round(w / ar)); h = Math.max(h, v.px(90)); }
        if (l.width != w || l.height != h) { l.width = w; l.height = h; quadro.setLayoutParams(l); }
    }
    private void carregar(String id, String u, int max, boolean medida) {
        MsgMidia.Pronto p = b -> { if (b == null || !id.equals(mostrando)) return; foto.setImageBitmap(b); if (medida && "foto".equals(k)) { float ar = b.getWidth() / (float) b.getHeight(); if (m.optDouble("ar", 0) <= 0) { a.proporcao(id, ar); medir(m, max, ar); } } };
        Bitmap b = MsgMidia.imagem(v.c, u, "fig".equals(k) ? v.px(170) : v.px(340), p); if (b != null) p.ok(b);
        if ("fig".equals(k) && u.length() > 60000) MsgMidia.arquivo(v.c, u, f -> { Drawable d = MsgMidia.animada(f); if (d != null && id.equals(mostrando)) { foto.setImageDrawable(d); ((android.graphics.drawable.Animatable) d).start(); } });
    }

    // ---------- gestos ----------
    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { segurou = false; x0 = e.getX(); y0 = e.getY(); arrasta = avisou = false; }
        gesto.onTouchEvent(e);
        boolean r = super.dispatchTouchEvent(e);
        return r || e.getActionMasked() == MotionEvent.ACTION_DOWN; // precisa do resto do gesto (segurar, arrastar)
    }
    @Override public boolean onInterceptTouchEvent(MotionEvent e) {
        if (segurou) return true; // o que está embaixo do dedo não conta como tocado
        if (e.getActionMasked() == MotionEvent.ACTION_MOVE) return tentar(e);
        return false;
    }
    private boolean tentar(MotionEvent e) {
        float dx = e.getX() - x0, dy = Math.abs(e.getY() - y0);
        if (!arrasta && !segurou && dx > folga && dx > dy * 1.4f && m.optInt("pe") == 0 && !m.optString("id").startsWith("local:")) { arrasta = true; if (getParent() != null) getParent().requestDisallowInterceptTouchEvent(true); MotionEvent c = MotionEvent.obtain(e); c.setAction(MotionEvent.ACTION_CANCEL); gesto.onTouchEvent(c); c.recycle(); }
        return arrasta;
    }
    @Override public boolean onTouchEvent(MotionEvent e) {
        int q = e.getActionMasked();
        if (q == MotionEvent.ACTION_MOVE && tentar(e)) {
            float d = Math.max(0, e.getX() - x0 - folga), lim = v.px(58); if (d > lim) d = lim + (d - lim) * .25f;
            bolha.setTranslationX(d); float f = Math.min(1, d / lim); seta.setAlpha(f); seta.setScaleX(.4f + .6f * f); seta.setScaleY(.4f + .6f * f);
            boolean p = f >= 1; if (p != avisou) { avisou = p; seta.setImageDrawable(new IconeMsg("responder", p ? MsgVisual.AZUL : v.texto)); if (p) performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); }
        } else if (q == MotionEvent.ACTION_UP || q == MotionEvent.ACTION_CANCEL) {
            if (arrasta) { if (avisou && q == MotionEvent.ACTION_UP) a.responder(m); bolha.animate().translationX(0).setDuration(170); seta.animate().alpha(0).setDuration(120); }
            arrasta = false;
        }
        return true;
    }

    /** Fundo da citação: cantos redondos com a barra colorida à esquerda. */
    private static final class Citacao extends Drawable {
        private final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG); private final int cor, barra; private final float dp;
        Citacao(MsgVisual v, int cor, int barra) { this.cor = cor; this.barra = barra; dp = v.dp; }
        @Override public void draw(Canvas c) { android.graphics.Path q = new android.graphics.Path(); android.graphics.RectF r = new android.graphics.RectF(getBounds()); q.addRoundRect(r, 10 * dp, 10 * dp, android.graphics.Path.Direction.CW); c.save(); c.clipPath(q); p.setColor(cor); c.drawRect(r, p); p.setColor(barra); c.drawRect(r.left, r.top, r.left + 4 * dp, r.bottom, p); c.restore(); }
        @Override public void setAlpha(int a) {} @Override public void setColorFilter(android.graphics.ColorFilter f) {} @Override public int getOpacity() { return android.graphics.PixelFormat.TRANSLUCENT; }
    }
    /** "editada 14:32 ✓✓" */
    static final class Meta extends LinearLayout {
        private final MsgVisual v; private final TextView ed, h; private final ImageView st;
        Meta(MsgVisual v) { super(v.c); this.v = v; setGravity(Gravity.CENTER_VERTICAL); ed = v.txt(11, 0, false); ed.setText("editada"); ed.setPaintFlags(ed.getPaintFlags() | android.graphics.Paint.UNDERLINE_TEXT_FLAG); ed.setPadding(0, 0, v.px(4), 0); addView(ed); h = v.txt(11, 0, false); addView(h); st = new ImageView(v.c); LayoutParams l = new LayoutParams(v.px(16), v.px(16)); l.leftMargin = v.px(3); addView(st, l); }
        void por(JSONObject o, int cor, int lida, Runnable abrir) {
            ed.setVisibility(o.optInt("ed") == 1 ? VISIBLE : GONE); ed.setTextColor(cor); ed.setOnClickListener(x -> abrir.run()); ed.setClickable(o.optInt("ed") == 1);
            h.setText(o.optString("h")); h.setTextColor(cor); String s = o.optString("st"); st.setVisibility(s.isEmpty() ? GONE : VISIBLE); st.setContentDescription(o.optString("rot")); if (!s.isEmpty()) st.setImageDrawable(new IconeMsg(s, o.optInt("li") == 1 ? lida : cor, 2.1f));
        }
    }
    /** Texto com a hora na ponta da última linha (ou embaixo, quando não cabe). */
    static final class TextoMeta extends ViewGroup {
        final TextView t; final Meta meta; int max = 1000; boolean embaixo; private final MsgVisual v;
        TextoMeta(MsgVisual v) { super(v.c); this.v = v; t = v.txt(15, 0, false); t.setLineSpacing(0, 1.12f); t.setIncludeFontPadding(false); addView(t); meta = new Meta(v); addView(meta); }
        @Override protected void onMeasure(int ws, int hs) {
            int teto = MeasureSpec.getMode(ws) == MeasureSpec.UNSPECIFIED ? max : Math.min(max, MeasureSpec.getSize(ws)); boolean cheio = MeasureSpec.getMode(ws) == MeasureSpec.EXACTLY;
            meta.measure(MeasureSpec.makeMeasureSpec(teto, MeasureSpec.AT_MOST), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)); int mw = meta.getMeasuredWidth(), mh = meta.getMeasuredHeight(), w = mw, h = mh;
            if (t.getVisibility() != GONE) {
                t.measure(MeasureSpec.makeMeasureSpec(teto, MeasureSpec.AT_MOST), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED));
                Layout l = t.getLayout(); int n = l == null ? 0 : l.getLineCount(); float maior = 0; for (int i = 0; i < n; i++) maior = Math.max(maior, l.getLineWidth(i));
                int tw = Math.min(t.getMeasuredWidth(), (int) Math.ceil(maior)), junto = n == 0 ? 0 : (int) Math.ceil(l.getLineWidth(n - 1)) + v.px(10) + mw; boolean rtl = n > 0 && l.getParagraphDirection(n - 1) < 0;
                if (!embaixo && !rtl && junto <= teto) { w = Math.max(tw, junto); h = Math.max(t.getMeasuredHeight() + v.px(2), mh); } else { w = Math.max(tw, mw); h = t.getMeasuredHeight() + mh + v.px(1); }
            }
            setMeasuredDimension(cheio ? MeasureSpec.getSize(ws) : w, h);
        }
        @Override protected void onLayout(boolean c, int l, int tp, int r, int b) { int w = r - l, h = b - tp; if (t.getVisibility() != GONE) t.layout(0, 0, t.getMeasuredWidth(), t.getMeasuredHeight()); meta.layout(w - meta.getMeasuredWidth(), h - meta.getMeasuredHeight(), w, h); }
    }
}
