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
 *   conversa({m})                   → a conversa aberta na página (conversa-nativa.js); mostrar({conversa: ID}) = ela no lugar da lista
 *   midia({tipo})                   → galeria, câmera ou arquivos do app; devolve o id do que foi copiado (Recebido.java)
 *   filtrar({filtro}), topo()
 * Da tela para a página: window.__hfMsgNativa({acao, ...}). No deslize, a página move a tela por HFNativo.msgLado (quadro a quadro).
 */
@CapacitorPlugin(name = "MensagensNativas")
public class MensagensPlugin extends Plugin implements MsgLista.Acoes {
    private static MensagensPlugin atual;
    private MsgLista tela;
    private MsgDados dados;
    private boolean visivel, escuro, noAr = true;
    private MsgConversa conversa; private MsgVisual visual; private boolean naConversa, pelaLista, pronta; private MsgAvisos avisos;
    private MsgGaveta menu, pergunta; private int menuId;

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
                if (dados == null) dados = new MsgDados(getContext(), uid, () -> { if (tela != null && tela.getVisibility() == View.VISIBLE) { tela.pintar(); if (!naConversa) adiantar(); } });
                if (p != null) dados.deixar(p);
                if (tela == null) {
                    escuro = e;
                    visual = new MsgVisual(getActivity(), e);
                    tela = new MsgLista(getActivity(), visual, dados, this);
                    tela.setVisibility(View.GONE);
                    ((ViewGroup) getActivity().findViewById(android.R.id.content)).addView(tela, new FrameLayout.LayoutParams(-1, -1, Gravity.TOP));
                    conversa = new MsgConversa(getActivity(), visual, saida); conversa.setVisibility(View.GONE);
                    ViewGroup raiz = getActivity().findViewById(android.R.id.content); raiz.addView(conversa, new FrameLayout.LayoutParams(-1, -1));
                    avisos = new MsgAvisos(visual, raiz, () -> pagina(o("acao", "naConversa", "c", o("acao", "avisoToque"))));
                    margem(base); // o 1º deslize já mostra a tela, antes do "mostrar"
                    if (visivel) aparecer();
                }
                if (noAr) dados.ligar();
                pronta = true;
                call.resolve(new JSObject().put("ok", true).put("conversa", true));
            } catch (Exception x) { call.reject("falhou", x); }
        });
    }
    @PluginMethod public void estado(PluginCall call) { JSONObject p = call.getObject("pagina"); ui(() -> { if (dados != null) dados.deixar(p); }); call.resolve(); }
    @PluginMethod public void mostrar(PluginCall call) {
        double base = call.getDouble("base", 0d); String id = call.getString("conversa", ""); String conv = id == null ? "" : id;
        ui(() -> {
            if (tela == null) { call.reject("sem tela"); return; }
            boolean antes = visivel; visivel = true; avisos.noAr(true);
            if (conv.isEmpty()) {
                margem(base); boolean era = naConversa; naConversa = pelaLista = false; if (era || conversa.getVisibility() == View.VISIBLE) fecharConversa();
                aparecer(); if (!antes) tela.apareceu();
            } else abrirConversa(conv, false);
            call.resolve();
        });
    }
    @PluginMethod public void conversa(PluginCall call) { JSONObject m = call.getObject("m"); ui(() -> { if (m != null && conversa != null) receber(m); }); call.resolve(); }
    private void abrirConversa(String id, boolean daLista) {
        MsgDados.Conv c = null; for (MsgDados.Conv x : dados.conversas) if (x.id.equals(id)) c = x;
        MsgDados.Perfil p = c == null ? null : dados.perfil(c.outro);
        conversa.abrir(id, p == null || p.nome.isEmpty() ? "" : MsgTextos.nomeCurto(p.nome), p == null ? "" : p.foto, p != null && p.verificado);
        boolean ja = naConversa && conversa.getVisibility() == View.VISIBLE; naConversa = true; if (daLista) pelaLista = true;
        conversa.animate().cancel(); conversa.setAlpha(1); conversa.setVisibility(View.VISIBLE); conversa.apareceu();
        if (!ja && daLista) {
            // O deslize começa depois do 1º quadro desenhado: junto com a montagem das mensagens, ele saía aos pulos.
            conversa.setTranslationX(tela.getWidth() * .28f); conversa.setAlpha(0);
            conversa.postOnAnimation(() -> conversa.postOnAnimation(() -> { if (!naConversa) return; conversa.animate().translationX(0).alpha(1).setDuration(170).withLayer().withEndAction(this::soConversa); }));
        } else { conversa.setTranslationX(0); soConversa(); }
        dados.lendo(id, (c0, em) -> pagina(o("acao", "naConversa", "c", o("acao", "viu", "conv", c0, "em", em))));
    }
    /** A lista não se redesenha à toa atrás da conversa. */
    private void soConversa() { if (naConversa && tela != null && conversa.getVisibility() == View.VISIBLE) tela.setVisibility(View.INVISIBLE); }
    private void fecharConversa() { if (conversa == null) return; if (dados != null) dados.lendo("", null); conversa.sumiu(); conversa.setVisibility(View.GONE); conversa.setTranslationX(0); fecharJanelas(); }
    private void fecharJanelas() { if (menu != null) menu.fechar(); if (pergunta != null) pergunta.fechar(); menu = pergunta = null; }
    /** O que a página mandou para a conversa, menus e avisos. */
    private void receber(JSONObject m) {
        if (m.has("aviso")) { avisos.aviso(m.optString("aviso"), m.optString("b")); return; }
        if (m.has("copiar")) { ((android.content.ClipboardManager) getContext().getSystemService(android.content.Context.CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("Help Floripa", m.optString("copiar"))); return; }
        if (m.has("abrir")) { saida.abrir(m.optString("abrir")); return; }
        if (m.has("menu")) {
            int id = m.optInt("menu"); MsgMenu.Resp r = v -> { menu = null; pagina(o("acao", "naConversa", "c", v instanceof String ? o("acao", "menu", "id", id, "re", v) : o("acao", "menu", "id", id, "n", v))); };
            if (menu != null && menuId == id) { if (menu.aberta()) MsgMenu.encher(menu, visual, m, r); return; }
            if (menu != null) menu.fechar(); if (!naConversa) return;
            conversa.recolher(); menuId = id; menu = new MsgGaveta(getActivity(), visual, m.optString("t")); MsgMenu.encher(menu, visual, m, r); menu.abrir(); return;
        }
        if (m.has("perg")) { int id = m.optInt("perg"); pergunta = MsgMenu.perguntar(getActivity(), visual, m, v -> pagina(o("acao", "naConversa", "c", o("acao", "resposta", "id", id, "v", v == null ? JSONObject.NULL : v)))); return; }
        if (m.has("emo") || m.has("emoB") || m.has("emoT") || m.has("figs") || m.has("figU")) { conversa.receberEmojis(m); return; }
        conversa.receber(m);
    }
    private final MsgConversa.Saida saida = new MsgConversa.Saida() {
        /** Direto pelo app, sem esperar a página (que também abria a tela com atraso). */
        @Override public boolean ligar(String conv, boolean video) {
            MsgDados.Conv c = null; for (MsgDados.Conv x : dados.conversas) if (x.id.equals(conv)) c = x;
            if (c == null || dados.bloqueado(c.outro)) return false; MsgDados.Perfil p = dados.perfil(c.outro);
            try { return LigacaoNativa.ligarSemPagina(getActivity(), c.outro, conv, p.nome, p.foto, video) != null; } catch (Exception e) { return false; }
        }
        @Override public void seguro(boolean sim) { TelaSeguraPlugin.pedir(getActivity(), "conversa", sim); }
        @Override public void pagina(JSONObject o) { MensagensPlugin.this.pagina(o("acao", "naConversa", "c", o)); }
        @Override public void voltar() { if (!voltarDaConversa()) pagina(o("acao", "voltar", "conv", conversa.conversa())); }
        @Override public void aviso(String t) { avisos.aviso(t, ""); }
        @Override public void abrir(String u) {
            android.net.Uri x = android.net.Uri.parse(u); String e = x.getScheme() == null ? "" : x.getScheme(); if (!e.equals("https") && !e.equals("http") && !e.equals("tel") && !e.equals("mailto")) return;
            try { getActivity().startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, x)); } catch (RuntimeException q) { aviso("Nenhum aplicativo abre este link."); }
        }
        @Override public void baixar(String u) { MsgMidia.arquivo(getContext(), u, f -> { if (f == null) aviso("Não deu para baixar. Confira a internet."); else MsgBaixar.guardar(getContext(), f, ok -> aviso(ok ? "Guardada em Galeria › Help Floripa" : "Não deu para guardar neste celular.")); }); }
    };
    /** Voltar da conversa aberta pela lista: a lista já está pronta embaixo, aparece na hora; a página fecha a dela em seguida. */
    private boolean voltarDaConversa() {
        if (!naConversa || !pelaLista) return false; String c = conversa.conversa(); naConversa = pelaLista = false; dados.lendo("", null);
        pagina(o("acao", "naConversa", "lista", true, "c", o("acao", "voltar", "conv", c)));
        aparecer(); conversa.sumiu(); fecharJanelas(); conversa.animate().translationX(conversa.getWidth() * .3f).alpha(0).setDuration(140).withLayer().withEndAction(() -> { if (!naConversa) { conversa.setVisibility(View.GONE); conversa.setTranslationX(0); conversa.setAlpha(1); } }); return true;
    }

    // ---------- galeria, câmera e arquivos ----------
    @PluginMethod public void midia(PluginCall call) { String t = call.getString("tipo", "galeria"); ui(() -> { if (!abrirMidia(call, t, false)) call.reject("nao abriu"); }); }
    private boolean abrirMidia(PluginCall call, String t, boolean sistema) {
        android.content.Context c = getContext(); int tipo = Boolean.TRUE.equals(call.getBoolean("video", false)) ? EscolhaMidia.FOTOS_E_VIDEOS : EscolhaMidia.FOTOS; android.content.Intent i;
        boolean gal = GaleriaActivity.existe(c) && (GaleriaActivity.acesso(c, tipo) > 0 || !GaleriaActivity.recusou(c));
        if ("arquivo".equals(t)) i = new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT).addCategory(android.content.Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(android.content.Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "text/plain", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.openxmlformats-officedocument.presentationml.presentation"}).putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE, true);
        else if ("camera".equals(t) && !sistema && c.getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_CAMERA_ANY)) i = new android.content.Intent(c, CameraActivity.class).putExtra(CameraActivity.TIPO, tipo).putExtra(CameraActivity.MB, 195).putExtra(CameraActivity.GALERIA, gal);
        else if (gal && !sistema) i = new android.content.Intent(c, GaleriaActivity.class).putExtra(GaleriaActivity.TIPO, tipo).putExtra(GaleriaActivity.QUANTAS, 10);
        else i = new android.content.Intent(android.content.Intent.ACTION_GET_CONTENT).addCategory(android.content.Intent.CATEGORY_OPENABLE).setType(tipo == EscolhaMidia.FOTOS ? "image/*" : "*/*").putExtra(android.content.Intent.EXTRA_MIME_TYPES, tipo == EscolhaMidia.FOTOS ? new String[]{"image/*"} : new String[]{"image/*", "video/*"}).putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(call, i.addFlags(android.content.Intent.FLAG_ACTIVITY_NO_USER_ACTION), "midiaVoltou"); return true; } catch (RuntimeException e) { return false; }
    }
    @com.getcapacitor.annotation.ActivityCallback private void midiaVoltou(PluginCall call, androidx.activity.result.ActivityResult r) {
        if (call == null) return; int cod = r.getResultCode(); android.content.Intent d = r.getData();
        if (cod == GaleriaActivity.PELA_CAMERA && abrirMidia(call, "camera", false)) return;
        if (cod == CameraActivity.PELA_GALERIA && abrirMidia(call, "galeria", false)) return;
        if ((cod == GaleriaActivity.PELO_SISTEMA || cod == GaleriaActivity.PELA_CAMERA || cod == CameraActivity.PELA_GALERIA) && abrirMidia(call, "galeria", true)) return;
        java.util.ArrayList<android.net.Uri> l = new java.util.ArrayList<>();
        if (cod == android.app.Activity.RESULT_OK && d != null) { java.util.ArrayList<android.net.Uri> n = d.getParcelableArrayListExtra(GaleriaActivity.URIS); if (n != null) l.addAll(n); else if (d.getClipData() != null) for (int i = 0; i < d.getClipData().getItemCount(); i++) l.add(d.getClipData().getItemAt(i).getUri()); else if (d.getData() != null) l.add(d.getData()); }
        android.content.Context c = getContext().getApplicationContext();
        if (l.isEmpty()) { call.resolve(new JSObject().put("cancelado", true)); getBridge().releaseCall(call); return; }
        new Thread(() -> { try { Recebido.Resultado x = Recebido.copiarNossos(c, l); if (x.vazio()) call.reject(x.foraTamanho > 0 ? "tamanho" : "leitura"); else call.resolve(new JSObject().put("id", x.id)); } catch (RuntimeException | OutOfMemoryError e) { call.reject("leitura"); } getBridge().releaseCall(call); }).start();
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
    private void aparecer() { tela.setTranslationX(0); tela.setVisibility(View.VISIBLE); tela.pintar(); adiantar(); }
    private void adiantar() { if (dados == null) return; java.util.List<String> l = new java.util.ArrayList<>(); for (MsgDados.Conv c : dados.conversas) { if (l.size() == 14) break; if (!c.oculta() && !c.arquivada()) l.add(c.id); } MsgConversa.adiantar(getContext(), l); }
    private void sumir() {
        if (!visivel && (tela == null || tela.getVisibility() != View.VISIBLE)) return;
        visivel = false; if (avisos != null) avisos.noAr(false); if (naConversa) { naConversa = false; fecharConversa(); }
        if (tela != null) { tela.setVisibility(View.GONE); tela.setTranslationX(0); tela.sumiu(); }
    }
    private void desmontar(boolean tambemDados) {
        if (tela != null && tela.getParent() instanceof ViewGroup) ((ViewGroup) tela.getParent()).removeView(tela);
        if (conversa != null) { conversa.sumiu(); fecharJanelas(); if (conversa.getParent() != null) ((ViewGroup) conversa.getParent()).removeView(conversa); }
        if (avisos != null) avisos.tirar();
        tela = null; conversa = null; avisos = null; naConversa = pelaLista = false;
        if (tambemDados && dados != null) { dados.acabar(); dados = null; }
    }

    // ---------- da MainActivity ----------
    /** Botão "voltar" do celular. */
    static boolean voltar() { MensagensPlugin p = atual; if (p == null || !p.visivel || p.tela == null) return false; if (p.naConversa) return p.conversa.voltar() || p.voltarDaConversa(); return p.tela.voltar(); }
    /** Página nova carregando (saiu da rede, recarregou): a tela some; a rede a chama de novo quando estiver pronta. */
    static void paginaNova() { MensagensPlugin p = atual; if (p != null) { p.pronta = false; p.sumir(); } }
    /** Abre uma conversa sem recarregar a página (botão da ligação, notificação de envio): a do app aparece já e a página vai atrás. false = não deu. */
    static boolean abrirDireto(String conv) {
        MensagensPlugin p = atual; if (p == null || !p.pronta || p.tela == null || p.dados == null || !Pessoas.conversaOk(conv)) return false;
        p.ui(() -> { if (p.tela == null) return; if (p.visivel) p.abrirConversa(conv, true); p.pagina(o("acao", "conversa", "conversa", conv, "jaAberta", p.visivel, "deFora", true)); }); return true;
    }
    /** App na frente / atrás: não fica ouvindo o banco à toa. */
    static void frente(boolean sim) {
        MensagensPlugin p = atual; if (p == null) return;
        p.noAr = sim; if (p.dados != null) p.dados.frente(sim);
        if (p.dados == null) return;
        if (!sim) { p.dados.parar(); if (p.conversa != null) p.conversa.guardar(); MsgAudio.Toca.parar(p.getContext()); } else { p.dados.ligar(); if (p.visivel && p.tela != null) p.tela.apareceu(); }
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
        TelasPlugin.sair(c); MensagensPlugin p = atual;
        if (p != null) p.ui(() -> { p.visivel = false; p.desmontar(true); });
        MsgDados.esquecer(c); MsgMidia.apagarTudo(c);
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
    @Override public void conversa(String id) { abrirConversa(id, true); pagina(o("acao", "conversa", "conversa", id, "jaAberta", true)); }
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
