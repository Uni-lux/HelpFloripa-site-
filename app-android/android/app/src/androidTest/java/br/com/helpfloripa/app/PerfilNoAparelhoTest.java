package br.com.helpfloripa.app;

import static org.junit.Assert.assertTrue;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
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

/** O Perfil do app com o desenho que a página manda de verdade: saida/perfil-modelo*.json (t-perfil-nativo.mjs) em files/ do app. Fotos em files/telas. */
@RunWith(AndroidJUnit4.class)
public class PerfilNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private Context c; private android.app.Activity t; private TelaRetrato v; private JSONObject modelo; private final List<String> pediu = new ArrayList<>(); private double y;

    @Before public void antes() { c = ins.getTargetContext(); try (android.os.ParcelFileDescriptor x = ins.getUiAutomation().executeShellCommand("am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS")) {} catch (Exception ignored) {} t = ins.startActivitySync(new Intent().setClassName(c, "br.com.helpfloripa.app.TelaTeste").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
    private void montar(String arq) throws Exception {
        modelo = new JSONObject(new String(Files.readAllBytes(new File(c.getFilesDir(), arq).toPath()), StandardCharsets.UTF_8));
        ins.runOnMainSync(() -> {
            v = new TelaRetrato(t, new TelaRetrato.Acoes() {
                @Override public void botao(String a, String b, int n, String nome, double q) { pediu.add(a + ":" + nome); y = q; }
                @Override public void puxar() { pediu.add("puxar"); } @Override public void arrastoComecou(int l) { pediu.add("arrasto" + l); } @Override public void arrasto(float d) {} @Override public void arrastoFim(boolean s, float x) { pediu.add("fim" + s); }
            });
            v.setFitsSystemWindows(true); t.setContentView(v); v.receber(modelo);
        });
        Thread.sleep(3500);
    }
    private void foto(String nome) throws Exception { Thread.sleep(900); Bitmap b = ins.getUiAutomation().takeScreenshot(); if (b == null) return; File p = new File(c.getExternalFilesDir(null), "telas"); p.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(p, nome + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private void ev(long t0, int a, float x, float q) { ins.sendPointerSync(MotionEvent.obtain(t0, SystemClock.uptimeMillis(), a, x, q, 0)); }
    /** O centro do botão com este nome, na tela. */
    private float[] onde(String nome) throws Exception { float[][] r = {null}; ins.runOnMainSync(() -> r[0] = achar(v, nome)); assertTrue("achou " + nome, r[0] != null); return r[0]; }
    private float[] achar(View x, String nome) {
        if (!x.isShown()) return null; if (x instanceof ViewGroup) { for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) { float[] r = achar(((ViewGroup) x).getChildAt(i), nome); if (r != null) return r; } return null; }
        if (!(x instanceof MsgCartao)) return null; JSONArray l = desenho((MsgCartao) x); float d = t.getResources().getDisplayMetrics().density; int[] p = new int[2]; x.getLocationOnScreen(p);
        for (int i = 0; l != null && i < l.length(); i++) { JSONArray q = l.optJSONArray(i); if ("b".equals(q.optString(0)) && q.optString(7).startsWith(nome)) return new float[]{p[0] + (float) (q.optDouble(1) + q.optDouble(3) / 2) * d, p[1] + (float) (q.optDouble(2) + q.optDouble(4) / 2) * d}; } return null;
    }
    private JSONArray desenho(MsgCartao k) { Object g = k.getTag(); return g instanceof JSONObject ? ((JSONObject) g).optJSONArray("l") : modelo.optJSONObject("topo").optJSONArray("l"); }
    private void toque(String nome, long ms) throws Exception { float[] p = onde(nome); long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, p[0], p[1]); Thread.sleep(ms); ev(t0, MotionEvent.ACTION_UP, p[0], p[1]); Thread.sleep(500); }
    private void arrastar(float x, float q, float dx, float dy) throws Exception { long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, x, q); for (int i = 1; i <= 10; i++) { ev(t0, MotionEvent.ACTION_MOVE, x + dx * i / 10, q + dy * i / 10); Thread.sleep(12); } ev(t0, MotionEvent.ACTION_UP, x + dx, q + dy); Thread.sleep(900); }

    @Test public void escuro() throws Exception {
        montar("perfil-modelo.json"); foto("perfil-1");
        toque("Mais opções do perfil", 60); assertTrue("⋯ " + pediu, pediu.contains("toque:Mais opções do perfil"));
        toque("Configurações", 60); assertTrue("engrenagem", pediu.contains("toque:Configurações"));
        float w = v.getWidth(), h = v.getHeight();
        arrastar(w * .5f, h * .6f, w * .5f, 0); assertTrue("troca de aba " + pediu, pediu.contains("arrasto1") && pediu.contains("fimtrue"));
        arrastar(w * .5f, h * .4f, 0, h * .45f); assertTrue("puxar " + pediu, pediu.contains("puxar")); ins.runOnMainSync(() -> { try { v.receber(new JSONObject("{\"puxou\":1}")); } catch (Exception e) { throw new RuntimeException(e); } }); Thread.sleep(600);
        arrastar(w * .5f, h * .8f, 0, -h * .6f); foto("perfil-2-rolado"); double[] r = {0}; ins.runOnMainSync(() -> r[0] = v.rolagem()); assertTrue("rolou " + r[0], r[0] > 40);
        toque("Abrir publicação", 900); assertTrue("segurar a publicação " + pediu, pediu.contains("segurar:Abrir publicação")); assertTrue("diz onde a página está", Math.abs(y - r[0]) < 2);
        ins.runOnMainSync(() -> v.rolarPara(0)); Thread.sleep(1500); ins.runOnMainSync(() -> r[0] = v.rolagem()); assertTrue("volta ao começo " + r[0], r[0] < 2);
        JSONObject[] k = {null}; ins.runOnMainSync(() -> k[0] = v.copia()); assertTrue("cópia para a próxima vez", k[0].getJSONArray("ordem").length() > 2 && k[0].has("topo"));
    }
    /** Janela da página por cima da tela do app (TelasPlugin.vidro): a página transparente deixa ver a tela parada atrás e recebe os toques. */
    @Test public void vidro() throws Exception {
        montar("perfil-modelo.json"); android.widget.FrameLayout[] w = {null}; List<String> toques = new ArrayList<>();
        ins.runOnMainSync(() -> {
            android.widget.FrameLayout f = new android.widget.FrameLayout(t); ((ViewGroup) v.getParent()).removeView(v);
            // No lugar da página, uma janela comum transparente (o WebView do Android virtual cai sem placa de vídeo).
            w[0] = new android.widget.FrameLayout(t); w[0].setOnClickListener((x) -> toques.add("pagina")); android.view.View verm = new android.view.View(t); verm.setBackgroundColor(0xffff0000);
            w[0].addView(verm, new android.widget.FrameLayout.LayoutParams(-1, 500, android.view.Gravity.BOTTOM));
            f.addView(w[0], -1, -1); f.addView(v, -1, -1); f.setFitsSystemWindows(true); t.setContentView(f);
        });
        Thread.sleep(1500); foto("vidro-0"); Bitmap a = ins.getUiAutomation().takeScreenshot().copy(Bitmap.Config.ARGB_8888, false);
        ins.runOnMainSync(() -> v.setTranslationZ(-1)); Thread.sleep(2500); foto("vidro-1"); Bitmap b = ins.getUiAutomation().takeScreenshot().copy(Bitmap.Config.ARGB_8888, false);
        int W = a.getWidth(), H = a.getHeight(), dif = 0; for (int x = 5; x < W; x += 9) for (int q = H / 8; q < H / 2; q += 9) if (a.getPixel(x, q) != b.getPixel(x, q)) dif++;
        assertTrue("a tela do app não mudou nem um ponto por trás: " + dif, dif == 0);
        assertTrue("a janela da página está por cima: " + Integer.toHexString(b.getPixel(W / 2, H * 8 / 10)), b.getPixel(W / 2, H * 8 / 10) == 0xffff0000);
        int antes = pediu.size(); long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, W / 2f, H * .3f); Thread.sleep(60); ev(t0, MotionEvent.ACTION_UP, W / 2f, H * .3f); Thread.sleep(2500);
        assertTrue("os toques vão para a página " + toques, toques.size() == 1 && pediu.size() == antes);
        ins.runOnMainSync(() -> v.setTranslationZ(0)); Thread.sleep(800); foto("vidro-2");
    }
    @Test public void claro() throws Exception { montar("perfil-modelo-claro.json"); foto("perfil-3-claro"); }
    @Test public void configuracoes() throws Exception {
        montar("config-modelo.json"); foto("perfil-4-config"); toque("Aparência", 60); assertTrue("item " + pediu, pediu.toString().contains("toque:Aparência"));
        float w = v.getWidth(), h = v.getHeight(); arrastar(w * .5f, h * .8f, 0, -h * .6f); double[] r = {0}; ins.runOnMainSync(() -> { r[0] = v.rolagem(); v.irPara(0); }); assertTrue("rolou", r[0] > 40); Thread.sleep(400); ins.runOnMainSync(() -> r[0] = v.rolagem()); assertTrue("outra parte começa do alto", r[0] < 1);
        montar("config-modelo-claro.json"); foto("perfil-5-config-claro");
    }
    /** Meu diário e Conexões: saida/diario-modelo*.json e conexoes-modelo*.json (t-social-nativo.mjs). */
    /** Notas e Suporte (27/12/2026); modelos de t-notas-suporte-app.mjs [claro]. */
    @Test public void notasSuporte() throws Exception {
        montar("notas-modelo.json"); foto("ns-1-notas"); toque("Pesquisar", 60); toque("Tarefas", 60); toque("Escreva uma nota", 60); toque("Adicionar", 60); assertTrue("toques " + pediu, pediu.contains("toque:Escreva uma nota") && pediu.contains("toque:Adicionar") && pediu.contains("toque:Pesquisar nas notas") && pediu.stream().anyMatch(x -> x.startsWith("toque:Tarefas")));
        montar("suporte-modelo.json"); foto("ns-2-suporte"); toque("Novo chamado", 60); toque("Avisos", 60); assertTrue("toques " + pediu, pediu.stream().anyMatch(x -> x.startsWith("toque:Novo chamado")) && pediu.contains("toque:Avisos"));
        montar("notas-modelo-claro.json"); foto("ns-3-notas-claro"); montar("suporte-modelo-claro.json"); foto("ns-4-suporte-claro");
    }
    @Test public void diario() throws Exception {
        montar("diario-modelo.json"); foto("diario-1"); toque("Mais opções", 60); toque("Conexões", 60); assertTrue("toques " + pediu, pediu.contains("toque:Mais opções") && pediu.contains("toque:Conexões"));
        toque("Destaque Viagens", 900); assertTrue("segurar o destaque " + pediu, pediu.contains("segurar:Destaque Viagens"));
        arrastar(v.getWidth() * .5f, v.getHeight() * .8f, 0, -v.getHeight() * .6f); foto("diario-2-rolado");
        montar("conexoes-modelo.json"); foto("diario-3-conexoes"); toque("Pets", 60); assertTrue("pets " + pediu, pediu.contains("toque:Pets"));
        montar("diario-modelo-claro.json"); foto("diario-4-claro"); montar("conexoes-modelo-claro.json"); foto("diario-5-conexoes-claro");
    }
}
