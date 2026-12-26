package br.com.helpfloripa.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.VelocityTracker;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Uma página do site desenhada pelo app (25/12/2026; o Perfil e as Configurações): a página manda os blocos dela (tela-nativa.js, mesmas medidas: 1 px do
 * site = 1 dp) e aqui eles viram uma lista de verdade, que rola, puxa para atualizar, segura e desliza entre as abas com as peças do Android.
 * Cada linha da lista é uma faixa da página, com um ou mais blocos lado a lado (a grade de publicações).
 */
@SuppressLint("ViewConstructor")
final class TelaRetrato extends FrameLayout {
    interface Acoes {
        /** o que a pessoa fez: "toque" ou "segurar" no botão n do bloco b, com a página rolada em y (px do site) */
        void botao(String acao, String b, int n, String nome, double y);
        /** com o ponto do dedo dentro do botão (0 a 1) */ default void botaoEm(String acao, String b, int n, String nome, double y, float[] onde) { botao(acao, b, n, nome, y); }
        void puxar();
        /** a página anda junto por baixo */ default void rolou(double y) {}
        default void duplo(String b, int n) {}
        default void trilho(String b, int n, float x) {}
        /** baralho: a carta topo ficou em cima */ default void baralho(String b, int n, int topo) {}
        /** o dedo levou a lista para o lado: abre a aba que está ali ("entrou" vem quando ela já está na tela) */ default void aba(int lado, double y) {}
        void arrastoComecou(int lado); void arrasto(float dx); void arrastoFim(boolean vai, float pxPorMs);
    }
    private static final class Linha { double y, h, antes; List<double[]> onde = new ArrayList<>(); List<String> ids = new ArrayList<>(); }
    private final Acoes acoes; private final float dp;
    private final MsgCartao topo; private final RecyclerView lista; private final LinearLayoutManager lm; private final SwipeRefreshLayout puxa; private final Ada ada = new Ada();
    private List<Linha> linhas = new ArrayList<>(); private final Map<String, JSONObject> blocos = new HashMap<>();
    private JSONArray ordem = new JSONArray(); private JSONObject oTopo; private int fundo = 0; private boolean escuro; private double topoH, larg;
    private boolean some, segue; private float desl; private final Map<String, MsgCartao> soltos = new HashMap<>(); // o "+" e as pílulas, por cima
    private long rolouEm; private double rolouY = -1; private VideoDiario tocando;

