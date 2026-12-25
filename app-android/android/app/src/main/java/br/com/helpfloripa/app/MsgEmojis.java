package br.com.helpfloripa.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupWindow;
import android.widget.TextView;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Emojis e figurinhas no lugar do teclado (24/12/2026, pedido do dono). A lista, os recentes, a busca em português e as figurinhas
 * são as mesmas da página (emojis.js e figurinhas.js, por conversa-nativa.js); aqui é só a tela.
 */
final class MsgEmojis extends LinearLayout {
    interface Saida { void manda(String acao, Object... kv); void mudou(boolean aberto); }
    private static final String PREFS = "hf_msgs", ALTURA = "teclado_h";
    private static JSONArray cats; // a mesma para todas as conversas

    private final Activity a; private final MsgVisual v; private final EditText campo; private final Runnable recolher; private final Saida s;
    private final LinearLayout abas; private final HorizontalScrollView rolaAbas; private final EditText busca; private final RecyclerView grade; private final GridLayoutManager gm; private final ImageView lupa, bEmo, bFig;
    private JSONArray rec = new JSONArray(); private final List<Object> itens = new ArrayList<>(); private final List<Integer> comeco = new ArrayList<>(); private final List<String> figs = new ArrayList<>();
    private boolean aberto, figurinhas, buscando; private String termo = ""; private JSONArray secs;
    /** Título (String com \1), emoji (String), figurinha (Integer) ou o "Criar" (Boolean). */
    private static final String T = "\u0001";

