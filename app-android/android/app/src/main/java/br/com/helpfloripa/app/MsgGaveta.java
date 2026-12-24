package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

/** Gaveta de baixo (opções, escolhas, histórico) no estilo das do site: título, linhas com ícone e, quando precisa, uma nota curta. */
final class MsgGaveta {
    final Dialog d;
    final LinearLayout corpo;
    private final MsgVisual v;
    private boolean usada;

    MsgGaveta(Activity a, MsgVisual v, String titulo) {
        this.v = v;
        d = new Dialog(a, android.R.style.Theme_DeviceDefault_Dialog);
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout caixa = v.coluna();
        GradientDrawable g = new GradientDrawable();
        g.setColor(v.escuro ? 0xFF16181A : 0xFFFFFFFF);
        float r = v.dp * 22; g.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0});
        caixa.setBackground(g);
        caixa.setPadding(0, v.px(8), 0, 0);
        View alca = new View(a); alca.setBackground(v.forma(v.escuro ? 0x55FFFFFF : 0x33000000, 2));
        LinearLayout.LayoutParams la = v.lpm(v.px(38), v.px(4), 0, 0, 0, 8); la.gravity = Gravity.CENTER_HORIZONTAL;
        caixa.addView(alca, la);
        if (titulo != null && !titulo.isEmpty()) {
            TextView t = v.txt(17, v.texto, true); t.setText(titulo); t.setPadding(v.px(20), v.px(6), v.px(20), v.px(10));
            ViewCompat.setAccessibilityHeading(t, true);
            caixa.addView(t);
        }
        ScrollView s = new ScrollView(a); s.setOverScrollMode(View.OVER_SCROLL_NEVER); s.setVerticalScrollBarEnabled(false);
        corpo = v.coluna(); corpo.setPadding(0, 0, 0, v.px(10));
        s.addView(corpo);
        caixa.addView(s, MsgVisual.lp(-1, -2, 1));
        d.setContentView(caixa, new ViewGroup.LayoutParams(-1, -2));
        Window w = d.getWindow();
        if (w != null) {
            w.setBackgroundDrawable(new ColorDrawable(0));
            w.setGravity(Gravity.BOTTOM); w.setLayout(-1, -2);
            w.setWindowAnimations(android.R.style.Animation_InputMethod);
            w.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND); w.setDimAmount(.5f);
            w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
            WindowCompat.setDecorFitsSystemWindows(w, false);
            w.setNavigationBarColor(0);
            w.getDecorView().setPadding(0, 0, 0, 0);
            WindowCompat.getInsetsController(w, w.getDecorView()).setAppearanceLightNavigationBars(!v.escuro);
            final int alto = a.getResources().getDisplayMetrics().heightPixels;
            ViewCompat.setOnApplyWindowInsetsListener(caixa, (x, ins) -> {
                int b = Math.max(ins.getInsets(WindowInsetsCompat.Type.systemBars()).bottom, ins.getInsets(WindowInsetsCompat.Type.ime()).bottom);
                caixa.setPadding(0, v.px(8), 0, b);
                return ins;
            });
            caixa.addOnLayoutChangeListener((x, l, t, rr, b, ol, ot, or, ob) -> { if (b - t > alto * 9 / 10) caixa.post(() -> w.setLayout(-1, alto * 9 / 10)); });
        }
    }
    void nota(String t) { TextView x = v.txt(13.5f, v.sub, false); x.setText(t); x.setLineSpacing(0, 1.2f); x.setPadding(v.px(20), 0, v.px(20), v.px(10)); corpo.addView(x); }

    /** Linha com ícone. marcado: null = opção comum; true/false = escolha com a bolinha. */
    void linha(String icone, String rotulo, Boolean marcado, int cor, boolean perigo, Runnable acao) { linha(icone, rotulo, "", marcado, cor, perigo, acao); }
    void linha(String icone, String rotulo, String sub, Boolean marcado, int cor, boolean perigo, Runnable acao) {
        LinearLayout l = v.fila(Gravity.CENTER_VERTICAL);
        l.setMinimumHeight(v.px(54)); l.setPadding(v.px(20), v.px(8), v.px(20), v.px(8));
        l.setBackground(v.tocavel(null, 0));
        int ct = perigo ? v.perigo : v.texto;
        if (icone != null) l.addView(v.icone(icone, cor != 0 ? cor : ct, 22));
        LinearLayout tx = v.coluna(); tx.setPadding(icone == null ? 0 : v.px(16), 0, v.px(10), 0);
        TextView t = v.txt(16, ct, false); t.setText(rotulo); tx.addView(t);
        if (sub != null && !sub.isEmpty()) { TextView q = v.txt(13, v.sub, false); q.setText(sub); tx.addView(q, v.lpm(-2, -2, 0, 3, 0, 0)); }
        l.addView(tx, MsgVisual.lp(0, -2, 1));
        if (marcado != null) {
            ImageView m = v.icone("check", marcado ? MsgVisual.AZUL : 0, 22);
            l.addView(m); l.setSelected(marcado); l.setContentDescription(rotulo + (marcado ? ", escolhido" : ""));
        }
        toque(l, acao);
        corpo.addView(l, MsgVisual.lp(-1, -2));
    }
    /** Um toque só: fecha a gaveta e faz. */
    void toque(View w, Runnable acao) { w.setOnClickListener(x -> { if (usada) return; usada = true; fechar(); acao.run(); }); }
    boolean aberta() { return d.isShowing() && !usada; }
    /** Lista grande (figurinhas): no lugar da rolagem comum, para só desenhar o que aparece. */
    void comLista(View l) {
        ScrollView s = (ScrollView) corpo.getParent(); LinearLayout caixa = (LinearLayout) s.getParent(); int i = caixa.indexOfChild(s); caixa.removeView(s); s.removeView(corpo); corpo.setPadding(0, 0, 0, 0);
        caixa.addView(corpo, i, MsgVisual.lp(-1, -2)); caixa.addView(l, i + 1, MsgVisual.lp(-1, v.c.getResources().getDisplayMetrics().heightPixels * 55 / 100));
    }
    void botoes(String nao, String ok, boolean perigo, Runnable sim) {
        LinearLayout f = v.fila(Gravity.CENTER); f.setPadding(v.px(16), v.px(6), v.px(16), v.px(6));
        if (!nao.isEmpty()) {
            TextView n = v.txt(15.5f, v.texto, true); n.setText(nao); n.setGravity(Gravity.CENTER);
            GradientDrawable gn = v.forma(0, 14); gn.setStroke(v.px(1), v.linha); n.setBackground(v.tocavel(gn, 14)); n.setOnClickListener(x -> fechar());
            LinearLayout.LayoutParams a1 = MsgVisual.lp(0, v.px(48), 1); a1.rightMargin = v.px(10); f.addView(n, a1);
        }
        TextView s = v.txt(15.5f, 0xFFFFFFFF, true); s.setText(ok); s.setGravity(Gravity.CENTER); s.setBackground(v.tocavel(v.forma(perigo ? 0xFFE5484D : 0xFF0093CC, 14), 14));
        f.addView(s, MsgVisual.lp(0, v.px(48), 1));
        s.setOnClickListener(x -> { if (usada) return; usada = true; sim.run(); fechar(); });
        corpo.addView(f, MsgVisual.lp(-1, -2));
    }
    void abrir() { try { d.show(); if (d.getWindow() != null) d.getWindow().setLayout(-1, -2); } catch (Exception ignored) {} }
    void fechar() { try { d.dismiss(); } catch (Exception ignored) {} }

    /** Pergunta com dois botões. */
    static MsgGaveta perguntar(Activity a, MsgVisual v, String titulo, String texto, String ok, boolean perigo, Runnable sim) {
        MsgGaveta g = new MsgGaveta(a, v, titulo);
        g.nota(texto);
        g.botoes("Cancelar", ok, perigo, sim);
        g.abrir();
        return g;
    }
}
