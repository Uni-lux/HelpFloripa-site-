package br.com.helpfloripa.app;

import android.annotation.SuppressLint;
import android.content.Context;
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
        void puxar();
        void arrastoComecou(int lado); void arrasto(float dx); void arrastoFim(boolean vai, float pxPorMs);
    }
    private static final class Linha { double y, h, antes; List<double[]> onde = new ArrayList<>(); List<String> ids = new ArrayList<>(); }
    private final Acoes acoes; private final float dp;
    private final MsgCartao topo; private final RecyclerView lista; private final LinearLayoutManager lm; private final SwipeRefreshLayout puxa; private final Ada ada = new Ada();
    private List<Linha> linhas = new ArrayList<>(); private final Map<String, JSONObject> blocos = new HashMap<>();
    private JSONArray ordem = new JSONArray(); private JSONObject oTopo; private int fundo = 0; private boolean escuro; private double topoH, larg;

    TelaRetrato(Context c, Acoes acoes) {
        super(c); this.acoes = acoes; dp = c.getResources().getDisplayMetrics().density; setClickable(true);
        puxa = new SwipeRefreshLayout(c); lista = new RecyclerView(c); lm = new LinearLayoutManager(c); lista.setLayoutManager(lm); lista.setItemAnimator(null); lista.setOverScrollMode(OVER_SCROLL_NEVER);
        ada.setHasStableIds(true); lista.setAdapter(ada); lista.setClipToPadding(false); lista.setPadding(0, 0, 0, Math.round(16 * dp)); lista.setItemViewCacheSize(4); lista.getRecycledViewPool().setMaxRecycledViews(0, 12);
        puxa.addView(lista, new ViewGroup.LayoutParams(-1, -1)); puxa.setColorSchemeColors(MsgVisual.AZUL); puxa.setOnRefreshListener(() -> { acoes.puxar(); puxa.postDelayed(() -> puxa.setRefreshing(false), 12000); });
        addView(puxa, new LayoutParams(-1, -1)); topo = new MsgCartao(c); addView(topo, new LayoutParams(-1, -2));
    }
    boolean vazia() { return linhas.isEmpty(); }
    boolean claro() { return !escuro; }

    /** O que mudou na página. */
    void receber(JSONObject m) {
        if (m.has("puxou")) puxa.setRefreshing(false);
        if (m.has("fundo")) { fundo = m.optInt("fundo"); escuro = m.optBoolean("escuro"); setBackgroundColor(fundo | 0xFF000000); puxa.setProgressBackgroundColorSchemeColor(escuro ? 0xFF1B1F22 : 0xFFFFFFFF); }
        if (m.has("w")) larg = m.optDouble("w");
        JSONObject t = m.optJSONObject("topo");
        if (t != null) {
            oTopo = t; double h = t.optDouble("h"); topo.por(t, toque("topo", topo)); topo.setBackgroundColor(fundo | 0xFF000000);
            if (h != topoH) { topoH = h; LayoutParams l = (LayoutParams) puxa.getLayoutParams(); l.topMargin = (int) Math.round(h * dp); puxa.setLayoutParams(l); if (!m.has("ordem") && ordem.length() > 0) arrumar(ordem); }
        }
        JSONObject b = m.optJSONObject("b"); Set<String> novos = new HashSet<>();
        if (b != null) for (java.util.Iterator<String> i = b.keys(); i.hasNext(); ) { String k = i.next(); JSONObject x = b.optJSONObject(k); if (x != null) { blocos.put(k, x); novos.add(k); } }
        JSONArray o = m.optJSONArray("ordem");
        if (o != null) arrumar(o);
        else if (!novos.isEmpty()) for (int i = 0; i < linhas.size(); i++) for (String k : linhas.get(i).ids) if (novos.contains(k)) { ada.notifyItemChanged(i); break; }
        if (m.has("ir")) irPara(m.optDouble("ir"));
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
            @Override public void botao(int n) { acoes.botao("toque", b, n, v.nome(n), rolagem()); }
            @Override public void segurar(int n) { acoes.botao("segurar", b, n, v.nome(n), rolagem()); }
        };
    }

    // ---------- rolagem, nas medidas da página ----------
    double rolagem() { int i = lm.findFirstVisibleItemPosition(); View v = i < 0 ? null : lm.findViewByPosition(i); if (v == null || i >= linhas.size()) return 0; Linha x = linhas.get(i); return Math.max(0, x.y - x.antes - topoH - v.getTop() / (double) dp); }
    void rolarPara(double y) { lista.smoothScrollBy(0, (int) Math.round((y - rolagem()) * dp)); }
    /** Sem rolar: outra parte da página entrou no lugar. */
    void irPara(double y) { int k = 0; for (int i = 0; i < linhas.size(); i++) if (linhas.get(i).y - linhas.get(i).antes - topoH <= y) k = i; if (linhas.isEmpty()) return; lista.stopScroll(); lm.scrollToPositionWithOffset(k, -(int) Math.round((y - (linhas.get(k).y - linhas.get(k).antes - topoH)) * dp)); }
    void aoTopo() { if (rolagem() > getHeight() * 4 / dp) lista.scrollToPosition(Math.min(8, linhas.size() - 1)); lista.post(() -> lista.smoothScrollToPosition(0)); }

    private final class Faixa extends ViewGroup {
        Linha l; final List<MsgCartao> partes = new ArrayList<>();
        Faixa(Context c) { super(c); }
        void por(Linha x) {
            l = x;
            while (partes.size() < x.ids.size()) { MsgCartao k = new MsgCartao(getContext()); partes.add(k); addView(k); }
            for (int i = 0; i < partes.size(); i++) { MsgCartao k = partes.get(i); JSONObject b = i < x.ids.size() ? blocos.get(x.ids.get(i)) : null; k.setVisibility(b == null ? GONE : VISIBLE); if (b != null && k.getTag() != b) { k.setTag(b); k.por(b, toque(x.ids.get(i), k)); } }
            requestLayout();
        }
        @Override protected void onMeasure(int a, int b) { for (MsgCartao k : partes) if (k.getVisibility() != GONE) k.measure(0, 0); setMeasuredDimension(MeasureSpec.getSize(a), l == null ? 0 : (int) Math.round((l.antes + l.h) * dp)); }
        @Override protected void onLayout(boolean m, int e, int t, int d, int b) { for (int i = 0; i < partes.size(); i++) { MsgCartao k = partes.get(i); if (k.getVisibility() == GONE || l == null || i >= l.onde.size()) continue; int x = (int) Math.round(l.onde.get(i)[0] * dp), y = (int) Math.round((l.antes + l.onde.get(i)[1]) * dp); k.layout(x, y, x + k.getMeasuredWidth(), y + k.getMeasuredHeight()); } }
    }
    private final class Ada extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        @Override public RecyclerView.ViewHolder onCreateViewHolder(ViewGroup p, int t) { Faixa f = new Faixa(getContext()); f.setLayoutParams(new RecyclerView.LayoutParams(-1, -2)); return new RecyclerView.ViewHolder(f) {}; }
        @Override public void onBindViewHolder(RecyclerView.ViewHolder h, int i) { ((Faixa) h.itemView).por(linhas.get(i)); }
        @Override public int getItemCount() { return linhas.size(); }
        @Override public long getItemId(int i) { List<String> k = linhas.get(i).ids; long r = 7; String s = k.isEmpty() ? "" + i : k.get(0); for (int j = 0; j < s.length(); j++) r = r * 131 + s.charAt(j); return r; }
    }

    // ---------- cópia para abrir na hora da próxima vez ----------
    JSONObject copia() {
        try {
            JSONArray o = new JSONArray(); JSONObject b = new JSONObject();
            for (int i = 0; i < Math.min(12, linhas.size()); i++) { o.put(ordem.optJSONArray(i)); for (String k : linhas.get(i).ids) if (blocos.get(k) != null) b.put(k, blocos.get(k)); }
            return new JSONObject().put("w", larg).put("fundo", fundo).put("escuro", escuro).put("topo", oTopo).put("ordem", o).put("b", b);
        } catch (org.json.JSONException e) { return null; }
    }

    // ---------- dedo para o lado = trocar de aba (junto com a página, rede-app.js) ----------
    private float x0, y0; private int lado; private boolean solto; private VelocityTracker vel;
    private int px(float v) { return Math.round(v * dp); }
    private boolean fileira(MotionEvent e, int lado) {
        View f = lista.findChildViewUnder(e.getX(), e.getY() - puxa.getTop()); if (!(f instanceof Faixa)) return false;
        for (MsgCartao k : ((Faixa) f).partes) { float x = e.getX() - k.getLeft(), y = e.getY() - puxa.getTop() - f.getTop() - k.getTop(); if (k.getVisibility() == VISIBLE && x >= 0 && y >= 0 && x < k.getWidth() && y < k.getHeight() && k.rolaPara(x, y, lado)) return true; }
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
                    lado = q; acoes.arrastoComecou(q); x0 = e.getRawX(); return true;
                }
        }
        return false;
    }
    @SuppressLint("ClickableViewAccessibility") @Override public boolean onTouchEvent(MotionEvent e) {
        if (lado == 0) return super.onTouchEvent(e);
        MotionEvent t = MotionEvent.obtain(e); t.setLocation(e.getRawX(), e.getRawY()); vel.addMovement(t); t.recycle(); // a tela anda junto: conta pelo vidro
        float dx = e.getRawX() - x0; dx = lado > 0 ? Math.max(0, dx) : Math.min(0, dx); int q = e.getActionMasked();
        if (q == MotionEvent.ACTION_MOVE) acoes.arrasto(dx);
        else if (q == MotionEvent.ACTION_UP || q == MotionEvent.ACTION_CANCEL) {
            vel.computeCurrentVelocity(1); float vx = vel.getXVelocity();
            boolean vai = q == MotionEvent.ACTION_UP && (Math.abs(dx) > getWidth() / 3f && vx * lado > -.2f || vx * lado > .45f * dp && Math.abs(dx) > px(30));
            lado = 0; acoes.arrastoFim(vai, vx);
        }
        return true;
    }
}
