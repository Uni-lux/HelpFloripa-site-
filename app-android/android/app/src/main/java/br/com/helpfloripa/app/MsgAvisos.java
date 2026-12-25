package br.com.helpfloripa.app;

import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.TextView;

/** Por cima da lista e da conversa do app: o aviso curto embaixo. O envio aparece na própria mensagem e na notificação. */
final class MsgAvisos {
    private final TextView aviso; private final Runnable some;
    MsgAvisos(MsgVisual v, ViewGroup raiz, Runnable tocou) {
        aviso = v.txt(14, 0xFFFFFFFF, true); aviso.setGravity(Gravity.CENTER); aviso.setPadding(v.px(18), v.px(11), v.px(18), v.px(11)); GradientDrawable g = v.forma(0xF0202427, 20); g.setStroke(v.px(1), 0x26FFFFFF); aviso.setBackground(g); aviso.setElevation(v.px(8)); aviso.setVisibility(View.GONE); aviso.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        FrameLayout.LayoutParams l = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL); l.setMargins(v.px(22), 0, v.px(22), v.px(84)); raiz.addView(aviso, l); some = () -> aviso.setVisibility(View.GONE); aviso.setOnClickListener(x -> { some.run(); tocou.run(); });
    }
    void aviso(String x, String acao) { aviso.removeCallbacks(some); if (x.isEmpty()) { some.run(); return; } aviso.setText(acao.isEmpty() ? x : x + "  ·  " + acao); aviso.setVisibility(View.VISIBLE); aviso.postDelayed(some, 4500); }
    /** Com a página na frente quem mostra os avisos é ela. */
    void noAr(boolean sim) { if (!sim) some.run(); }
    void porCima() { aviso.bringToFront(); }
    void tirar() { if (aviso.getParent() != null) ((ViewGroup) aviso.getParent()).removeView(aviso); }
}
