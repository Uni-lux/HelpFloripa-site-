package br.com.helpfloripa.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Páginas da rede desenhadas pelo app (25/12/2026; o Perfil e as Configurações) ↔ página (telas-nativas.js, na casca). Como no Mensagens, a tela mora DENTRO
 * da MainActivity, por cima da página e acima da barra de baixo, e quem decide quando ela aparece é a página:
 *   preparar({uid, escuro, base, tela}) → monta a tela com a última cópia guardada (copia: true) ou vazia
 *   (o Perfil abre pela última cópia; cada tela nova nasce quando chega o primeiro desenho dela)
 *   receber({m})                        → desenho, menu, pergunta, aviso, rolar... (tela-nativa.js)
 *   mostrar({tela, base}) / esconder() / desligar()
 * Da tela para a página: window.__hfTelasApp({acao, ...}). No deslize a página move a tela por HFNativo.telaLado.
 */
@CapacitorPlugin(name = "TelasNativas")
public class TelasPlugin extends Plugin implements TelaRetrato.Acoes {
    private static TelasPlugin atual;
    private static final ExecutorService DISCO = Executors.newSingleThreadExecutor();
    private static volatile int geracao;
    private static final String PERFIL = "perfil", DIARIO = "diario";
    private final java.util.Map<String, TelaRetrato> telas = new java.util.HashMap<>(); private TelaRetrato tela; /* a que aparece */ private MsgVisual visual; private MsgAvisos avisos; private MsgGaveta menu, pergunta; private String uid = ""; private boolean visivel;

    @Override public void load() { atual = this; }
    private void ui(Runnable r) { if (getActivity() != null) getActivity().runOnUiThread(r); }

