package br.com.helpfloripa.app;

import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/**
 * Mensagens nativo (23/12/2026) ↔ página (msgs-nativa.js, na casca da rede). A tela (MsgLista) mora DENTRO da MainActivity, por cima
 * da página e acima da barra de baixo; quem decide quando ela aparece é a página:
 *   preparar({uid, escuro, base, pagina}) → monta a tela (recusa "conta" se o Firebase do app não está na mesma conta)
 *   estado({pagina})                → o que só a página sabe (rascunhos, Notas, suporte, etiquetas...)
 *   mostrar({base}) / esconder()    → base = altura da barra de baixo, em fração da altura da página
 *   filtrar({filtro}), topo()
 * Da tela para a página: window.__hfMsgNativa({acao, ...}). No deslize, a página move a tela por HFNativo.msgLado (quadro a quadro).
 */
@CapacitorPlugin(name = "MensagensNativas")
public class MensagensPlugin extends Plugin implements MsgLista.Acoes {
    private static MensagensPlugin atual;
    private MsgLista tela;
    private MsgDados dados;
    private boolean visivel, escuro, noAr = true;

    @Override public void load() { atual = this; }
    private void ui(Runnable r) { if (getActivity() != null) getActivity().runOnUiThread(r); }

    @PluginMethod public void preparar(PluginCall call) {
        String uid = call.getString("uid", "");
        if (uid == null || uid.isEmpty() || !LigacaoNativa.pronto(getContext(), uid)) { call.reject("conta"); return; }
        boolean e = Boolean.TRUE.equals(call.getBoolean("escuro", false)); JSONObject p = call.getObject("pagina");
        double base = call.getDouble("base", 0d);
        ui(() -> {
            try {
                if (tela != null && (escuro != e || !dados.uid.equals(uid))) desmontar(!dados.uid.equals(uid));
                if (dados == null) dados = new MsgDados(getContext(), uid, () -> { if (tela != null && tela.getVisibility() == View.VISIBLE) tela.pintar(); });
                if (p != null) dados.deixar(p);
                if (tela == null) {
                    escuro = e;
                    tela = new MsgLista(getActivity(), new MsgVisual(getActivity(), e), dados, this);
                    tela.setVisibility(View.GONE);
                    ((ViewGroup) getActivity().findViewById(android.R.id.content)).addView(tela, new FrameLayout.LayoutParams(-1, -1, Gravity.TOP));
                    margem(base); // o 1º deslize já mostra a tela, antes do "mostrar"
                    if (visivel) aparecer();
                }
                if (noAr) dados.ligar();
                call.resolve(new JSObject().put("ok", true));
            } catch (Exception x) { call.reject("falhou", x); }
        });
    }
    @PluginMethod public void estado(PluginCall call) { JSONObject p = call.getObject("pagina"); ui(() -> { if (dados != null) dados.deixar(p); }); call.resolve(); }
    @PluginMethod public void mostrar(PluginCall call) {
        double base = call.getDouble("base", 0d);
        ui(() -> {
            if (tela == null) { call.reject("sem tela"); return; }
            margem(base);
            boolean antes = visivel; visivel = true;
            aparecer();
            if (!antes) tela.apareceu();
            call.resolve();
        });
    }
    @PluginMethod public void esconder(PluginCall call) { ui(this::sumir); call.resolve(); }
    @PluginMethod public void filtrar(PluginCall call) { String f = call.getString("filtro", ""); ui(() -> { if (tela != null) tela.filtrar(f); }); call.resolve(); }
    @PluginMethod public void topo(PluginCall call) { ui(() -> { if (tela != null) tela.aoTopo(); }); call.resolve(); }
    @PluginMethod public void desligar(PluginCall call) { ui(() -> { visivel = false; desmontar(true); }); call.resolve(); }