    MsgEmojis(Activity a, MsgVisual v, EditText campo, Runnable recolher, Saida s) {
        super(a); this.a = a; this.v = v; this.campo = campo; this.recolher = recolher; this.s = s; setOrientation(VERTICAL); setVisibility(GONE); setBackgroundColor(v.escuro ? 0xFF000000 : 0xFFFFFFFF); setClickable(true);
        abas = v.fila(Gravity.CENTER_VERTICAL); abas.setPadding(v.px(6), 0, v.px(6), 0); rolaAbas = new HorizontalScrollView(a); rolaAbas.setHorizontalScrollBarEnabled(false); rolaAbas.setOverScrollMode(OVER_SCROLL_NEVER); rolaAbas.setFillViewport(true); rolaAbas.addView(abas, new ViewGroup.LayoutParams(-1, -1)); addView(rolaAbas, MsgVisual.lp(-1, v.px(44)));
        busca = new EditText(a); busca.setHint("Pesquisar emoji"); busca.setHintTextColor(v.sub); busca.setTextColor(v.texto); busca.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 15.5f); busca.setBackground(v.forma(v.painel, 20)); busca.setPadding(v.px(16), 0, v.px(16), 0); busca.setSingleLine(true); busca.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI); busca.setVisibility(GONE); addView(busca, v.lpm(-1, v.px(40), 10, 6, 10, 4));
        busca.addTextChangedListener(new TextWatcher() { public void beforeTextChanged(CharSequence q, int x, int b, int c) {} public void onTextChanged(CharSequence q, int x, int b, int c) {} public void afterTextChanged(Editable e) { termo = e.toString().trim(); if (!buscando) return; if (termo.isEmpty()) emojis(rec, null); else s.manda("buscarEmoji", "t", termo); } });
        grade = new RecyclerView(a); grade.setItemAnimator(null); grade.setOverScrollMode(OVER_SCROLL_NEVER); grade.setPadding(v.px(6), 0, v.px(6), v.px(4)); grade.setClipToPadding(false); gm = new GridLayoutManager(a, 8); gm.setSpanSizeLookup(new GridLayoutManager.SpanSizeLookup() { @Override public int getSpanSize(int p) { return grade.getAdapter().getItemViewType(p) % 2 == 0 ? gm.getSpanCount() : 1; } }); grade.setLayoutManager(gm); grade.setAdapter(new Ad()); addView(grade, MsgVisual.lp(-1, 0, 1));
        grade.addOnScrollListener(new RecyclerView.OnScrollListener() { @Override public void onScrolled(RecyclerView r, int x, int y) { marcar(); } });
        LinearLayout base = v.fila(Gravity.CENTER_VERTICAL); lupa = v.botao("lupa", "Pesquisar emoji", v.sub, 48, 21, x -> buscar(!buscando)); base.addView(lupa); LinearLayout meio = v.fila(Gravity.CENTER); bEmo = v.botao("emoji", "Emojis", v.texto, 52, 22, x -> aba(false)); bFig = v.botao("figurinha", "Figurinhas", v.sub, 52, 22, x -> aba(true)); meio.addView(bEmo); meio.addView(bFig); base.addView(meio, MsgVisual.lp(0, -2, 1));
        ImageView ap = v.botao("apagar-tecla", "Apagar", v.sub, 48, 22, x -> { campo.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DEL)); campo.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_DEL)); }); base.addView(ap);
        ap.setOnLongClickListener(x -> { Runnable r = new Runnable() { @Override public void run() { if (!ap.isPressed() || campo.length() == 0) return; ap.performClick(); ap.postDelayed(this, 60); } }; r.run(); return true; });
        addView(base, MsgVisual.lp(-1, v.px(46)));
    }

    boolean aberto() { return aberto; }
    void abrir() { recolher.run(); aberto = true; s.mudou(true); s.manda("emojis"); postDelayed(() -> { if (aberto) altura(); }, 110); if (!figurinhas) emojis(rec, cats); }
    void fechar() { if (!aberto) return; if (buscando) buscar(false); aberto = false; setVisibility(GONE); getLayoutParams().height = 0; requestLayout(); s.mudou(false); }
    /** "Voltar" do celular. */
    boolean voltar() { if (!aberto) return false; if (buscando) buscar(false); else fechar(); return true; }
    /** Altura do teclado deste celular, medida quando ele abre. */
    void teclado(int h) { a.getSharedPreferences(PREFS, 0).edit().putInt(ALTURA, h).apply(); }
    private void altura() {
        int tela = a.getResources().getDisplayMetrics().heightPixels, h = a.getSharedPreferences(PREFS, 0).getInt(ALTURA, v.px(290)); h = Math.max(v.px(230), Math.min(Math.round(tela * .5f), h));
        setVisibility(VISIBLE); getLayoutParams().height = buscando ? v.px(190) : h; requestLayout();
    }
    private void aba(boolean fig) {
        if (buscando) buscar(false); figurinhas = fig; bEmo.setImageDrawable(new IconeMsg("emoji", fig ? v.sub : v.texto)); bFig.setImageDrawable(new IconeMsg("figurinha", fig ? v.texto : v.sub)); lupa.setVisibility(fig ? INVISIBLE : VISIBLE); rolaAbas.setVisibility(fig ? GONE : VISIBLE);
        if (fig) { itens.clear(); grade.getAdapter().notifyDataSetChanged(); if (secs != null) deFigs(); s.manda("figurinhas"); } else emojis(rec, cats);
    }
    private void buscar(boolean sim) {
        buscando = sim; busca.setVisibility(sim ? VISIBLE : GONE); rolaAbas.setVisibility(sim ? GONE : VISIBLE); lupa.setImageDrawable(new IconeMsg(sim ? "fechar" : "lupa", v.sub)); lupa.setContentDescription(sim ? "Fechar a pesquisa" : "Pesquisar emoji"); altura(); InputMethodManager im = (InputMethodManager) a.getSystemService(Activity.INPUT_METHOD_SERVICE);
        if (sim) { emojis(rec, null); busca.requestFocus(); busca.post(() -> { if (im != null) im.showSoftInput(busca, 0); }); } else { busca.setText(""); busca.clearFocus(); if (im != null) im.hideSoftInputFromWindow(getWindowToken(), 0); emojis(rec, cats); }
    }

    // ---------- da página ----------
    void receber(JSONObject o) {
        if (o.has("emo")) { JSONArray c = o.optJSONArray("cats"); if (c != null) cats = c; rec = o.optJSONArray("emo"); if (rec == null) rec = new JSONArray(); if (aberto && !figurinhas && !buscando) { int p = gm.findFirstVisibleItemPosition(); if (itens.isEmpty() || p <= 0) emojis(rec, cats); } }
        else if (o.has("emoB")) { if (buscando && termo.equals(o.optString("t"))) emojis(o.optJSONArray("emoB"), null); }
        else if (o.has("emoT")) tons(o.optString("e"), o.optJSONArray("emoT"));
        else if (o.has("figs")) { secs = o.optJSONArray("figs"); if (figurinhas) deFigs(); }
        else if (o.has("figU")) { int n = o.optInt("figU"); if (n >= 0 && n < figs.size()) { figs.set(n, o.optString("d")); int p = itens.indexOf(n); if (p >= 0) grade.getAdapter().notifyItemChanged(p); } }
    }
    static boolean temLista() { return cats != null; }
    private void emojis(JSONArray primeiro, JSONArray c) {
        itens.clear(); comeco.clear(); abas.removeAllViews(); int larg = getWidth() > 0 ? getWidth() : a.getResources().getDisplayMetrics().widthPixels; gm.setSpanCount(Math.max(6, larg / v.px(45)));
        List<String> icones = new ArrayList<>();
        if (primeiro != null && primeiro.length() > 0) { if (c != null) { comeco.add(0); icones.add("🕘"); itens.add(T + "Recentes"); } int max = c == null ? 200 : gm.getSpanCount() * 3; for (int i = 0; i < primeiro.length() && i < max; i++) itens.add(primeiro.optString(i)); }
        else if (c == null && buscando && !termo.isEmpty()) itens.add(T + "Nenhum emoji com esse nome");
        for (int i = 0; c != null && i < c.length(); i++) { JSONArray q = c.optJSONArray(i); comeco.add(itens.size()); icones.add(q.optString(1)); itens.add(T + q.optString(0)); for (String e : q.optString(2).split(" ")) if (!e.isEmpty()) itens.add(e); }
        for (int i = 0; i < icones.size(); i++) { final int p = comeco.get(i); TextView t = v.txt(19, 0xFF000000, false); t.setText(icones.get(i)); t.setGravity(Gravity.CENTER); t.setContentDescription(((String) itens.get(p)).substring(1)); t.setOnClickListener(x -> { grade.stopScroll(); gm.scrollToPositionWithOffset(p, 0); }); abas.addView(t, MsgVisual.lp(0, -1, 1)); t.setMinWidth(v.px(38)); }
        grade.getAdapter().notifyDataSetChanged(); gm.scrollToPosition(0); post(this::marcar);
    }
    private void marcar() { int p = gm.findFirstVisibleItemPosition(), q = 0; for (int i = 0; i < comeco.size(); i++) if (comeco.get(i) <= p) q = i; for (int i = 0; i < abas.getChildCount(); i++) abas.getChildAt(i).setAlpha(i == q ? 1 : .45f); }
    private void deFigs() {
        itens.clear(); figs.clear(); comeco.clear(); gm.setSpanCount(4); itens.add(Boolean.TRUE);
        for (int i = 0; secs != null && i < secs.length(); i++) { JSONObject q = secs.optJSONObject(i); itens.add(T + q.optString("t")); JSONArray l = q.optJSONArray("l"); for (int j = 0; l != null && j < l.length(); j++) { itens.add(figs.size()); figs.add(l.optJSONObject(j).optString("u")); } }
        grade.getAdapter().notifyDataSetChanged();
    }
    private void por(String e) { int x = Math.max(0, campo.getSelectionStart()), y = Math.max(x, campo.getSelectionEnd()); campo.getText().replace(x, y, e); s.manda("usouEmoji", "e", e); }
    /** Tom de pele: segurar um emoji que tem mais de um. */
    private View segurado;
    private void tons(String base, JSONArray l) {
        if (l == null || l.length() < 2 || segurado == null || !segurado.isAttachedToWindow() || !aberto) return;
        LinearLayout f = v.fila(Gravity.CENTER); f.setPadding(v.px(6), v.px(4), v.px(6), v.px(4)); android.graphics.drawable.GradientDrawable g = v.forma(v.escuro ? 0xFF202427 : 0xFFFFFFFF, 18); g.setStroke(v.px(1), v.linha); f.setBackground(g); PopupWindow p = new PopupWindow(f, -2, -2, true); p.setElevation(v.px(8)); p.setOutsideTouchable(true);
        for (int i = 0; i < l.length(); i++) { final int n = i; String e = l.optString(i); TextView t = v.txt(26, 0xFF000000, false); t.setText(e); t.setGravity(Gravity.CENTER); t.setOnClickListener(x -> { p.dismiss(); por(e); s.manda("tomEmoji", "e", base, "n", n); }); f.addView(t, MsgVisual.lp(v.px(44), v.px(46))); }
        try { p.showAsDropDown(segurado, 0, -segurado.getHeight() - v.px(60)); } catch (RuntimeException ignored) {}
    }

    private final class Ad extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        @Override public int getItemCount() { return itens.size(); }
        // pares ocupam a linha toda: 0 = título, 2 = criar; ímpares: 1 = emoji, 3 = figurinha
        @Override public int getItemViewType(int p) { Object o = itens.get(p); return o instanceof Boolean ? 2 : o instanceof Integer ? 3 : ((String) o).startsWith(T) ? 0 : 1; }
        @Override public RecyclerView.ViewHolder onCreateViewHolder(ViewGroup x, int t) {
            View w;
            if (t == 0) { TextView q = v.txt(12.5f, v.sub, true); q.setPadding(v.px(8), v.px(8), 0, v.px(5)); w = q; w.setLayoutParams(new RecyclerView.LayoutParams(-1, -2)); }
            else if (t == 1) { TextView q = v.txt(27, 0xFF000000, false); q.setGravity(Gravity.CENTER); q.setBackground(v.tocavel(null, 12)); w = q; w.setLayoutParams(new RecyclerView.LayoutParams(-1, v.px(45))); }
            else if (t == 2) { LinearLayout l = v.fila(Gravity.CENTER_VERTICAL); l.setPadding(v.px(8), 0, v.px(8), 0); l.setBackground(v.tocavel(null, 12)); l.addView(v.icone("adicionar", v.texto, 21)); TextView q = v.txt(14.5f, v.texto, true); q.setText("Criar figurinha"); l.addView(q, v.lpm(-2, -2, 10, 0, 0, 0)); l.setOnClickListener(z -> s.manda("criarFig")); w = l; w.setLayoutParams(new RecyclerView.LayoutParams(-1, v.px(48))); }
            else { ImageView i = new ImageView(a); int q = v.px(7); i.setPadding(q, q, q, q); i.setBackground(v.tocavel(null, 14)); w = i; w.setLayoutParams(new RecyclerView.LayoutParams(-1, v.px(84))); }
            return new RecyclerView.ViewHolder(w) {};
        }
        @Override public void onBindViewHolder(RecyclerView.ViewHolder h, int p) {
            Object o = itens.get(p); if (o instanceof Boolean) return;
            if (o instanceof Integer) {
                int n = (Integer) o; ImageView i = (ImageView) h.itemView; i.setImageDrawable(null); i.setTag(n); i.setContentDescription("Figurinha"); String u = figs.get(n);
                if (!u.isEmpty()) { MsgMidia.Pronto q = b -> { if (b != null && Integer.valueOf(n).equals(i.getTag())) i.setImageBitmap(b); }; Bitmap b = MsgMidia.imagem(a, u, v.px(110), q); if (b != null) q.ok(b); }
                i.setOnClickListener(x -> s.manda("mandarFig", "n", n)); i.setOnLongClickListener(x -> { s.manda("menuFig", "n", n); return true; }); return;
            }
            String e = (String) o; TextView t = (TextView) h.itemView; if (e.startsWith(T)) { t.setText(e.substring(1)); return; }
            t.setText(e); t.setOnClickListener(x -> por(e)); t.setOnLongClickListener(x -> { segurado = x; s.manda("tonsEmoji", "e", e); return true; });
        }
    }
}
