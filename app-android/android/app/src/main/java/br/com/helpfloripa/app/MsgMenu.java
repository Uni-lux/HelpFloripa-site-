package br.com.helpfloripa.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.text.InputFilter;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Menus, perguntas e figurinhas da conversa, na gaveta do app; o conteúdo vem da página (conversa-nativa.js). */
final class MsgMenu {
    interface Resp { void ok(Object v); }
    private MsgMenu() {}

    /** Preenche (ou refaz, quando chega mais uma opção) a gaveta de opções. r: Integer = opção, String = reação. */
    static void encher(MsgGaveta g, MsgVisual v, JSONObject o, Resp r) {
        g.corpo.removeAllViews();
        JSONArray re = o.optJSONArray("re");
        if (re != null && re.length() > 0) {
            LinearLayout f = v.fila(Gravity.CENTER); f.setPadding(v.px(10), v.px(4), v.px(10), v.px(8));
            for (int i = 0; i < re.length(); i++) { JSONObject x = re.optJSONObject(i); String e = x.optString("e"); boolean eu = x.optInt("eu") == 1; TextView t = v.txt(25, 0xFF000000, false); t.setText(e); t.setGravity(Gravity.CENTER); t.setBackground(v.tocavel(v.forma(eu ? 0x3300ADEE : 0, 20), 20)); t.setContentDescription((eu ? "Tirar a reação " : "Reagir com ") + e); g.toque(t, () -> r.ok(e)); f.addView(t, MsgVisual.lp(0, v.px(44), 1)); }
            g.corpo.addView(f, MsgVisual.lp(-1, -2));
        }
        JSONArray at = o.optJSONArray("at"); if (at != null && at.length() > 0) grade(g, v, at, 4, r);
        if (!o.optString("nota").isEmpty()) g.nota(o.optString("nota"));
        JSONArray s = o.optJSONArray("s"); int g0 = o.optInt("g");
        for (int i = 0; s != null && i < s.length(); i++) {
            JSONObject q = s.optJSONObject(i); JSONArray l = q.optJSONArray("l"); String t = q.optString("t");
            if (!t.isEmpty()) { TextView x = v.txt(12.5f, v.sub, true); x.setText(t); x.setPadding(v.px(20), v.px(12), v.px(20), v.px(6)); androidx.core.view.ViewCompat.setAccessibilityHeading(x, true); g.corpo.addView(x); }
            if (i < g0) { grade(g, v, l, 4, r); continue; }
            for (int j = 0; j < l.length(); j++) { JSONObject x = l.optJSONObject(j); int n = x.optInt("n"); g.linha(x.optString("i").isEmpty() ? null : x.optString("i"), x.optString("r"), x.optString("s"), x.has("m") ? x.optInt("m") == 1 : null, x.optInt("c"), x.optInt("p") == 1, () -> r.ok(n)); }
        }
    }
    private static void grade(MsgGaveta g, MsgVisual v, JSONArray l, int por, Resp r) {
        LinearLayout f = null;
        for (int i = 0; i < l.length(); i++) {
            if (i % por == 0) { f = v.fila(Gravity.TOP); f.setPadding(v.px(12), v.px(2), v.px(12), v.px(6)); g.corpo.addView(f, MsgVisual.lp(-1, -2)); }
            JSONObject x = l.optJSONObject(i); int n = x.optInt("n"); LinearLayout c = v.coluna(); c.setGravity(Gravity.CENTER_HORIZONTAL); c.setPadding(0, v.px(6), 0, v.px(6)); c.setBackground(v.tocavel(null, 14));
            ImageView ic = v.icone(x.optString("i"), v.texto, 50); ic.setPadding(v.px(13), v.px(13), v.px(13), v.px(13)); ic.setBackground(v.forma(v.toque, 16)); c.addView(ic); TextView t = v.umaLinha(v.txt(12, v.texto, false)); t.setText(x.optString("k").isEmpty() ? x.optString("r") : x.optString("k")); c.addView(t, v.lpm(-2, -2, 0, 6, 0, 0)); c.setContentDescription(x.optString("r")); g.toque(c, () -> r.ok(n)); f.addView(c, MsgVisual.lp(0, -2, 1));
        }
        while (f != null && f.getChildCount() < por) f.addView(new View(v.c), MsgVisual.lp(0, 1, 1));
    }