    private void margem(double base) {
        WebView w = getBridge().getWebView();
        int m = (int) Math.round(Math.max(0, Math.min(.3, base)) * w.getHeight());
        FrameLayout.LayoutParams l = (FrameLayout.LayoutParams) tela.getLayoutParams();
        if (l.bottomMargin != m) { l.bottomMargin = m; tela.setLayoutParams(l); }
    }
    private void aparecer() { tela.setTranslationX(0); tela.setVisibility(View.VISIBLE); tela.pintar(); }
    private void sumir() {
        if (!visivel && (tela == null || tela.getVisibility() != View.VISIBLE)) return;
        visivel = false;
        if (tela != null) { tela.setVisibility(View.GONE); tela.setTranslationX(0); tela.sumiu(); }
    }
    private void desmontar(boolean tambemDados) {
        if (tela != null && tela.getParent() instanceof ViewGroup) ((ViewGroup) tela.getParent()).removeView(tela);
        tela = null;
        if (tambemDados && dados != null) { dados.acabar(); dados = null; }
    }

    // ---------- da MainActivity ----------
    /** Botão "voltar" do celular. */
    static boolean voltar() { MensagensPlugin p = atual; return p != null && p.visivel && p.tela != null && p.tela.voltar(); }
    /** Página nova carregando (saiu da rede, recarregou): a tela some; a rede a chama de novo quando estiver pronta. */
    static void paginaNova() { MensagensPlugin p = atual; if (p != null) p.sumir(); }
    /** App na frente / atrás: não fica ouvindo o banco à toa. */
    static void frente(boolean sim) {
        MensagensPlugin p = atual; if (p == null) return;
        p.noAr = sim;
        if (p.dados == null) return;
        if (!sim) p.dados.parar(); else { p.dados.ligar(); if (p.visivel && p.tela != null) p.tela.apareceu(); }
    }
    /** Posição da tela no deslize entre as abas: -1 (toda à esquerda) … 0 (no lugar) … 1. */
    static void lado(float f) {
        MensagensPlugin p = atual;
        if (p == null || p.tela == null) return;
        p.ui(() -> {
            if (p.tela == null) return;
            if (Math.abs(f) > 1) return;
            if (p.tela.getVisibility() != View.VISIBLE) { p.tela.setVisibility(View.VISIBLE); p.tela.pintar(); }
            p.tela.setTranslationX(f * ((View) p.tela.getParent()).getWidth());
        });
    }
    static void sair(android.content.Context c) {
        MensagensPlugin p = atual;
        if (p != null) p.ui(() -> { p.visivel = false; p.desmontar(true); });
        MsgDados.esquecer(c);
    }
    @Override protected void handleOnDestroy() { if (atual == this) atual = null; desmontar(true); }

    // ---------- da tela para a página ----------
    private void pagina(JSONObject o) {
        WebView w = getBridge().getWebView();
        // Texto do JSON seguro dentro do código (nomes e ids vêm do banco).
        String j = o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
        w.evaluateJavascript("window.__hfMsgNativa&&window.__hfMsgNativa(" + j + ")", null);
    }
    private static JSONObject o(Object... kv) { JSONObject o = new JSONObject(); try { for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception ignored) {} return o; }
    @Override public void conversa(String id) { pagina(o("acao", "conversa", "conversa", id)); }
    @Override public void nova() { pagina(o("acao", "nova")); }
    @Override public void configuracoes() { pagina(o("acao", "config")); }
    @Override public void suporte() { pagina(o("acao", "suporte")); }
    @Override public void notas() { pagina(o("acao", "notas")); }
    @Override public void tirarNotas() { pagina(o("acao", "tirarNotas")); }
    @Override public void ligar(String conv, String outro, String nome, String foto, boolean video) {
        // Direto pelo app (sem passar pela conversa); sem permissão ou com outra ligação, a página cuida e explica.
        LigacaoNativa l = null;
        try { l = LigacaoNativa.ligarSemPagina(getActivity(), outro, conv, nome, foto, video); } catch (Exception ignored) {}
        if (l == null) pagina(o("acao", "ligar", "conversa", conv, "modo", video ? "video" : "audio"));
    }
    @Override public boolean arrastoComecou(int lado) { pagina(o("acao", "arrastoComecou", "lado", lado > 0 ? "dir" : "esq")); return true; }
    @Override public void arrasto(float dx) { pagina(o("acao", "arrasto", "p", dx / (double) Math.max(1, tela.getWidth()))); }
    @Override public void arrastoFim(boolean vai, float v) { pagina(o("acao", "arrastoFim", "vai", vai, "v", (double) v / getActivity().getResources().getDisplayMetrics().density)); }
}