    TelaRetrato(Context c, Acoes acoes) {
        super(c); this.acoes = acoes; dp = c.getResources().getDisplayMetrics().density; setClickable(true);
        puxa = new SwipeRefreshLayout(c); lista = new RecyclerView(c); lm = new LinearLayoutManager(c); lista.setLayoutManager(lm); lista.setItemAnimator(null); lista.setOverScrollMode(OVER_SCROLL_NEVER);
        ada.setHasStableIds(true); lista.setAdapter(ada); lista.setClipToPadding(false); lista.setPadding(0, 0, 0, Math.round(16 * dp)); lista.setItemViewCacheSize(4); lista.getRecycledViewPool().setMaxRecycledViews(0, 12);
        puxa.addView(lista, new ViewGroup.LayoutParams(-1, -1)); puxa.setColorSchemeColors(MsgVisual.AZUL); puxa.setOnRefreshListener(() -> { acoes.puxar(); puxa.postDelayed(() -> puxa.setRefreshing(false), 12000); });
        // Linha que entra na tela no meio do movimento (a lista foi trocada) já nasce no lugar certo.
        lista.getViewTreeObserver().addOnPreDrawListener(() -> { if (desvio != 0) desviar(desvio); return true; });
        addView(puxa, new LayoutParams(-1, -1)); topo = new MsgCartao(c); addView(topo, new LayoutParams(-1, -2));
        lista.addOnScrollListener(new RecyclerView.OnScrollListener() {
            @Override public void onScrolled(RecyclerView r, int dx, int dy) { moverTopo(dy); if (dy != 0) avisarRolagem(false); escolherVideo(false); }
            @Override public void onScrollStateChanged(RecyclerView r, int e) { if (e != RecyclerView.SCROLL_STATE_IDLE) return; adiantar(); avisarRolagem(true); escolherVideo(true); if (some && desl > 0 && desl < topo.getHeight()) subirTopo(desl > topo.getHeight() / 2f && rolagem() > topoH ? topo.getHeight() : 0); }
        });
    }
    // ---------- o de cima some ao descer e volta ao subir (Diário) ----------
    private void moverTopo(int dy) { if (!some) return; topo.animate().cancel(); desl = Math.max(0, Math.min(topo.getHeight(), desl + dy)); desl = Math.min(desl, (float) (rolagem() * dp)); topo.setTranslationY(-desl); }
    private void subirTopo(float alvo) {
        final float de = desl; final long t0 = android.os.SystemClock.uptimeMillis();
        post(new Runnable() { @Override public void run() { if (lista.getScrollState() != RecyclerView.SCROLL_STATE_IDLE) return; float t = Math.min(1, (android.os.SystemClock.uptimeMillis() - t0) / 180f); desl = de + (alvo - de) * (1 - (1 - t) * (1 - t)); topo.setTranslationY(-desl); if (t < 1) postOnAnimation(this); } });
    }
    private double recuo() { return some ? topoH : 0; } // com o de cima solto, a lista passa por baixo dele
    private void avisarRolagem(boolean fim) {
        if (!segue || getVisibility() != VISIBLE) return; long t = android.os.SystemClock.uptimeMillis(); if (!fim && t - rolouEm < 160) return; double y = rolagem(); if (Math.abs(y - rolouY) < 1) return; rolouEm = t; rolouY = y; acoes.rolou(y);
    }
    /** As fotos das próximas publicações já descem para o celular, antes de a pessoa chegar nelas. */
    private void adiantar() {
        int u = lm.findLastVisibleItemPosition(); if (u < 0) return;
        for (int i = u + 1; i < Math.min(linhas.size(), u + 7); i++) for (String k : linhas.get(i).ids) { JSONObject b = blocos.get(k); JSONArray l = b == null ? null : b.optJSONArray("l"); for (int j = 0; l != null && j < l.length(); j++) { JSONArray x = l.optJSONArray(j); if (x != null && "m".equals(x.optString(0))) { JSONArray fs = x.optJSONArray(14); for (int q = 0; fs != null && q < Math.min(3, fs.length()); q++) if (fs.optString(q).startsWith("https://") && adiantadas.put(fs.optString(q), 1) == null) MsgMidia.arquivo(getContext(), fs.optString(q), f -> {}); } String e = x != null && "i".equals(x.optString(0)) ? x.optString(6) : ""; if (e.startsWith("https://") && adiantadas.put(e, 1) == null) MsgMidia.arquivo(getContext(), e, f -> {}); } }
    }
    private final android.util.LruCache<String, Integer> adiantadas = new android.util.LruCache<>(300);
    // ---------- vídeo: um por vez, o que está mais à vista ----------
    private boolean aVista() { return !parada && isShown() && hasWindowFocus() && getAlpha() > .5f; }
    private void escolherVideo(boolean trocar) {
        VideoDiario v = null; float melhor = .6f;
        if (aVista()) for (int i = 0; i < lista.getChildCount(); i++) { View f = lista.getChildAt(i); if (!(f instanceof Faixa) || ((Faixa) f).video == null) continue; VideoDiario x = ((Faixa) f).video; float a = f.getTop() + x.getTop(), h = Math.max(1, x.getHeight()), d = (Math.min(lista.getHeight(), a + h) - Math.max(0, a)) / h; if (d >= melhor) { melhor = d; v = x; } }
        if (v == tocando || v != null && !trocar) return; if (tocando != null) tocando.tocar(false); tocando = v; if (v != null) v.tocar(true);
    }
    @Override protected void onVisibilityChanged(View v, int q) { super.onVisibilityChanged(v, q); if (lista != null) post(() -> escolherVideo(true)); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); post(() -> escolherVideo(true)); }
    /** No gesto do Diário a página faz o movimento: a tela fica invisível, mas continua com o dedo. */
    /** Uma janela da página está por cima (TelasPlugin.vidro): os vídeos param. */
    private boolean parada; void parada(boolean sim) { if (parada == sim) return; parada = sim; post(() -> escolherVideo(true)); }
    void transparente(boolean sim) { setAlpha(sim ? 0 : 1); post(() -> escolherVideo(true)); }
    private void flutuar(JSONArray a) {
        Set<String> vivos = new HashSet<>();
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i); if (x == null) continue; String k = x.optString("id"); vivos.add(k); MsgCartao v = soltos.get(k); if (v == null) { soltos.put(k, v = new MsgCartao(getContext())); addView(v, new LayoutParams(-2, -2)); }
            v.setTag(x); v.por(x, toque(k, v)); LayoutParams l = (LayoutParams) v.getLayoutParams(); l.leftMargin = px((float) x.optDouble("x")); l.topMargin = px((float) x.optDouble("y")); v.setLayoutParams(l);
        }
        for (java.util.Iterator<Map.Entry<String, MsgCartao>> i = soltos.entrySet().iterator(); i.hasNext(); ) { Map.Entry<String, MsgCartao> e = i.next(); if (!vivos.contains(e.getKey())) { removeView(e.getValue()); i.remove(); } }
    }
    boolean vazia() { return linhas.isEmpty(); }
    boolean claro() { return !escuro; }

    /** O que mudou na página. */
    void receber(JSONObject m) {
        if (m.has("puxou")) puxa.setRefreshing(false);
        if (m.has("fundo")) { fundo = m.optInt("fundo"); escuro = m.optBoolean("escuro"); setBackgroundColor(fundo | 0xFF000000); puxa.setProgressBackgroundColorSchemeColor(escuro ? 0xFF1B1F22 : 0xFFFFFFFF); }
        if (m.has("w")) larg = m.optDouble("w");
        if (m.has("segue")) segue = true;
        if (m.has("some") && !some) { some = true; topoH = -1; }
        JSONObject t = m.optJSONObject("topo"); if (t == null && topoH < 0) t = oTopo;
        if (t != null) {
            oTopo = t; double h = t.optDouble("h"); topo.por(t, toque("topo", topo)); topo.setBackgroundColor(fundo | 0xFF000000); topo.setTranslationY(-desl);
            if (h != topoH) { topoH = h; int alt = (int) Math.round(h * dp); if (some) { lista.setPadding(0, alt, 0, px(16)); puxa.setProgressViewOffset(false, alt - px(28), alt + px(44)); } LayoutParams l = (LayoutParams) puxa.getLayoutParams(); l.topMargin = some ? 0 : alt; puxa.setLayoutParams(l); if (!m.has("ordem") && ordem.length() > 0) arrumar(ordem); }
        }
        JSONObject b = m.optJSONObject("b"); Set<String> novos = new HashSet<>();
        if (b != null) for (java.util.Iterator<String> i = b.keys(); i.hasNext(); ) { String k = i.next(); JSONObject x = b.optJSONObject(k); if (x != null) { blocos.put(k, x); novos.add(k); } }
        JSONArray o = m.optJSONArray("ordem");
        if (o != null) arrumar(o);
        else if (!novos.isEmpty()) for (int i = 0; i < linhas.size(); i++) for (String k : linhas.get(i).ids) if (novos.contains(k)) { ada.notifyItemChanged(i); break; }
        JSONArray fl = m.optJSONArray("flut"); if (fl != null) flutuar(fl);
        if (o != null || !novos.isEmpty()) lista.post(() -> { escolherVideo(true); adiantar(); });
        if (m.has("lados")) lados = m.optJSONObject("lados");
        if (m.has("ir")) { irPara(m.optDouble("ir")); if (desl > 0) { desl = 0; topo.setTranslationY(0); } }
        if (m.has("entrou")) entrar();
        if (m.has("rolar")) rolarPara(m.optDouble("rolar"));
        if (m.has("topoJa")) aoTopo();
    }
    @SuppressLint("NotifyDataSetChanged") private void arrumar(JSONArray o) {
        ordem = o; List<Linha> l = new ArrayList<>(); double fim = topoH; Set<String> vivos = new HashSet<>();
        for (int i = 0; i < o.length(); i++) {
            JSONArray q = o.optJSONArray(i), ps = q == null ? null : q.optJSONArray(2); if (ps == null) continue;
            Linha x = new Linha(); x.y = q.optDouble(0); x.h = q.optDouble(1); x.antes = Math.max(0, x.y - fim); fim = Math.max(fim, x.y + x.h);
            for (int j = 0; j < ps.length(); j++) { JSONArray p = ps.optJSONArray(j); if (p == null) continue; x.onde.add(new double[]{p.optDouble(0), p.optDouble(1)}); String k = p.optString(2); x.ids.add(k); vivos.add(k); }
            l.add(x);
        }
        linhas = l; blocos.keySet().retainAll(vivos); ada.notifyDataSetChanged();
    }
    private MsgCartao.Toque toque(String b, MsgCartao v) {
        return new MsgCartao.Toque() {
            @Override public void botao(int n) { acoes.botaoEm("toque", b, n, v.nome(n), rolagem(), v.onde(n)); }
            @Override public void segurar(int n) { acoes.botao("segurar", b, n, v.nome(n), rolagem()); }
            @Override public void duplo(int n) { acoes.duplo(b, n); }
            @Override public void trilho(int n, float x) { acoes.trilho(b, n, x); }
            @Override public void baralho(int n, int topo) { acoes.baralho(b, n, topo); }
            @Override public void video() { if (tocando != null && tocando.getParent() == v.getParent()) tocando.alternar(); }
        };
    }

    // ---------- rolagem, nas medidas da página ----------
    double rolagem() { int i = lm.findFirstVisibleItemPosition(); View v = i < 0 ? null : lm.findViewByPosition(i); if (v == null || i >= linhas.size()) return 0; Linha x = linhas.get(i); return Math.max(0, x.y - x.antes - topoH - v.getTop() / (double) dp + recuo()); }
    void rolarPara(double y) { lista.smoothScrollBy(0, (int) Math.round((y - rolagem()) * dp)); }
    /** Sem rolar: outra parte da página entrou no lugar. */
    void irPara(double y) { int k = 0; for (int i = 0; i < linhas.size(); i++) if (linhas.get(i).y - linhas.get(i).antes - topoH <= y) k = i; if (linhas.isEmpty()) return; lista.stopScroll(); lm.scrollToPositionWithOffset(k, -(int) Math.round((y - (linhas.get(k).y - linhas.get(k).antes - topoH)) * dp)); }
    void aoTopo() { if (rolagem() > getHeight() * 4 / dp) lista.scrollToPosition(Math.min(8, linhas.size() - 1)); lista.post(() -> lista.smoothScrollToPosition(0)); }

    private final class Faixa extends ViewGroup {
        Linha l; final List<MsgCartao> partes = new ArrayList<>(); VideoDiario video; MsgCartao dono;
        Faixa(Context c) { super(c); }
        void por(Linha x) {
            l = x;
            while (partes.size() < x.ids.size()) { MsgCartao k = new MsgCartao(getContext()); partes.add(k); addView(k); }
            for (int i = 0; i < partes.size(); i++) { MsgCartao k = partes.get(i); JSONObject b = i < x.ids.size() ? blocos.get(x.ids.get(i)) : null; k.setVisibility(b == null ? GONE : VISIBLE); if (b != null && k.getTag() != b) { k.setTag(b); k.por(b, toque(x.ids.get(i), k)); } if (b != null) k.adiantar(); }
            porVideo(); requestLayout();
        }
        private void porVideo() {
            MsgCartao k = null; for (MsgCartao x : partes) if (x.getVisibility() == VISIBLE && x.video() != null) { k = x; break; }
            JSONArray q = k == null ? null : k.video(); String u = q == null ? "" : q.optString(6);
            if (video != null && !video.url.equals(u)) { if (tocando == video) tocando = null; video.soltar(); removeView(video); video = null; if (dono != null) dono.buraco(false); }
            dono = k; for (MsgCartao x : partes) if (x != k) x.buraco(false);
            if (!u.matches("(https?|file)://.*")) return;
            if (video == null) { video = new VideoDiario(getContext(), u, q.optInt(8, 1) == 1, () -> { if (dono != null) dono.buraco(video != null && video.aparece()); }); addView(video, 0); }
            video.som(q.optInt(7, 1) == 1); k.buraco(video.aparece());
        }
        @Override protected void onDetachedFromWindow() { super.onDetachedFromWindow(); if (video != null) { if (tocando == video) tocando = null; video.soltar(); } }
        @Override protected void onMeasure(int a, int b) { for (MsgCartao k : partes) if (k.getVisibility() != GONE) k.measure(0, 0); setMeasuredDimension(MeasureSpec.getSize(a), l == null ? 0 : (int) Math.round((l.antes + l.h) * dp)); }
        @Override protected void onLayout(boolean m, int e, int t, int d, int b) { for (int i = 0; i < partes.size(); i++) { MsgCartao k = partes.get(i); if (k.getVisibility() == GONE || l == null || i >= l.onde.size()) continue; int x = (int) Math.round(l.onde.get(i)[0] * dp), y = (int) Math.round((l.antes + l.onde.get(i)[1]) * dp); k.layout(x, y, x + k.getMeasuredWidth(), y + k.getMeasuredHeight()); }
            JSONArray q = dono == null || video == null ? null : dono.video(); if (q != null) { int x = dono.getLeft() + px((float) q.optDouble(1)), y = dono.getTop() + px((float) q.optDouble(2)), w = px((float) q.optDouble(3)), h = px((float) q.optDouble(4)); video.measure(MeasureSpec.makeMeasureSpec(w, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(h, MeasureSpec.EXACTLY)); video.layout(x, y, x + w, y + h); } }
    }
    private final class Ada extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        @Override public RecyclerView.ViewHolder onCreateViewHolder(ViewGroup p, int t) { Faixa f = new Faixa(getContext()); f.setLayoutParams(new RecyclerView.LayoutParams(-1, -2)); return new RecyclerView.ViewHolder(f) {}; }
        @Override public void onBindViewHolder(RecyclerView.ViewHolder h, int i) { ((Faixa) h.itemView).por(linhas.get(i)); h.itemView.setTranslationX(0); h.itemView.setAlpha(1); }
        @Override public int getItemCount() { return linhas.size(); }
        @Override public long getItemId(int i) { List<String> k = linhas.get(i).ids; long r = 7; String s = k.isEmpty() ? "" + i : k.get(0); for (int j = 0; j < s.length(); j++) r = r * 131 + s.charAt(j); return r; }
    }

    // ---------- cópia para abrir na hora da próxima vez ----------
    JSONObject copia() {
        try {
            JSONArray o = new JSONArray(); JSONObject b = new JSONObject();
            for (int i = 0; i < Math.min(12, linhas.size()); i++) { o.put(ordem.optJSONArray(i)); for (String k : linhas.get(i).ids) if (blocos.get(k) != null) b.put(k, blocos.get(k)); }
            return new JSONObject().put("w", larg).put("fundo", fundo).put("escuro", escuro).put("topo", oTopo).put("some", some ? 1 : null).put("segue", segue ? 1 : null).put("ordem", o).put("b", b);
        } catch (org.json.JSONException e) { return null; }
    }

    // ---------- entre as abas de cima: quem anda é a lista daqui (27/12/2026) ----------
    // Antes a página fazia o movimento e as duas telas se trocavam no começo e no fim do gesto (os "lags" do vídeo). O que fica acima das abas não anda.
    private JSONObject lados; private boolean meu, abre; private float desvio; private int esperando; private long moveEm; private float moveDe, movePara; private int moveMs; private Runnable noFim;
    private String doLado(int q) { return lados == null ? "" : lados.optString(q > 0 ? "d" : "e"); }
    private void desviar(float x) {
        desvio = x; int de = lados == null ? 0 : lados.optInt("n"); float a = 1 - .5f * Math.min(1, Math.abs(x) / Math.max(1, getWidth()));
        for (int i = 0; i < lista.getChildCount(); i++) { View k = lista.getChildAt(i); boolean anda = x != 0 && lista.getChildAdapterPosition(k) >= de; k.setTranslationX(anda ? x : 0); k.setAlpha(anda ? a : 1); }
    }
    /** Pelo relógio: vale com as animações do celular desligadas. */
    private void levar(float para, int ms, Runnable fim) { moveDe = desvio; movePara = para; moveMs = ms; moveEm = android.os.SystemClock.uptimeMillis(); noFim = fim; postOnAnimation(passo); }
    private final Runnable passo = new Runnable() { @Override public void run() {
        removeCallbacks(this); float t = Math.min(1, (android.os.SystemClock.uptimeMillis() - moveEm) / (float) Math.max(1, moveMs)); desviar(moveDe + (movePara - moveDe) * (1 - (1 - t) * (1 - t))); if (t < 1) { postOnAnimation(this); return; } Runnable f = noFim; noFim = null; if (f != null) f.run();
    } };
    private boolean chegou; private final Runnable demorou = this::entrar;
    private void sair(int q) { esperando = q; chegou = false; removeCallbacks(demorou); postDelayed(demorou, 1500); acoes.aba(q, rolagem()); levar(q * getWidth(), 170, () -> { if (chegou) vir(); }); }
    /** O conteúdo da outra aba já está na lista: entra pelo outro lado. */
    private void entrar() { if (esperando == 0) return; if (noFim != null) { chegou = true; return; } vir(); }
    private void vir() { int q = esperando; esperando = 0; removeCallbacks(demorou); desviar(-q * getWidth() * .4f); levar(0, 220, null); }

    // ---------- dedo para o lado = trocar de aba (o Flash continua junto com a página, rede-app.js) ----------
    private float x0, y0; private int lado; private boolean solto; private VelocityTracker vel;
    private int px(float v) { return Math.round(v * dp); }
    private boolean fileira(MotionEvent e, int lado) {
        View f = lista.findChildViewUnder(e.getX(), e.getY() - puxa.getTop()); if (!(f instanceof Faixa)) return false;
        for (MsgCartao k : ((Faixa) f).partes) { float x = e.getX() - k.getLeft(), y = e.getY() - puxa.getTop() - f.getTop() - k.getTop(); if (k.getVisibility() == VISIBLE && x >= 0 && y >= 0 && x < k.getWidth() && y < k.getHeight() && k.rolaPara(x, y, lado)) return true; }
        return false;
    }
    private ZoomFoto zoom;
    /** Dois dedos numa foto: ela cresce por cima de tudo (ZoomFoto); a lista e a troca de aba ficam paradas. */
    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        int q = e.getActionMasked();
        if (zoom != null) {
            if (q == MotionEvent.ACTION_MOVE && e.getPointerCount() > 1) { int[] o = noVidro(); zoom.mover(ZoomFoto.dist(e), (e.getX(0) + e.getX(1)) / 2 + o[0], (e.getY(0) + e.getY(1)) / 2 + o[1]); }
            else if (q == MotionEvent.ACTION_POINTER_UP || q == MotionEvent.ACTION_CANCEL || q == MotionEvent.ACTION_UP) zoom.soltar();
            if (q == MotionEvent.ACTION_UP || q == MotionEvent.ACTION_CANCEL) zoom = null; if (q != MotionEvent.ACTION_DOWN) return true; zoom = null;
        }
        if (q == MotionEvent.ACTION_POINTER_DOWN && e.getPointerCount() == 2 && lado == 0 && abrirZoom(e)) { MotionEvent c = MotionEvent.obtain(e); c.setAction(MotionEvent.ACTION_CANCEL); super.dispatchTouchEvent(c); c.recycle(); return true; }
        return super.dispatchTouchEvent(e);
    }
    /** Canto desta tela dentro da raiz da janela, onde o zoom é desenhado. */
    private int[] noVidro() { int[] a = new int[2], b = new int[2]; getLocationInWindow(a); getRootView().findViewById(android.R.id.content).getLocationInWindow(b); return new int[]{a[0] - b[0], a[1] - b[1]}; }
    private boolean abrirZoom(MotionEvent e) {
        float cx = (e.getX(0) + e.getX(1)) / 2, cy = (e.getY(0) + e.getY(1)) / 2, ly = cy - puxa.getTop(); View f = lista.findChildViewUnder(cx, ly); if (!(f instanceof Faixa)) return false;
        for (MsgCartao k : ((Faixa) f).partes) {
            if (k.getVisibility() != VISIBLE) continue; float ox = k.getLeft(), oy = puxa.getTop() + f.getTop() + k.getTop(); RectF r = k.fotoEm(cx - ox, cy - oy); if (r == null) continue;
            Bitmap b = k.pedaco(r); if (b == null) return false; int[] o = noVidro(); r.offset(ox + o[0], oy + o[1]);
            zoom = ZoomFoto.abrir(getRootView().findViewById(android.R.id.content), b, r, ZoomFoto.dist(e), cx + o[0], cy + o[1]); return true;
        }
        return false;
    }
    @Override public boolean onInterceptTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                x0 = e.getRawX(); y0 = e.getRawY(); lado = 0; solto = x0 < px(24) || x0 > getResources().getDisplayMetrics().widthPixels - px(24); // a beirada é do "voltar" do celular
                if (vel != null) vel.recycle(); vel = VelocityTracker.obtain(); break;
            case MotionEvent.ACTION_POINTER_DOWN: solto = true; break;
            case MotionEvent.ACTION_MOVE:
                if (solto || lado != 0) break;
                float dx = e.getRawX() - x0, dy = e.getRawY() - y0;
                if (Math.abs(dy) > px(10) && Math.abs(dy) >= Math.abs(dx)) { solto = true; break; }
                if (Math.abs(dx) > px(8) && Math.abs(dx) > Math.abs(dy) * 1.4f) {
                    int q = dx > 0 ? 1 : -1; if (fileira(e, q)) { solto = true; break; }
                    if (Math.abs(dx) < px(12)) break;
                    if (esperando != 0) { solto = true; break; } String oque = doLado(q); meu = !oque.isEmpty(); abre = "abre".equals(oque); lado = q; removeCallbacks(passo); noFim = null; if (!meu) acoes.arrastoComecou(q); x0 = e.getRawX(); return true;
                }
        }
        return false;
    }
    @SuppressLint("ClickableViewAccessibility") @Override public boolean onTouchEvent(MotionEvent e) {
        if (lado == 0) return super.onTouchEvent(e);
        MotionEvent t = MotionEvent.obtain(e); t.setLocation(e.getRawX(), e.getRawY()); vel.addMovement(t); t.recycle(); // a tela anda junto: conta pelo vidro
        float dx = e.getRawX() - x0; dx = lado > 0 ? Math.max(0, dx) : Math.min(0, dx); int q = e.getActionMasked();
        if (meu) {
            boolean troca = "aba".equals(doLado(lado)); if (q == MotionEvent.ACTION_MOVE) { desviar(troca ? dx : Math.signum(dx) * Math.min(px(abre ? 90 : 44), Math.abs(dx) * (abre ? .45f : .22f))); return true; } if (q != MotionEvent.ACTION_UP && q != MotionEvent.ACTION_CANCEL) return true;
            vel.computeCurrentVelocity(1); float vx = vel.getXVelocity(); int l = lado; lado = 0; boolean vai = (troca || abre) && q == MotionEvent.ACTION_UP && (Math.abs(dx) > getWidth() / 3.5f && vx * l > -.2f || vx * l > .45f * dp && Math.abs(dx) > px(30));
            if (vai && troca) sair(l); else { levar(0, 200, null); if (vai) acoes.aba(l, rolagem()); } return true;
        }
        if (q == MotionEvent.ACTION_MOVE) acoes.arrasto(dx);
        else if (q == MotionEvent.ACTION_UP || q == MotionEvent.ACTION_CANCEL) {
            vel.computeCurrentVelocity(1); float vx = vel.getXVelocity();
            boolean vai = q == MotionEvent.ACTION_UP && (Math.abs(dx) > getWidth() / 3f && vx * lado > -.2f || vx * lado > .45f * dp && Math.abs(dx) > px(30));
            lado = 0; acoes.arrastoFim(vai, vx);
        }
        return true;
    }
}
