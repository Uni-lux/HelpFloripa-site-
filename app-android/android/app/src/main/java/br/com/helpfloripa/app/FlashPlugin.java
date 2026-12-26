package br.com.helpfloripa.app;

import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Editor do Flash do app (26/12/2026) ↔ criador da página (flash-nativo.js). A tela (EditorFlash) mora dentro da MainActivity, por cima da página:
 *   abrir({filtros, letras, cores}) → {ok, v} · receber({m}) → o que mudou · vidro({sim}) → um painel da página abriu: o editor vai para trás dela · fechar()
 * Do editor para a página: window.__hfFlashDoApp({acao, ...}).
 */
@CapacitorPlugin(name = "EditorFlash")
public class FlashPlugin extends Plugin implements EditorFlash.Acoes {
    private static FlashPlugin atual;
    private EditorFlash tela; private boolean vidro;

    @Override public void load() { atual = this; }
    private void ui(Runnable r) { if (getActivity() != null) getActivity().runOnUiThread(r); }

    @PluginMethod public void abrir(PluginCall call) {
        JSONArray cores = call.getArray("cores", new com.getcapacitor.JSArray()), letras = call.getArray("letras", new com.getcapacitor.JSArray()), filtros = call.getArray("filtros", new com.getcapacitor.JSArray());
        // Os filtros do app são os mesmos do site (Filtro.java): se um dia não forem, vale o editor da página.
        boolean iguais = filtros.length() == Filtro.TODOS.length; for (int i = 0; iguais && i < filtros.length(); i++) iguais = Filtro.TODOS[i].nome.equals(filtros.optString(i));
        if (!iguais || letras.length() != EditorFlash.LETRAS || cores.length() == 0) { call.reject("versao"); return; }
        ui(() -> {
            try {
                sumir(); tela = new EditorFlash(getActivity(), this, cores, letras); ViewGroup raiz = getActivity().findViewById(android.R.id.content);
                raiz.addView(tela, new FrameLayout.LayoutParams(-1, -1)); TelasPlugin.semFundo(); call.resolve(new JSObject().put("ok", true).put("v", 1));
            } catch (RuntimeException e) { android.util.Log.w("HFFlash", "abrir", e); sumir(); call.reject("erro"); }
        });
    }
    @PluginMethod public void receber(PluginCall call) { JSONObject m = call.getObject("m"); call.resolve(); ui(() -> { if (tela != null && m != null) tela.receber(m); }); }
    @PluginMethod public void vidro(PluginCall call) {
        boolean sim = Boolean.TRUE.equals(call.getBoolean("sim", false));
        ui(() -> { if (tela == null) { call.reject("fechado"); return; } vidro = sim; if (sim) { tela.largarTeclado(); TelasPlugin.semFundo(); } tela.setTranslationZ(sim ? -1 : 0); tela.parada(sim); if (sim) getBridge().getWebView().requestFocus(); call.resolve(); });
    }
    @PluginMethod public void fechar(PluginCall call) { ui(this::sumir); call.resolve(); }
    private void sumir() { if (tela == null) return; EditorFlash t = tela; tela = null; vidro = false; t.largarTeclado(); t.soltar(); if (t.getParent() != null) ((ViewGroup) t.getParent()).removeView(t); TelasPlugin.fundoDeVolta(); getBridge().getWebView().requestFocus(); }

    // ---------- da MainActivity ----------
    static void paginaNova() { FlashPlugin p = atual; if (p != null) p.ui(p::sumir); }
    /** O voltar do celular com o editor na frente: fecha o que ele abriu (texto, pincel, filtros); senão quem cuida é a página ("Sair do flash?"). */
    static boolean voltar() { FlashPlugin p = atual; return p != null && p.tela != null && !p.vidro && p.tela.voltar(); }
    @Override protected void handleOnDestroy() { if (atual == this) atual = null; sumir(); }

    // ---------- do editor para a página ----------
    /** Um toque de verdade, sem efeito, no meio da página: sem ele o navegador não deixa a página abrir a galeria por causa de um toque dado no app. */
    private void gesto() {
        WebView w = getBridge().getWebView(); long t = SystemClock.uptimeMillis(); float x = w.getWidth() / 2f, y = w.getHeight() / 2f;
        for (int a : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) { MotionEvent e = MotionEvent.obtain(t, t + (a == MotionEvent.ACTION_UP ? 30 : 0), a, x, y, 0); e.setSource(InputDevice.SOURCE_TOUCHSCREEN); w.dispatchTouchEvent(e); e.recycle(); }
    }
    @Override public void manda(JSONObject o, boolean comToque) {
        if (comToque) gesto();
        getBridge().getWebView().evaluateJavascript("window.__hfFlashDoApp&&window.__hfFlashDoApp(" + o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ")", null);
    }
}
