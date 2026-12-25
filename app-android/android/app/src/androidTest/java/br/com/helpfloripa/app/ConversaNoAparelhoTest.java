package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** A conversa do app com o que a página manda de verdade: saida/conversa-modelo*.json (t-conversa-nativa.mjs) em files/ do app. Fotos em files/telas. */
@RunWith(AndroidJUnit4.class)
public class ConversaNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private Context c; private android.app.Activity t; private MsgConversa v; private JSONObject modelo; private final List<JSONObject> pediu = new ArrayList<>();

    @Before public void antes() throws Exception {
        c = ins.getTargetContext(); MsgMidia.apagarTudo(c);
        try (android.os.ParcelFileDescriptor x = ins.getUiAutomation().executeShellCommand("am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS")) {} catch (Exception ignored) {}
        t = ins.startActivitySync(new Intent().setClassName(c, "br.com.helpfloripa.app.TelaTeste").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
    private void montar(boolean claro) throws Exception {
        modelo = new JSONObject(new String(Files.readAllBytes(new File(c.getFilesDir(), claro ? "conversa-modelo-claro.json" : "conversa-modelo.json").toPath()), StandardCharsets.UTF_8));
        ins.runOnMainSync(() -> {
            v = new MsgConversa(t, new MsgVisual(t, !claro), new MsgConversa.Saida() {
                @Override public boolean ligar(String q, boolean video) { return false; } @Override public void seguro(boolean sim) {}
                @Override public void pagina(JSONObject o) { pediu.add(o); if ("arquivo".equals(o.optString("acao"))) try { v.receber(new JSONObject().put("arq", o.optString("m")).put("d", modelo.getJSONObject("arquivos").getString(o.optString("m")))); } catch (Exception ignored) {} }
                @Override public void voltar() { pediu.add(new JSONObject()); } @Override public void aviso(String x) {} @Override public void abrir(String u) { try { pediu.add(new JSONObject().put("acao", "abrir").put("u", u)); } catch (Exception ignored) {} } @Override public void baixar(String u) {}
            });
            t.setContentView(v); v.abrir(modelo.optString("conv"), "Bruno Reparos", "", true);
            JSONArray m = modelo.optJSONArray("m"); for (int i = 0; i < m.length(); i++) v.receber(m.optJSONObject(i));
        });
        esperar(() -> tem("Combinado! Até sexta"), "a conversa aparece no fim"); Thread.sleep(6000);
    }
    private void esperar(java.util.concurrent.Callable<Boolean> f, String o) throws Exception { for (int i = 0; i < 150; i++) { if (f.call()) return; Thread.sleep(200); } foto("falhou"); throw new AssertionError(o + " | na tela: " + textos() + " | pediu: " + pediu); }
    private String textos() { StringBuilder b = new StringBuilder(); ins.runOnMainSync(() -> juntar(v, b)); return b.toString(); }
    private static void juntar(View x, StringBuilder b) { if (!x.isShown()) return; if (x instanceof TextView) b.append(((TextView) x).getText()).append(" ¦ "); else if (x instanceof MsgCartao) b.append(x.getContentDescription()).append(" ¦ "); if (x instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) juntar(((ViewGroup) x).getChildAt(i), b); }
    private boolean tem(String s) { return textos().contains(s); }
    private boolean pediu(String acao, String k, Object val) { for (JSONObject o : new ArrayList<>(pediu)) if (acao.equals(o.optString("acao")) && (k == null || String.valueOf(val).equals(String.valueOf(o.opt(k))))) return true; return false; }
    private View achar(View x, String s) {
        if (!x.isShown()) return null; if (x instanceof ViewGroup) for (int i = ((ViewGroup) x).getChildCount() - 1; i >= 0; i--) { View r = achar(((ViewGroup) x).getChildAt(i), s); if (r != null) return r; }
        return x instanceof TextView && ((TextView) x).getText().toString().startsWith(s) || x.getContentDescription() != null && x.getContentDescription().toString().startsWith(s) ? x : null;
    }
    private float[] onde(String s) { int[] p = new int[2]; View[] x = {null}; ins.runOnMainSync(() -> { x[0] = achar(v, s); if (x[0] != null) x[0].getLocationOnScreen(p); }); assertTrue("achou " + s + " em " + textos(), x[0] != null); return new float[]{p[0] + x[0].getWidth() / 2f, p[1] + x[0].getHeight() / 2f, p[0], p[1]}; }
    private void ev(long t0, int a, float x, float y) { ins.sendPointerSync(MotionEvent.obtain(t0, SystemClock.uptimeMillis(), a, x, y, 0)); }
    private void toque(String s, long ms) throws Exception { float[] p = onde(s); long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, p[0], p[1]); Thread.sleep(ms); ev(t0, MotionEvent.ACTION_UP, p[0], p[1]); Thread.sleep(500); }
    private void arrastar(float x, float y, float dx, float dy, boolean solta) throws Exception { long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, x, y); for (int i = 1; i <= 10; i++) { ev(t0, MotionEvent.ACTION_MOVE, x + dx * i / 10, y + dy * i / 10); Thread.sleep(12); } if (solta) ev(t0, MotionEvent.ACTION_UP, x + dx, y + dy); Thread.sleep(400); }
    private void foto(String nome) throws Exception { Thread.sleep(1200); Bitmap b = ins.getUiAutomation().takeScreenshot(); if (b == null) return; File p = new File(c.getExternalFilesDir(null), "telas"); p.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(p, nome + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }

    @Test public void escuro() throws Exception {
        montar(false); foto("conv-1-fim");
        // segurar, toque duplo e arrastar para responder
        toque("Fechado então", 900); assertTrue("segurar pede o menu", pediu("segurar", "m", "m13"));
        float[] p = onde("Fechado então"); arrastar(p[2] + 20, p[1], 420, 0, true); assertTrue("arrastar responde", pediu("responder", "m", "m13"));
        // digitar e enviar
        ins.runOnMainSync(() -> v.campo.setText("Mensagem do app")); esperar(() -> pediu("texto", "t", "Mensagem do app"), "o texto vai para a página");
        toque("Enviar", 60); assertTrue("enviou", pediu("enviar", "t", "Mensagem do app")); assertTrue("já aparece na conversa", tem("Mensagem do app") && v.campo.length() == 0);
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"id\":\"" + modelo.optString("conv") + "\",\"ordem\":" + ordemMais("z1") + ",\"itens\":[{\"id\":\"z1\",\"eu\":1,\"p\":1,\"dia\":\"Hoje\",\"h\":\"10:00\",\"k\":\"texto\",\"t\":\"Mensagem do app\"}]}")); } catch (Exception e) { throw new RuntimeException(e); } });
        Thread.sleep(600); String x = textos(); assertEquals("uma vez só", x.indexOf("Mensagem do app"), x.lastIndexOf("Mensagem do app"));
        // rolar para cima: cartões, foto, áudio
        float w = v.getWidth(), h = v.getHeight(); arrastar(w * .7f, h * .3f, 0, h * .45f, true); foto("conv-2-cartoes"); arrastar(w * .7f, h * .3f, 0, h * .45f, true); Thread.sleep(600); foto("conv-3-pix");
        arrastar(w * .7f, h * .3f, 0, h * .5f, true); foto("conv-4-foto"); arrastar(w * .7f, h * .3f, 0, h * .5f, true); foto("conv-5-comeco");
        assertTrue("botão de descer", achar(v, "Ir para a última") != null);
        toque("Ir para a última", 60); esperar(() -> tem("Combinado! Até sexta"), "volta ao fim");
        // pesquisa
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"buscar\":1}")); } catch (Exception ignored) {} }); ins.runOnMainSync(() -> { ViewGroup g = (ViewGroup) v; android.widget.EditText e = busca(g); e.setText("PISO"); }); esperar(() -> tem("2 de 2"), "achou 2, sem ligar para maiúsculas"); esperar(() -> tem("Consigo sim"), "e vai até a mais nova delas"); foto("conv-6-busca");
        boolean[] r = {false}; ins.runOnMainSync(() -> r[0] = v.voltar()); assertTrue("voltar fecha a pesquisa", r[0]); ins.runOnMainSync(() -> r[0] = v.voltar()); assertTrue("depois é da página", !r[0]);
    }
    private android.widget.EditText busca(ViewGroup g) { for (int i = 0; i < g.getChildCount(); i++) { View x = g.getChildAt(i); if (x instanceof android.widget.EditText && x != v.campo) return (android.widget.EditText) x; if (x instanceof ViewGroup) { android.widget.EditText e = busca((ViewGroup) x); if (e != null) return e; } } return null; }
    private String ordemMais(String id) { JSONArray a = null, m = modelo.optJSONArray("m"); for (int i = 0; i < m.length(); i++) if (m.optJSONObject(i).has("ordem")) a = m.optJSONObject(i).optJSONArray("ordem"); return a.put(id).toString(); }

    @Test public void claroEGravacao() throws Exception {
        montar(true); foto("conv-7-claro");
        float[] p = onde("Gravar mensagem de voz"); long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, p[0], p[1]); assertTrue("segurar grava", pediu("gravar", "v", "segurar"));
        grav("{\"m\":\"segurando\",\"t\":\"0:02\",\"n\":\"048<@DHLP\"}"); ev(t0, MotionEvent.ACTION_MOVE, p[0] - 60, p[1]); foto("conv-8-segurando"); ev(t0, MotionEvent.ACTION_MOVE, p[0], p[1]); Thread.sleep(300); ev(t0, MotionEvent.ACTION_UP, p[0], p[1]); assertTrue("soltar envia", pediu("gravar", "v", "soltar"));
        grav("{\"m\":\"travado\",\"t\":\"0:09\",\"n\":\"048<@DHLPLHD@<840048<@DHLPLHD@<84\"}"); foto("conv-9-travado"); toque("Pausar", 60); assertTrue("pausa", pediu("gravar", "v", "pausa"));
        p = onde("Pausar"); arrastar(p[0], p[1], -t.getResources().getDisplayMetrics().density * 100, 0, true); assertTrue("arrastar a gavetinha descarta", pediu("gravar", "v", "cancelar")); grav("{\"m\":\"\"}"); esperar(() -> achar(v, "Gravar mensagem de voz") != null, "volta o campo");
        // áudio toca e avisa que foi ouvido
        float w = v.getWidth(), h = v.getHeight(); for (int i = 0; i < 6 && achar(v, "Tocar áudio") == null; i++) arrastar(w * .7f, h * .3f, 0, h * .4f, true); toque("Tocar áudio", 60); esperar(() -> pediu("ouviu", "m", "m06"), "o áudio toca"); foto("conv-10-audio");
        // menu e pergunta
        MsgGaveta[] g = {null}; int[] n = {-1}; MsgVisual vv = new MsgVisual(t, false);
        ins.runOnMainSync(() -> { try { g[0] = new MsgGaveta(t, vv, ""); MsgMenu.encher(g[0], vv, new JSONObject("{\"re\":[{\"e\":\"❤️\",\"eu\":1},{\"e\":\"👍\"},{\"e\":\"😂\"},{\"e\":\"😮\"}],\"s\":[{\"t\":\"\",\"l\":[{\"r\":\"Responder\",\"i\":\"responder\",\"n\":0},{\"r\":\"Editar\",\"i\":\"lapis\",\"n\":1},{\"r\":\"Apagar\",\"i\":\"lixo\",\"p\":1,\"n\":2}]}]}"), x -> n[0] = (Integer) x); g[0].abrir(); } catch (Exception e) { throw new RuntimeException(e); } }); Thread.sleep(5000); foto("conv-11-menu");
        ins.runOnMainSync(() -> g[0].fechar());
    }
    @Test public void albumEmojisEVisto() throws Exception {
        montar(false); toqueSe("Ir para a última"); assertTrue("Visto embaixo da última", tem("Visto há"));
        // saindo: andamento por cima; acabou: some
        String mini = modelo.getJSONObject("arquivos").getString("m05"); JSONArray g = new JSONArray(); for (int i = 0; i < 5; i++) g.put(new JSONObject().put("id", "z" + i).put("k", i == 1 ? "video" : "foto").put("u", "").put("h", "10:00").put("mi", mini).put("ev", i == 0 ? 0 : 1));
        JSONObject al = new JSONObject().put("id", "z0").put("eu", 1).put("p", 1).put("dia", "Hoje").put("h", "10:00").put("k", "album").put("g", g).put("vi", new JSONArray().put("Enviando… faltam 4").put(0).put(""));
        por(al, "z0"); ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"prog\":\"z1\",\"p\":60}")); } catch (Exception ignored) {} }); foto("novo-1-saindo");
        toque("Cancelar envio", 60); assertTrue("cancelar é daquela", pediu("envio", "m", "z3"));
        for (int i = 0; i < 5; i++) g.getJSONObject(i).put("ev", 0); por(new JSONObject(al.toString()).put("vi", new JSONArray().put("Visto há 5 min").put(1).put("")), null); foto("novo-2-album"); assertTrue("+2", tem("+2"));
        float[] p = onde("Foto 3 de 5"); long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, p[0], p[1]); Thread.sleep(900); ev(t0, MotionEvent.ACTION_UP, p[0], p[1]); Thread.sleep(400); assertTrue("segurar a 3ª é o menu dela", pediu("segurar", "m", "z2"));
        toque("Visto há 5", 60); assertTrue("tocar no Visto abre os dados", pediu("visto", "m", "z0"));
        // emojis no lugar do teclado
        toque("Emojis e figurinhas", 60); esperar(() -> pediu("emojis", null, null), "pede a lista");
        ins.runOnMainSync(() -> { try { StringBuilder b = new StringBuilder(); for (String e : "😀 😃 😄 😁 😆 🥹 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 😣".split(" ")) b.append(e).append(' '); v.receberEmojis(new JSONObject().put("emo", new JSONArray().put("😂").put("❤️").put("👍")).put("cats", new JSONArray().put(new JSONArray().put("Smileys e pessoas").put("😀").put(b.toString())).put(new JSONArray().put("Animais e natureza").put("🐶").put("🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼")))); } catch (Exception e) { throw new RuntimeException(e); } });
        Thread.sleep(800); foto("novo-3-emojis"); toque("😃", 60); assertEquals("entra no campo", "😃", v.campo.getText().toString()); toque("Apagar", 60); assertEquals("apaga inteiro", 0, v.campo.length());
        boolean[] r = {false}; ins.runOnMainSync(() -> r[0] = v.voltar()); assertTrue("voltar fecha só o painel", r[0] && !v.painel.aberto());
    }
    /** 25/12/2026: entrar em cada conversa travava, e a tela trocava por cima do que já estava. */
    @Test public void entrarNaConversa() throws Exception {
        montar(false); String um = modelo.optString("conv"); long[] ms = new long[1];
        // outra conversa, que a página ainda não abriu: escreve e envia já
        ins.runOnMainSync(() -> { v.abrir("outra_conversa", "Carla", "", false); v.campo.setText("Oi, Carla"); }); Thread.sleep(400); toque("Enviar", 60);
        esperar(() -> tem("Oi, Carla ¦"), "aparece na hora"); assertEquals("o campo ficou livre", "", v.campo.getText().toString()); assertTrue("e espera a página", !pediu("enviar", "t", "Oi, Carla"));
        // voltou antes de a página abrir: a mensagem não se perde
        ins.runOnMainSync(() -> { v.sumiu(); long t0 = SystemClock.elapsedRealtime(); v.abrir(um, "Bruno Reparos", "", true); ms[0] = SystemClock.elapsedRealtime() - t0; });
        esperar(() -> tem("Combinado! Até sexta"), "de volta à 1ª: mostra o que já tinha, sem a página"); assertTrue("sem sobra da outra", !tem("Oi, Carla")); System.out.println("abrir: " + ms[0] + " ms"); android.util.Log.i("HF_TESTE", "abrir: " + ms[0] + " ms");
        ins.runOnMainSync(() -> v.abrir("outra_conversa", "Carla", "", false)); Thread.sleep(500); assertEquals("volta para o campo", "Oi, Carla", v.campo.getText().toString());
        toque("Enviar", 60); assertTrue("ainda esperando", !pediu("enviar", "t", "Oi, Carla"));
        String topo = "{\"nome\":\"Carla\",\"liga\":1,\"rod\":{\"campo\":1},\"fonte\":15,\"st\":\"%s\"}";
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"id\":\"outra_conversa\",\"topo\":" + String.format(topo, "") + ",\"ordem\":[\"c1\"],\"itens\":[{\"id\":\"c1\",\"eu\":0,\"p\":1,\"dia\":\"Hoje\",\"h\":\"09:00\",\"k\":\"texto\",\"t\":\"Bom dia\"}]}")); } catch (Exception e) { throw new RuntimeException(e); } });
        assertTrue("a página abriu: a mensagem sai", pediu("enviar", "t", "Oi, Carla"));
        // só o topo mudou (visto, digitando): as linhas não são refeitas
        esperar(() -> tem("Bom dia"), "mensagens"); Thread.sleep(600); int[] refez = {0}; androidx.recyclerview.widget.RecyclerView[] r = {null}; ins.runOnMainSync(() -> { r[0] = lista(v); r[0].getAdapter().registerAdapterDataObserver(new androidx.recyclerview.widget.RecyclerView.AdapterDataObserver() { @Override public void onChanged() { refez[0]++; } @Override public void onItemRangeChanged(int a, int b) { refez[0]++; } @Override public void onItemRangeInserted(int a, int b) { refez[0]++; } @Override public void onItemRangeRemoved(int a, int b) { refez[0]++; } }); });
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"id\":\"outra_conversa\",\"topo\":" + String.format(topo, "online") + "}")); v.receber(new JSONObject("{\"id\":\"outra_conversa\",\"itens\":[{\"id\":\"c1\",\"eu\":0,\"p\":1,\"dia\":\"Hoje\",\"h\":\"09:00\",\"k\":\"texto\",\"t\":\"Bom dia\"}]}")); } catch (Exception e) { throw new RuntimeException(e); } });
        assertTrue(tem("online")); assertEquals("nada foi refeito", 0, refez[0]); foto("entrar-outra");
        // saiu e voltou na mesma: a página confirma de novo antes de enviar
        ins.runOnMainSync(() -> { pediu.clear(); v.sumiu(); v.abrir("outra_conversa", "Carla", "", false); v.apareceu(); }); assertTrue("pede a conversa à página", pediu("tudo", null, null));
    }
    private static androidx.recyclerview.widget.RecyclerView lista(View x) { if (x instanceof androidx.recyclerview.widget.RecyclerView) return (androidx.recyclerview.widget.RecyclerView) x; if (x instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) { androidx.recyclerview.widget.RecyclerView r = lista(((ViewGroup) x).getChildAt(i)); if (r != null) return r; } return null; }

    @Test public void envioNaNotificacao() throws Exception {
        android.app.NotificationManager nm = c.getSystemService(android.app.NotificationManager.class); java.util.function.Supplier<String> ns = () -> { StringBuilder b = new StringBuilder(); for (android.service.notification.StatusBarNotification n : nm.getActiveNotifications()) if ("hf_envio".equals(n.getNotification().getChannelId())) b.append(n.getNotification().extras.getString("android.title")).append(' ').append(n.getNotification().extras.getString("android.text")).append(" | "); return b.toString(); };
        java.util.function.BiConsumer<String, Integer> m = (e, p) -> ins.runOnMainSync(() -> EnvioServico.mudou(c, "t1", e, "erro".equals(e) ? "Não foi enviado para Ana" : "Enviando 3 fotos para Ana", "2 de 3", "", p));
        m.accept("andando", 0); m.accept("andando", 45); esperar(() -> ns.get().contains("Enviando 3 fotos para Ana 2 de 3 · 45%"), "notificação com o andamento: " + ns.get()); ins.getUiAutomation().executeShellCommand("cmd statusbar expand-notifications").close(); Thread.sleep(2500); foto("novo-4-notificacao"); ins.getUiAutomation().executeShellCommand("cmd statusbar collapse").close();
        m.accept("ok", 100); esperar(() -> ns.get().isEmpty(), "terminou: some");
        for (int i = 0; i < 12; i++) { m.accept("andando", i); m.accept("ok", 100); } Thread.sleep(3000); assertEquals("começar e acabar no mesmo instante não derruba o app nem deixa notificação", "", ns.get());
        m.accept("andando", 5); m.accept("erro", 0); esperar(() -> ns.get().startsWith("Não foi enviado para Ana"), "não foi: fica o aviso"); nm.cancelAll();
    }
    private void toqueSe(String s) throws Exception { if (achar(v, s) != null) toque(s, 60); }
    private void por(JSONObject m, String novo) throws Exception { JSONObject o = new JSONObject().put("id", modelo.optString("conv")).put("itens", new JSONArray().put(m)); if (novo != null) o.put("ordem", new JSONArray(ordemMais(novo))); ins.runOnMainSync(() -> v.receber(o)); Thread.sleep(700); }
    private void grav(String j) throws Exception { ins.runOnMainSync(() -> { try { v.receber(new JSONObject().put("grav", new JSONObject(j))); } catch (Exception e) { throw new RuntimeException(e); } }); Thread.sleep(200); }
}
