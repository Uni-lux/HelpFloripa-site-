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
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"id\":\"" + modelo.optString("conv") + "\",\"ordem\":" + ordemMais("z1") + ",\"itens\":[{\"id\":\"z1\",\"eu\":1,\"p\":1,\"dia\":\"Hoje\",\"h\":\"10:00\",\"st\":\"check\",\"k\":\"texto\",\"t\":\"Mensagem do app\"}]}")); } catch (Exception e) { throw new RuntimeException(e); } });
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
    private void grav(String j) throws Exception { ins.runOnMainSync(() -> { try { v.receber(new JSONObject().put("grav", new JSONObject(j))); } catch (Exception e) { throw new RuntimeException(e); } }); Thread.sleep(200); }
}
