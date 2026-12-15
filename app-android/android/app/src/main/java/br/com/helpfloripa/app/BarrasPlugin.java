package br.com.helpfloripa.app;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.Window;
import androidx.annotation.NonNull;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.PluginCall;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Barras do celular na cor do site (14/12/2026). O site (app-barras.js) chama
 * {@code Capacitor.Plugins.Barras.cor({ cima, baixo, claroCima, claroBaixo })} sempre que o tema muda.
 * A página não passa por baixo das barras (MainActivity recua o conteúdo); o fundo da janela, que aparece atrás da
 * barra de status e da barra de navegação, é pintado com as duas cores, e os ícones ficam escuros no fundo claro.
 */
@CapacitorPlugin(name = "Barras")
public class BarrasPlugin extends Plugin {

    /** Fundo da janela: a faixa de cima (altura do recuo de cima) com uma cor e o resto com a outra. */
    static class DuasCores extends Drawable {
        private final Paint tinta = new Paint();
        private final View dono;
        int cima = Color.BLACK;
        int baixo = Color.BLACK;

        DuasCores(View dono) { this.dono = dono; }

        @Override
        public void draw(@NonNull Canvas c) {
            Rect b = getBounds();
            tinta.setColor(baixo);
            c.drawRect(b, tinta);
            int topo = dono.getPaddingTop();
            if (topo > 0) {
                tinta.setColor(cima);
                c.drawRect(b.left, b.top, b.right, b.top + topo, tinta);
            }
        }

        @Override public void setAlpha(int a) {}
        @Override public void setColorFilter(ColorFilter f) {}
        @Override public int getOpacity() { return PixelFormat.OPAQUE; }
    }

    /** Pega (ou cria) o fundo de duas cores da janela. */
    static DuasCores fundo(Window w) {
        View decor = w.getDecorView();
        Drawable d = decor.getBackground();
        if (d instanceof DuasCores) return (DuasCores) d;
        DuasCores novo = new DuasCores(decor);
        decor.setBackground(novo);
        return novo;
    }

    static int lerCor(String txt, int reserva) {
        try { return Color.parseColor(txt); } catch (Exception e) { return reserva; }
    }

    /** Ícones claros/escuros das duas barras. */
    static void icones(Window w, boolean claroCima, boolean claroBaixo) {
        WindowInsetsControllerCompat ic = WindowCompat.getInsetsController(w, w.getDecorView());
        ic.setAppearanceLightStatusBars(claroCima);
        ic.setAppearanceLightNavigationBars(claroBaixo);
    }

    // Cor pedida pelo site enquanto a abertura (Abertura.java) está na tela: aplicada quando ela termina.
    private static String gCima, gBaixo;
    private static boolean gClaroCima, gClaroBaixo;

    static void aplicar(Window w, String cima, String baixo, boolean claroCima, boolean claroBaixo) {
        DuasCores f = fundo(w);
        f.cima = lerCor(cima, Color.BLACK);
        f.baixo = lerCor(baixo, f.cima);
        f.invalidateSelf();
        w.getDecorView().invalidate();
        icones(w, claroCima, claroBaixo);
    }

    /** Chamado pela abertura ao sair: põe as barras na cor que o site pediu (ou na do tema do celular). */
    static void aplicarGuardado(android.app.Activity act) {
        if (gCima != null) { aplicar(act.getWindow(), gCima, gBaixo, gClaroCima, gClaroBaixo); return; }
        boolean escuro = Abertura.temaEscuro(act);
        String cor = escuro ? "#000000" : "#ffffff";
        aplicar(act.getWindow(), cor, cor, !escuro, !escuro);
    }

    @PluginMethod
    public void cor(PluginCall call) {
        final String cima = call.getString("cima", "#000000");
        final String baixo = call.getString("baixo", cima);
        final boolean claroCima = Boolean.TRUE.equals(call.getBoolean("claroCima", false));
        final boolean claroBaixo = Boolean.TRUE.equals(call.getBoolean("claroBaixo", claroCima));
        getActivity().runOnUiThread(() -> {
            gCima = cima; gBaixo = baixo; gClaroCima = claroCima; gClaroBaixo = claroBaixo;
            if (!Abertura.ativa) aplicar(getActivity().getWindow(), cima, baixo, claroCima, claroBaixo);
            call.resolve();
        });
    }
}