    @PluginMethod public void preparar(PluginCall call) {
        String pedida = call.getString("tela", PERFIL), nome = PERFIL.equals(pedida) || DIARIO.equals(pedida) ? pedida : PERFIL; String u = call.getString("uid", ""); if (u == null || !u.matches("[A-Za-z0-9_-]{1,128}")) { call.reject("conta"); return; }
        boolean escuro = Boolean.TRUE.equals(call.getBoolean("escuro", false)); double base = call.getDouble("base", 0d); Context c = getContext().getApplicationContext(); int ger = geracao;
        DISCO.execute(() -> {
            JSONObject o = null; try { File f = arquivo(c, nome, u, escuro); if (f.length() > 0 && f.length() < 6 << 20) o = new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8)); } catch (Exception | OutOfMemoryError ignored) {}
            JSONObject copia = o;
            ui(() -> {
                if (ger != geracao) { call.reject("saiu"); return; }
                if (!uid.isEmpty() && !uid.equals(u)) desmontar();
                if (avisos == null) { uid = u; visual = new MsgVisual(getActivity(), escuro); ViewGroup raiz = getActivity().findViewById(android.R.id.content); avisos = new MsgAvisos(visual, raiz, () -> pagina(o("acao", "aviso"))); }
                altura = base; TelaRetrato p = de(nome);
                // A cópia só serve na mesma largura (celular deitado, tela dividida: espera a página).
                float larg = getBridge().getWebView().getWidth() / getActivity().getResources().getDisplayMetrics().density;
                if (p.vazia() && copia != null && Math.abs(copia.optDouble("w") - larg) < 1.5) p.receber(copia);
                call.resolve(new JSObject().put("ok", true).put("copia", !p.vazia()).put("v", 4)); // 4 = a lista anda entre as abas de cima e o baralho segue o dedo; 3 = a tela fica parada por trás das janelas da página (vidro); 2 = rolagem avisada, dois toques, uma foto por vez, vídeo e o de cima que some (Diário)
            });
        });
    }
    private double altura;
    /** A tela com este nome (nasce escondida, por baixo dos avisos). */
    private TelaRetrato de(String nome) {
        TelaRetrato x = telas.get(nome); if (x != null) return x;
        x = new TelaRetrato(getActivity(), this); x.setVisibility(View.GONE); ViewGroup raiz = getActivity().findViewById(android.R.id.content); raiz.addView(x, new FrameLayout.LayoutParams(-1, -1)); avisos.porCima(); telas.put(nome, x); margem(x, altura); return x;
    }
    @PluginMethod public void receber(PluginCall call) {
        JSONObject m = call.getObject("m"); call.resolve();
        ui(() -> {
            if (m == null || avisos == null) return;
            if (m.has("aviso")) { avisos.aviso(m.optString("aviso"), m.optString("b")); return; }
            if (m.has("abrir")) { abrir(m.optString("abrir")); return; }
            if (m.has("menu")) { abrirMenu(m); return; }
            if (m.has("perg")) { int id = m.optInt("perg"); pergunta = MsgMenu.perguntar(getActivity(), visual, m, v -> { gesto(); pagina(o("acao", "resposta", "id", id, "v", Boolean.TRUE.equals(v))); }); return; }
            if (m.has("escuro") && m.optBoolean("escuro") != visual.escuro) { visual = new MsgVisual(getActivity(), m.optBoolean("escuro")); }
            String nome = m.optString("tela"); if (!nome.matches("[a-z]{1,20}")) return; de(nome).receber(m); if ((nome.equals(PERFIL) || nome.equals(DIARIO)) && (m.has("b") || m.has("ordem") || m.has("topo"))) guardar(nome);
        });
    }
    private void abrirMenu(JSONObject m) {
        if (!visivel) return; if (menu != null) menu.fechar();
        JSONObject ic = m.optJSONObject("ic"); if (ic != null) for (java.util.Iterator<String> i = ic.keys(); i.hasNext(); ) { String k = i.next(); JSONArray a = ic.optJSONArray(k); if (a != null) IconeMsg.guardar("p:" + k, a.optJSONArray(2)); }
        JSONArray s = m.optJSONArray("s"); for (int i = 0; s != null && i < s.length(); i++) { JSONArray l = s.optJSONObject(i).optJSONArray("l"); for (int j = 0; l != null && j < l.length(); j++) { JSONObject x = l.optJSONObject(j); try { if (!x.optString("i").isEmpty()) x.put("i", "p:" + x.optString("i")); } catch (org.json.JSONException ignored) {} } }
        int id = m.optInt("menu"); menu = new MsgGaveta(getActivity(), visual, m.optString("t")); MsgMenu.encher(menu, visual, m, v -> { menu = null; gesto(); pagina(o("acao", "menu", "id", id, "n", v)); }); menu.abrir();
    }
    @PluginMethod public void mostrar(PluginCall call) {
        double base = call.getDouble("base", 0d); String nome = call.getString("tela", PERFIL);
        ui(() -> {
            TelaRetrato x = telas.get(nome); if (x == null || x.vazia()) { call.reject("sem tela"); return; }
            altura = base; margem(x, base); if (tela != x) { fecharJanelas(); if (tela != null) tela.setVisibility(View.GONE); } tela = x;
            visivel = true; avisos.noAr(true); x.setTranslationX(0); x.transparente(false); x.setVisibility(View.VISIBLE); atras(false); fundoDaPagina(true); call.resolve();
        });
    }
    /** No dedo para o lado (abas de cima, Flash) quem se mexe é a página, igual por baixo. */
    @PluginMethod public void transparente(PluginCall call) { boolean s = Boolean.TRUE.equals(call.getBoolean("sim", false)); ui(() -> { if (tela != null) tela.transparente(s); }); call.resolve(); }
    /**
     * Uma janela abriu na página (comentários, duo, publicar...): em vez de a tela sair e a página aparecer no lugar (as letras das duas não são iguais ponto
     * a ponto e dava para ver a troca), a página se desenha transparente, só com a janela, e esta tela passa para trás dela. Os toques vão para a página.
     */
    @PluginMethod public void vidro(PluginCall call) {
        boolean sim = Boolean.TRUE.equals(call.getBoolean("sim", false));
        ui(() -> { if (sim && (tela == null || !visivel)) { call.reject("sem tela"); return; } if (sim) { fecharJanelas(); fundoDaPagina(true); } atras(sim); if (tela != null) tela.parada(sim); call.resolve(); });
    }
    private void atras(boolean sim) { for (TelaRetrato x : telas.values()) x.setTranslationZ(sim && x == tela ? -1 : 0); }
    /** O fundo da página (e dos quadros do Android em volta dela) deixa ver o que está atrás; volta à cor do tema quando a tela sai. */
    private void fundoDaPagina(boolean transparente) {
        WebView w = getBridge().getWebView(); w.setBackgroundColor(transparente || visual == null ? android.graphics.Color.TRANSPARENT : visual.escuro ? 0xff000000 : 0xffffffff);
        ViewGroup raiz = getActivity().findViewById(android.R.id.content); for (android.view.ViewParent p = w.getParent(); p instanceof View && p != raiz; p = p.getParent()) if (((View) p).getBackground() != null) ((View) p).setBackground(null);
    }
    /** O editor do Flash (FlashPlugin) também aparece por trás da página quando ela abre um painel. */
    static void semFundo() { TelasPlugin p = atual; if (p != null) p.fundoDaPagina(true); }
    static void fundoDeVolta() { TelasPlugin p = atual; if (p != null && !p.visivel) p.fundoDaPagina(false); }
    @PluginMethod public void esconder(PluginCall call) { ui(this::sumir); call.resolve(); }
    @PluginMethod public void desligar(PluginCall call) { ui(this::desmontar); call.resolve(); }

    private void margem(TelaRetrato tela, double base) { int m = (int) Math.round(Math.max(0, Math.min(.3, base)) * getBridge().getWebView().getHeight()); FrameLayout.LayoutParams l = (FrameLayout.LayoutParams) tela.getLayoutParams(); if (l.bottomMargin != m) { l.bottomMargin = m; tela.setLayoutParams(l); } }
    private void sumir() { if (visivel) fundoDaPagina(false); visivel = false; atras(false); if (tela != null) tela.parada(false); if (avisos != null) avisos.noAr(false); fecharJanelas(); for (TelaRetrato x : telas.values()) { x.setVisibility(View.GONE); x.setTranslationX(0); } }
    private void fecharJanelas() { if (menu != null) menu.fechar(); if (pergunta != null) pergunta.fechar(); menu = pergunta = null; }
    private void desmontar() { sumir(); for (TelaRetrato x : telas.values()) { for (Runnable r : gravas.values()) x.removeCallbacks(r); if (x.getParent() != null) ((ViewGroup) x.getParent()).removeView(x); } telas.clear(); if (avisos != null) avisos.tirar(); tela = null; avisos = null; uid = ""; }

    // ---------- cópia no aparelho ----------
    private static File pasta(Context c) { return new File(c.getCacheDir(), "telas"); }
    private static File arquivo(Context c, String nome, String u, boolean escuro) { return new File(pasta(c), nome + "-" + FotosLista.chave(u) + (escuro ? "-e" : "-c") + ".json"); }
    private void gravar(String nome) {
        TelaRetrato p = telas.get(nome); if (p == null || p.vazia()) return; JSONObject x = p.copia(); if (x == null) return; Context c = getContext().getApplicationContext(); File f = arquivo(c, nome, uid, !p.claro()); int ger = geracao; String s = x.toString();
        DISCO.execute(() -> { if (ger != geracao) return; try { pasta(c).mkdirs(); File t = new File(pasta(c), f.getName() + ".tmp"); Files.write(t.toPath(), s.getBytes(StandardCharsets.UTF_8)); if (!t.renameTo(f)) t.delete(); } catch (Exception | OutOfMemoryError ignored) {} });
    }
    private final java.util.Map<String, Runnable> gravas = new java.util.HashMap<>();
    private void guardar(String nome) { TelaRetrato p = de(nome); Runnable r = gravas.get(nome); if (r == null) gravas.put(nome, r = () -> gravar(nome)); p.removeCallbacks(r); p.postDelayed(r, 2500); }

    // ---------- da MainActivity ----------
    static void paginaNova() { TelasPlugin p = atual; if (p != null) p.sumir(); }
    static void lado(String nome, float f) {
        TelasPlugin p = atual; if (p != null) p.ui(() -> { TelaRetrato x = p.telas.get(nome); if (x == null || x.vazia() || Math.abs(f) > 1) return; if (p.tela != x) { if (p.tela != null) p.tela.setVisibility(View.GONE); p.tela = x; } if (x.getVisibility() != View.VISIBLE) x.setVisibility(View.VISIBLE); x.setTranslationX(f * ((View) x.getParent()).getWidth()); });
    }
    static void sair(Context c) { geracao++; TelasPlugin p = atual; if (p != null) p.ui(p::desmontar); DISCO.execute(() -> { File[] fs = pasta(c).listFiles(); if (fs != null) for (File x : fs) x.delete(); }); }
    @Override protected void handleOnDestroy() { if (atual == this) atual = null; desmontar(); }

    // ---------- da tela para a página ----------
    /**
     * Um toque de verdade na página, num ponto sem efeito (com a tela do app por cima ela não recebe toques: rede.css, html.app-cobre): sem ele o
     * navegador não deixa a página abrir a galeria nem tocar som por causa de um toque que foi dado no app.
     */
    private void gesto() {
        WebView w = getBridge().getWebView(); long t = SystemClock.uptimeMillis(); float x = w.getWidth() / 2f, y = w.getHeight() / 2f;
        for (int a : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) { MotionEvent e = MotionEvent.obtain(t, t + (a == MotionEvent.ACTION_UP ? 30 : 0), a, x, y, 0); e.setSource(InputDevice.SOURCE_TOUCHSCREEN); w.dispatchTouchEvent(e); e.recycle(); }
    }
    private void abrir(String u) { Uri x = Uri.parse(u); String e = x.getScheme() == null ? "" : x.getScheme(); if (!e.matches("https?|tel|mailto")) return; try { getActivity().startActivity(new Intent(Intent.ACTION_VIEW, x)); } catch (RuntimeException q) { avisos.aviso("Nenhum aplicativo abre este link.", ""); } }
    private void pagina(JSONObject o) { getBridge().getWebView().evaluateJavascript("window.__hfTelasApp&&window.__hfTelasApp(" + o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ")", null); }
    private static JSONObject o(Object... kv) { JSONObject o = new JSONObject(); try { for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception ignored) {} return o; }
    @Override public void botao(String acao, String b, int n, String nome, double y) { botaoEm(acao, b, n, nome, y, null); }
    @Override public void botaoEm(String acao, String b, int n, String nome, double y, float[] q) { gesto(); if (q == null) pagina(o("acao", acao, "b", b, "n", n, "nome", nome, "y", y)); else pagina(o("acao", acao, "b", b, "n", n, "nome", nome, "y", y, "fx", q[0], "fy", q[1])); }
    @Override public void puxar() { pagina(o("acao", "puxar")); }
    @Override public void rolou(double y) { pagina(o("acao", "rolou", "y", y)); }
    @Override public void duplo(String b, int n) { pagina(o("acao", "duplo", "b", b, "n", n)); }
    @Override public void trilho(String b, int n, float x) { pagina(o("acao", "trilho", "b", b, "n", n, "x", (double) x)); }
    @Override public void baralho(String b, int n, int topo) { pagina(o("acao", "monte", "b", b, "n", n, "topo", topo)); }
    @Override public void aba(int lado, double y) { pagina(o("acao", "aba", "lado", lado > 0 ? "dir" : "esq", "y", y)); }
    @Override public void arrastoComecou(int lado) { pagina(o("acao", "arrastoComecou", "lado", lado > 0 ? "dir" : "esq", "y", tela == null ? 0 : tela.rolagem())); }
    @Override public void arrasto(float dx) { pagina(o("acao", "arrasto", "p", dx / (double) Math.max(1, tela.getWidth()))); }
    @Override public void arrastoFim(boolean vai, float v) { pagina(o("acao", "arrastoFim", "vai", vai, "v", (double) v / getActivity().getResources().getDisplayMetrics().density)); }
}