    static MsgGaveta perguntar(Activity a, MsgVisual v, JSONObject o, Resp r) {
        MsgGaveta g = new MsgGaveta(a, v, o.optString("t")); boolean[] foi = {false}; Resp um = x -> { if (!foi[0]) { foi[0] = true; r.ok(x); } };
        if (!o.optString("x").isEmpty()) g.nota(o.optString("x"));
        EditText e = null;
        if (o.has("campo")) {
            e = new EditText(a); e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_AUTO_CORRECT); e.setMaxLines(8); e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(o.optInt("max", 4000))}); e.setText(o.optString("campo")); e.setSelection(e.length()); e.setTextColor(v.texto); e.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 16); e.setBackground(v.forma(v.painel, 14)); e.setPadding(v.px(14), v.px(12), v.px(14), v.px(12));
            g.corpo.addView(e, v.lpm(-1, -2, 16, 2, 16, 12)); if (g.d.getWindow() != null) g.d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE | WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
        }
        EditText ed = e;
        g.botoes(o.optString("n"), o.optString("b", "OK"), o.optInt("p") == 1, () -> { if (ed == null) um.ok(true); else { String t = ed.getText().toString().trim(); um.ok(t.isEmpty() && o.optInt("vazio") == 0 ? null : t); } });
        g.d.setOnDismissListener(x -> um.ok(ed == null ? false : null)); g.abrir(); if (ed != null) ed.requestFocus(); return g;
    }

    /** Figurinhas: as do pacote por endereço; as da pessoa chegam uma a uma da página. */
    static final class Figurinhas {
        final MsgGaveta g; private final MsgVisual v; private final List<Object> itens = new ArrayList<>(); private final List<String> urls = new ArrayList<>(); private final RecyclerView grade; private final Resp mandar, menu;
        Figurinhas(Activity a, MsgVisual v, JSONArray secs, Resp mandar, Resp menu, Runnable criar) {
            this.v = v; this.mandar = mandar; this.menu = menu; g = new MsgGaveta(a, v, "Figurinhas"); g.linha("adicionar", "Criar figurinha", "De uma foto ou importada do WhatsApp", null, 0, false, criar);
            for (int i = 0; i < secs.length(); i++) { JSONObject s = secs.optJSONObject(i); itens.add(s.optString("t")); JSONArray l = s.optJSONArray("l"); for (int j = 0; l != null && j < l.length(); j++) { itens.add(urls.size()); urls.add(l.optJSONObject(j).optString("u")); } }
            grade = new RecyclerView(a); GridLayoutManager m = new GridLayoutManager(a, 4); m.setSpanSizeLookup(new GridLayoutManager.SpanSizeLookup() { @Override public int getSpanSize(int p) { return itens.get(p) instanceof String ? 4 : 1; } }); grade.setLayoutManager(m); grade.setPadding(v.px(10), 0, v.px(10), v.px(10)); grade.setClipToPadding(false); grade.setItemAnimator(null); grade.setOverScrollMode(View.OVER_SCROLL_NEVER);
            grade.setAdapter(new RecyclerView.Adapter<RecyclerView.ViewHolder>() {
                @Override public int getItemCount() { return itens.size(); } @Override public int getItemViewType(int p) { return itens.get(p) instanceof String ? 0 : 1; }
                @Override public RecyclerView.ViewHolder onCreateViewHolder(android.view.ViewGroup x, int t) { View w; if (t == 0) { TextView q = v.txt(12.5f, v.sub, true); q.setPadding(v.px(10), v.px(12), 0, v.px(6)); w = q; w.setLayoutParams(new RecyclerView.LayoutParams(-1, -2)); } else { ImageView i = new ImageView(v.c); int q = v.px(7); i.setPadding(q, q, q, q); i.setBackground(v.tocavel(null, 14)); w = i; w.setLayoutParams(new RecyclerView.LayoutParams(-1, v.px(84))); } return new RecyclerView.ViewHolder(w) {}; }
                @Override public void onBindViewHolder(RecyclerView.ViewHolder h, int p) {
                    if (itens.get(p) instanceof String) { ((TextView) h.itemView).setText((String) itens.get(p)); return; } int n = (Integer) itens.get(p); ImageView i = (ImageView) h.itemView; i.setImageDrawable(null); i.setTag(n); i.setContentDescription("Figurinha"); String u = urls.get(n);
                    if (!u.isEmpty()) { MsgMidia.Pronto q = b -> { if (b != null && Integer.valueOf(n).equals(i.getTag())) i.setImageBitmap(b); }; Bitmap b = MsgMidia.imagem(v.c, u, v.px(110), q); if (b != null) q.ok(b); }
                    i.setOnClickListener(x -> { g.fechar(); mandar.ok(n); }); i.setOnLongClickListener(x -> { g.fechar(); menu.ok(n); return true; });
                }
            });
            g.comLista(grade); g.abrir();
        }
        void chegou(int n, String d) { if (n < 0 || n >= urls.size()) return; urls.set(n, d); for (int i = 0; i < itens.size(); i++) if (Integer.valueOf(n).equals(itens.get(i))) { grade.getAdapter().notifyItemChanged(i); return; } }
    }
}
