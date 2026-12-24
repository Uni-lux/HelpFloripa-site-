package br.com.helpfloripa.app;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/**
 * O botão redondo da conversa: enviar quando há texto; senão, microfone (segurar grava e soltar envia, para a esquerda cancela, para
 * cima trava; um toque já começa travado). Quem grava é a página/GravadorPlugin; aqui ficam o dedo e o desenho.
 */
final class MsgGravacao {
    interface Passo { void fazer(String p); } interface Pode { boolean gravar(); }
    private final MsgConversa c; private final MsgVisual v; private final LinearLayout compor, caixa; private final ImageView bt; private final Passo passo; private final Pode pode; private final Runnable enviar;
    private final FrameLayout cima; private final LinearLayout seg, gav; private final TextView tempo1, tempo2, dica, solta; private final ImageView trava, pausa, ouvir; private final View ponto; private final Onda onda;
    private String modo = ""; private boolean dedo, foi, mic; private float x0, y0; private long em; private static final int CANCELAR = 110, TRAVAR = 70, SEGURAR = 280;

    MsgGravacao(MsgConversa c, MsgVisual v, LinearLayout compor, LinearLayout caixa, ImageView bt, Passo passo, Pode pode, Runnable enviar) {
        this.c = c; this.v = v; this.compor = compor; this.caixa = caixa; this.bt = bt; this.passo = passo; this.pode = pode; this.enviar = enviar;
        // segurando: ponto vermelho, tempo e "deslize para cancelar" no lugar do campo
        seg = v.fila(Gravity.CENTER_VERTICAL); seg.setBackground(fundo(v.linha)); seg.setPadding(v.px(16), 0, v.px(12), 0); seg.setVisibility(View.GONE); ponto = new View(v.c); ponto.setBackground(v.forma(0xFFFF4D5E, 5)); seg.addView(ponto, MsgVisual.lp(v.px(10), v.px(10))); tempo1 = v.txt(16, v.texto, true); tempo1.setText("0:00"); seg.addView(tempo1, v.lpm(-2, -2, 9, 0, 0, 0)); dica = v.txt(13.5f, v.sub, false); dica.setText("‹  Deslize para cancelar"); dica.setGravity(Gravity.CENTER); seg.addView(dica, MsgVisual.lp(0, -2, 1)); compor.addView(seg, 0, MsgVisual.lp(0, v.px(46), 1));
        // travado ou pausado: gavetinha de duas linhas
        gav = v.coluna(); gav.setBackground(fundo(v.linha)); gav.setPadding(v.px(10), 0, v.px(10), v.px(6)); gav.setVisibility(View.GONE); View alca = new View(v.c); alca.setBackground(v.forma(v.toque, 2)); LinearLayout.LayoutParams la = v.lpm(v.px(34), v.px(4), 0, 7, 0, 2); la.gravity = Gravity.CENTER_HORIZONTAL; gav.addView(alca, la);
        LinearLayout l1 = v.fila(Gravity.CENTER_VERTICAL); ouvir = v.botao("play", "Ouvir o que foi gravado", v.texto, 40, 22, x -> passo.fazer("ouvir")); l1.addView(ouvir); onda = new Onda(); l1.addView(onda, v.lpm(0, v.px(32), 6, 0, 10, 0)); ((LinearLayout.LayoutParams) onda.getLayoutParams()).weight = 1; tempo2 = v.txt(16, v.texto, true); l1.addView(tempo2); gav.addView(l1, v.lpm(-1, v.px(44), 4, 0, 6, 0));
        FrameLayout l2 = new FrameLayout(v.c); l2.addView(v.botao("lixo", "Descartar áudio", v.sub, 46, 23, x -> passo.fazer("cancelar")), new FrameLayout.LayoutParams(v.px(46), v.px(46), Gravity.START | Gravity.CENTER_VERTICAL)); pausa = v.botao("pausa", "Pausar gravação", 0xFFFF4D5E, 46, 22, x -> passo.fazer("pausa")); GradientDrawable gp = v.forma(0, 23); gp.setStroke(v.px(2), 0xFFFF4D5E); pausa.setBackground(v.tocavel(gp, 23)); l2.addView(pausa, new FrameLayout.LayoutParams(v.px(46), v.px(46), Gravity.CENTER)); solta = v.txt(13.5f, v.sub, true); solta.setVisibility(View.GONE); l2.addView(solta, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        ImageView env = v.botao("enviar", "Enviar áudio", 0xFFFFFFFF, 46, 22, x -> passo.fazer("enviar")); env.setBackground(v.tocavel(v.forma(0xFF0A8FD0, 23), 23)); l2.addView(env, new FrameLayout.LayoutParams(v.px(46), v.px(46), Gravity.END | Gravity.CENTER_VERTICAL)); gav.addView(l2, MsgVisual.lp(-1, v.px(50))); compor.addView(gav, 0, MsgVisual.lp(0, -2, 1));
        arrastarGaveta();
        cima = c; trava = new ImageView(v.c); trava.setImageDrawable(new IconeMsg("cadeado", v.texto)); int p = v.px(12); trava.setPadding(p, p, p, v.px(34)); GradientDrawable gt = v.forma(v.escuro ? 0xFF16181A : 0xFFFFFFFF, 23); gt.setStroke(v.px(1), v.linha); trava.setBackground(gt); trava.setVisibility(View.GONE); trava.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO); FrameLayout.LayoutParams lt = new FrameLayout.LayoutParams(v.px(46), v.px(74), Gravity.BOTTOM | Gravity.END); lt.setMargins(0, 0, v.px(8), v.px(66)); cima.addView(trava, lt);
        bt.setOnTouchListener((x, e) -> toque(e)); bt.setOnClickListener(x -> { if (ligada()) passo.fazer("enviar"); else if (mic) { passo.fazer("segurar"); bt.postDelayed(() -> passo.fazer("travar"), 400); } else enviar.run(); }); // clique = leitor de tela
    }
    private GradientDrawable fundo(int borda) { GradientDrawable g = v.forma(v.escuro ? 0xFF16181A : 0xFFFFFFFF, 23); g.setStroke(v.px(1), borda); return g; }
    boolean ligada() { return !modo.isEmpty(); }
    void sumir() { dedo = false; por(null); }
    void pintar(boolean m) { mic = m; if (ligada()) return; bt.setImageDrawable(new IconeMsg(m ? "mic" : "enviar", 0xFFFFFFFF, 2f)); bt.setContentDescription(m ? "Gravar mensagem de voz" : "Enviar"); bt.setBackground(v.tocavel(v.forma(0xFF0A8FD0, 23), 23)); }
    void por(JSONObject o) {
        String m = o == null ? "" : o.optString("m"); boolean g = "travado".equals(m) || "pausado".equals(m), sg = "segurando".equals(m);
        if (!m.equals(modo)) {
            modo = m; caixa.setVisibility(m.isEmpty() ? View.VISIBLE : View.GONE); seg.setVisibility(sg ? View.VISIBLE : View.GONE); gav.setVisibility(g ? View.VISIBLE : View.GONE); bt.setVisibility(g ? View.GONE : View.VISIBLE); trava.setVisibility(sg ? View.VISIBLE : View.GONE);
            if (g) { c.recolher(); boolean ps = "pausado".equals(m); pausa.setImageDrawable(new IconeMsg(ps ? "mic" : "pausa", 0xFFFF4D5E)); pausa.setContentDescription(ps ? "Continuar gravando" : "Pausar gravação"); ouvir.setVisibility(ps ? View.VISIBLE : View.GONE); }
            if (!sg) { bt.setTranslationX(0); bt.setTranslationY(0); bt.setScaleX(1); bt.setScaleY(1); dica.setAlpha(1); dica.setTranslationX(0); } else { bt.setScaleX(1.35f); bt.setScaleY(1.35f); }
            if (m.isEmpty()) pintar(mic);
        }
        if (o == null || m.isEmpty()) return;
        tempo1.setText(o.optString("t")); tempo2.setText(o.optString("t")); ouvir.setImageDrawable(new IconeMsg(o.optInt("o") == 1 ? "pausa" : "play", v.texto)); onda.por(o.optString("n")); ponto.setAlpha(System.currentTimeMillis() / 500 % 2 == 0 ? 1 : .35f);
    }
    private boolean toque(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                bt.setPressed(true); x0 = e.getRawX(); y0 = e.getRawY(); em = e.getEventTime(); foi = false; mic = pode.gravar() && !ligada();
                if (mic) { if (c.recemEnviou()) { mic = false; foi = true; return true; } dedo = true; bt.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); passo.fazer("segurar"); }
                return true;
            case MotionEvent.ACTION_MOVE: {
                if (!dedo || foi) return true; float dx = Math.min(0, e.getRawX() - x0), dy = Math.min(0, e.getRawY() - y0); boolean lado = -dx > -dy;
                if (modo.equals("segurando")) { bt.setTranslationX(lado ? Math.max(-v.px(CANCELAR), dx) : 0); bt.setTranslationY(lado ? 0 : Math.max(-v.px(TRAVAR), dy)); float f = lado ? Math.max(0, 1 + dx / v.px(CANCELAR)) : 1; dica.setAlpha(f); dica.setTranslationX(lado ? dx * .35f : 0); trava.setAlpha(f); }
                if (-dx >= v.px(CANCELAR)) { foi = true; dedo = false; bt.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); passo.fazer("cancelar"); }
                else if (-dy >= v.px(TRAVAR) && modo.equals("segurando")) { foi = true; dedo = false; bt.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); passo.fazer("travar"); }
                return true;
            }
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL:
                bt.setPressed(false);
                if (dedo) { dedo = false; passo.fazer(e.getActionMasked() == MotionEvent.ACTION_CANCEL || e.getEventTime() - em < SEGURAR ? "soltou" : "soltar"); }
                else if (!foi && e.getActionMasked() == MotionEvent.ACTION_UP && e.getX() >= 0 && e.getY() >= 0 && e.getX() <= bt.getWidth() && e.getY() <= bt.getHeight()) enviar.run();
                return true;
        }
        return true;
    }
    // A gavetinha arrasta para baixo ou para a esquerda, a partir de qualquer ponto: passou de 84 dp e soltou = descarta.
    private void arrastarGaveta() {
        gav.setClickable(true); View.OnTouchListener t = new View.OnTouchListener() {
            float x, y, d; boolean a;
            @Override public boolean onTouch(View w, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN: x = e.getRawX(); y = e.getRawY(); d = 0; a = false; return w == gav;
                    case MotionEvent.ACTION_MOVE: { float dx = Math.max(0, x - e.getRawX()), dy = Math.max(0, e.getRawY() - y); d = Math.max(dx, dy); if (!a && d < v.px(10)) return w == gav; if (!a) { a = true; w.setPressed(false); w.cancelLongPress(); } boolean s = d >= v.px(84); gav.setTranslationX(dx > dy ? -Math.min(dx * .7f, v.px(120)) : 0); gav.setTranslationY(dx > dy ? 0 : Math.min(dy * .15f, v.px(12))); solta.setVisibility(View.VISIBLE); pausa.setVisibility(View.INVISIBLE); solta.setText(s ? "Solte para descartar" : "Arraste para descartar"); solta.setTextColor(s ? 0xFFFF4D5E : v.sub); gav.setBackground(fundo(s ? 0xFFFF4D5E : v.linha)); return true; }
                    case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: if (!a) return w == gav; a = false; gav.animate().translationX(0).translationY(0).setDuration(180); solta.setVisibility(View.GONE); pausa.setVisibility(View.VISIBLE); gav.setBackground(fundo(v.linha)); w.setPressed(false); if (d >= v.px(84) && e.getActionMasked() == MotionEvent.ACTION_UP) passo.fazer("cancelar"); return true;
                }
                return false;
            }
        };
        gav.setOnTouchListener(t); FrameLayout l2 = (FrameLayout) gav.getChildAt(2); for (int i = 0; i < l2.getChildCount(); i++) l2.getChildAt(i).setOnTouchListener(t); ouvir.setOnTouchListener(t);
    }
    private final class Onda extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); private String s = ""; Onda() { super(v.c); setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); } void por(String x) { s = x; invalidate(); }
        @Override protected void onDraw(Canvas k) { float q = v.dp * 4, l = v.dp * 2.4f; int n = Math.min(s.length(), (int) (getWidth() / q)); p.setColor(v.texto); for (int i = 0; i < n; i++) { float f = (s.charAt(s.length() - n + i) - 48) / 40f, h = Math.max(v.dp * 3, f * (getHeight() - v.dp * 4)), x = getWidth() - (n - i) * q; p.setAlpha(Math.round(130 + 120 * Math.min(1, f))); k.drawRoundRect(x, (getHeight() - h) / 2, x + l, (getHeight() + h) / 2, l / 2, l / 2, p); } }
    }
}
