package br.com.helpfloripa.app;

import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/** Por cima da lista e da conversa do app: o aviso curto embaixo e a barrinha de envio (foto, vídeo, áudio) no alto. */
final class MsgAvisos {
    interface Envio { void toque(boolean tentar); }
    private final MsgVisual v; private final TextView aviso; private final LinearLayout envio; private final TextView t, s, pct, sim, nao; private final View fio; private final FrameLayout trilho; private final Runnable some;
    MsgAvisos(MsgVisual v, ViewGroup raiz, Runnable tocou, Envio e) {
        this.v = v; int fundo = v.escuro ? 0xF216181A : 0xF7FFFFFF;
        aviso = v.txt(14, 0xFFFFFFFF, true); aviso.setGravity(Gravity.CENTER); aviso.setPadding(v.px(18), v.px(11), v.px(18), v.px(11)); GradientDrawable g = v.forma(0xF0202427, 20); g.setStroke(v.px(1), 0x26FFFFFF); aviso.setBackground(g); aviso.setElevation(v.px(8)); aviso.setVisibility(View.GONE); aviso.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        FrameLayout.LayoutParams l = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL); l.setMargins(v.px(22), 0, v.px(22), v.px(84)); raiz.addView(aviso, l); some = () -> aviso.setVisibility(View.GONE); aviso.setOnClickListener(x -> { some.run(); tocou.run(); });
        envio = v.coluna(); GradientDrawable ge = v.forma(fundo, 14); ge.setStroke(v.px(1), v.linha); envio.setBackground(ge); envio.setElevation(v.px(8)); envio.setPadding(v.px(12), v.px(9), v.px(12), v.px(9)); envio.setVisibility(View.GONE); envio.setClickable(true);
        LinearLayout a = v.fila(Gravity.CENTER_VERTICAL), c = v.coluna(); t = v.umaLinha(v.txt(14, v.texto, true)); s = v.txt(12.5f, v.sub, false); s.setMaxLines(2); c.addView(t); c.addView(s, v.lpm(-1, -2, 0, 2, 0, 0)); a.addView(c, MsgVisual.lp(0, -2, 1)); pct = v.txt(13.5f, MsgVisual.AZUL, true); a.addView(pct, v.lpm(-2, -2, 8, 0, 0, 0)); envio.addView(a);
        LinearLayout b = v.fila(Gravity.CENTER); sim = bt("Tentar de novo", 0xFF0093CC, 0xFFFFFFFF); nao = bt("Descartar", v.toque, v.texto); b.addView(nao, MsgVisual.lp(0, v.px(38), 1)); LinearLayout.LayoutParams ls = MsgVisual.lp(0, v.px(38), 1); ls.leftMargin = v.px(8); b.addView(sim, ls); envio.addView(b, v.lpm(-1, -2, 0, 8, 0, 0)); sim.setOnClickListener(x -> e.toque(true)); nao.setOnClickListener(x -> e.toque(false));
        trilho = new FrameLayout(v.c); trilho.setBackground(v.forma(v.toque, 2)); fio = new View(v.c); trilho.addView(fio, new FrameLayout.LayoutParams(0, -1)); envio.addView(trilho, v.lpm(-1, v.px(3), 0, 8, 0, 0));
        FrameLayout.LayoutParams le = new FrameLayout.LayoutParams(-1, -2, Gravity.TOP); le.setMargins(v.px(10), v.px(64), v.px(10), 0); raiz.addView(envio, le);
    }
    private TextView bt(String x, int f, int c) { TextView b = v.txt(13.5f, c, true); b.setText(x); b.setGravity(Gravity.CENTER); b.setBackground(v.tocavel(v.forma(f, 19), 19)); return b; }
    void aviso(String x, String acao) { aviso.removeCallbacks(some); if (x.isEmpty()) { some.run(); return; } aviso.setText(acao.isEmpty() ? x : x + "  ·  " + acao); aviso.setVisibility(View.VISIBLE); aviso.postDelayed(some, 4500); }
    private JSONObject agora; private boolean noAr = true;
    /** Com a página na frente quem mostra os avisos é ela. */
    void noAr(boolean sim) { if (noAr == sim) return; noAr = sim; if (!sim) some.run(); envio(agora); }
    void envio(JSONObject o) {
        agora = o; envio.setVisibility(o == null || !noAr ? View.GONE : View.VISIBLE); if (o == null) return; int k = o.optInt("k"), cor = k == 2 ? 0xFFE5484D : k == 1 ? MsgVisual.VERDE : MsgVisual.AZUL, n = o.optInt("n");
        t.setText(o.optString("t") + (n > 1 ? "  (" + n + ")" : "")); s.setText(o.optString("s")); pct.setText(k == 1 ? "✓" : k == 2 ? "" : o.optInt("p") + "%"); pct.setTextColor(cor); ((View) sim.getParent()).setVisibility(k == 2 ? View.VISIBLE : View.GONE); fio.setBackground(v.forma(cor, 2));
        trilho.post(() -> { fio.getLayoutParams().width = trilho.getWidth() * Math.max(0, Math.min(100, o.optInt("p"))) / 100; fio.requestLayout(); });
    }
    void tirar() { for (View x : new View[]{aviso, envio}) if (x.getParent() != null) ((ViewGroup) x.getParent()).removeView(x); }
}
