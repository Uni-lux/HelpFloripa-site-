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

/** O Diário do app com o desenho que a página manda de verdade: saida/feed-modelo*.json (t-diario-nativo.mjs 360) em files/ do app. Fotos em files/telas. */
@RunWith(AndroidJUnit4.class)
public class DiarioNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private Context c; private android.app.Activity t; private TelaRetrato v; private JSONObject modelo; private final List<String> pediu = new ArrayList<>(); private double y, rolou = -1; private int vezes;

    @Before public void antes() { c = ins.getTargetContext(); try (android.os.ParcelFileDescriptor x = ins.getUiAutomation().executeShellCommand("am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS")) {} catch (Exception ignored) {} t = ins.startActivitySync(new Intent().setClassName(c, "br.com.helpfloripa.app.TelaTeste").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
    private void montar(String arq) throws Exception {
        modelo = new JSONObject(new String(Files.readAllBytes(new File(c.getFilesDir(), arq).toPath()), StandardCharsets.UTF_8));
        ins.runOnMainSync(() -> {
            v = new TelaRetrato(t, new TelaRetrato.Acoes() {
                @Override public void botao(String a, String b, int n, String nome, double q) { pediu.add(a + ":" + nome); y = q; }
                @Override public void puxar() { pediu.add("puxar"); } @Override public void rolou(double q) { rolou = q; vezes++; } @Override public void duplo(String b, int n) { pediu.add("duplo:" + b); } @Override public void trilho(String b, int n, float x) { pediu.add("trilho:" + Math.round(x)); } @Override public void baralho(String b, int n, int k) { pediu.add("baralho:" + k); } @Override public void aba(int l, double q) { pediu.add("aba" + l); } @Override public void arrastoComecou(int l) { pediu.add("arrasto" + l); } @Override public void arrasto(float d) {} @Override public void arrastoFim(boolean s, float x) { pediu.add("fim" + s); }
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

    private MsgCartao topo() { for (int i = 0; i < v.getChildCount(); i++) if (v.getChildAt(i) instanceof MsgCartao) return (MsgCartao) v.getChildAt(i); return null; }
    private double rolagem() { double[] r = {0}; ins.runOnMainSync(() -> r[0] = v.rolagem()); return r[0]; }
    /** Centro, na tela, da peça deste tipo ("h" com uma foto por vez, "d", "v"). */
    private float[] peca(View x, String tipo) {
        if (!x.isShown()) return null; if (x instanceof ViewGroup) { for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) { float[] r = peca(((ViewGroup) x).getChildAt(i), tipo); if (r != null) return r; } return null; }
        if (!(x instanceof MsgCartao) || !(x.getTag() instanceof JSONObject)) return null; JSONArray l = desenho((MsgCartao) x); float d = t.getResources().getDisplayMetrics().density; int[] p = new int[2]; x.getLocationOnScreen(p);
        for (int i = 0; i < l.length(); i++) { JSONArray q = l.optJSONArray(i); if (tipo.equals(q.optString(0)) && (!"h".equals(tipo) || q.optInt(7) == 1)) return new float[]{p[0] + (float) (q.optDouble(1) + q.optDouble(3) / 2) * d, p[1] + (float) (q.optDouble(2) + q.optDouble(4) / 2) * d}; } return null;
    }
    private void doisToques(float[] p) throws Exception { long t0 = SystemClock.uptimeMillis(); for (int i = 0; i < 2; i++) { ins.sendPointerSync(MotionEvent.obtain(t0 + i * 140, t0 + i * 140, MotionEvent.ACTION_DOWN, p[0], p[1], 0)); ins.sendPointerSync(MotionEvent.obtain(t0 + i * 140, t0 + i * 140 + 40, MotionEvent.ACTION_UP, p[0], p[1], 0)); } }
    /** Leva a peça para o meio da tela. */
    private float[] trazer(String tipo) throws Exception { for (int i = 0; i < 12; i++) { float[][] r = {null}; ins.runOnMainSync(() -> r[0] = peca(v, tipo)); if (r[0] != null && r[0][1] > v.getHeight() * .25f && r[0][1] < v.getHeight() * .75f) return r[0]; arrastar(v.getWidth() * .5f, v.getHeight() * .7f, 0, -v.getHeight() * .25f); Thread.sleep(700); } throw new AssertionError("não achou " + tipo); }

    private void dois(long t0, int acao, float x, float y, float d) {
        MotionEvent.PointerProperties[] pp = {new MotionEvent.PointerProperties(), new MotionEvent.PointerProperties()}; MotionEvent.PointerCoords[] pc = {new MotionEvent.PointerCoords(), new MotionEvent.PointerCoords()};
        for (int i = 0; i < 2; i++) { pp[i].id = i; pp[i].toolType = MotionEvent.TOOL_TYPE_FINGER; pc[i].x = x + (i == 0 ? -d : d); pc[i].y = y; pc[i].pressure = pc[i].size = 1; }
        ins.sendPointerSync(MotionEvent.obtain(t0, SystemClock.uptimeMillis(), acao, acao == MotionEvent.ACTION_DOWN || acao == MotionEvent.ACTION_UP ? 1 : 2, pp, pc, 0, 0, 1, 1, 0, 0, android.view.InputDevice.SOURCE_TOUCHSCREEN, 0));
    }
    private ZoomFoto zoomAberto() { ViewGroup raiz = t.findViewById(android.R.id.content); for (int i = 0; i < raiz.getChildCount(); i++) if (raiz.getChildAt(i) instanceof ZoomFoto) return (ZoomFoto) raiz.getChildAt(i); return null; }
    /** Dois dedos numa foto: cresce por cima de tudo, a lista não anda, e volta quando solta. */
    @Test public void zoom() throws Exception {
        montar("feed-modelo.json"); float[] p = trazer("h"); double r = rolagem(); int antes = pediu.size(), D = MotionEvent.ACTION_POINTER_DOWN | 1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT, U = MotionEvent.ACTION_POINTER_UP | 1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT; float w = v.getWidth(); long t0 = SystemClock.uptimeMillis();
        dois(t0, MotionEvent.ACTION_DOWN, p[0], p[1], w * .1f); dois(t0, D, p[0], p[1], w * .1f); for (int i = 1; i <= 6; i++) dois(t0, MotionEvent.ACTION_MOVE, p[0], p[1] + i * 6, w * (.1f + i * .025f));
        float[] k = {0}; ins.runOnMainSync(() -> { ZoomFoto z = zoomAberto(); k[0] = z == null ? -1 : z.escala(); }); foto("feed-7-zoom"); assertTrue("a foto cresceu " + k[0], k[0] > 2.3f && k[0] < 2.7f);
        dois(t0, U, p[0], p[1], w * .25f); dois(t0, MotionEvent.ACTION_UP, p[0], p[1], w * .25f); Thread.sleep(1500); boolean[] foi = {false}; ins.runOnMainSync(() -> foi[0] = zoomAberto() == null);
        assertTrue("voltou para o lugar", foi[0]); assertTrue("a lista não andou", Math.abs(rolagem() - r) < 1); assertTrue("não abriu nem curtiu nada " + pediu, pediu.size() == antes);
    }
    @Test public void escuro() throws Exception {
        montar("feed-modelo.json"); foto("feed-1"); double r0 = rolagem(); assertTrue("começa no alto " + r0, r0 < 1);
        toque("Criar uma publicação", 60); assertTrue("+ " + pediu, pediu.contains("toque:Criar uma publicação"));
        toque("Seguindo", 60); assertTrue("abas " + pediu, pediu.contains("toque:Seguindo"));
        for (int i = 0; i < 3; i++) { arrastar(v.getWidth() * .5f, v.getHeight() * .7f, 0, -v.getHeight() * .4f); Thread.sleep(700); } float[] p; foto("feed-2-fotos"); double r = rolagem(); assertTrue("avisou a página: " + rolou + " de " + r, Math.abs(rolou - r) < 2);
        assertTrue("o de cima sumiu", topo().getTranslationY() < -topo().getHeight() * .9f);
        ins.runOnMainSync(() -> v.irPara(0)); Thread.sleep(600); p = trazer("h"); arrastar(p[0] + 100, p[1], -v.getWidth() * .35f, 0); Thread.sleep(700); assertTrue("uma foto por vez " + pediu, pediu.toString().contains("trilho:3")); assertTrue("sem trocar de aba " + pediu, !pediu.toString().contains("arrasto-1")); foto("feed-3-foto2");
        doisToques(p); Thread.sleep(250); foto("feed-4-coracao"); assertTrue("dois toques " + pediu, pediu.toString().contains("duplo:"));
        for (int i = 0; i < 2; i++) { arrastar(v.getWidth() * .5f, v.getHeight() * .7f, 0, -v.getHeight() * .3f); Thread.sleep(600); } toque("Comentar", 60); assertTrue("comentar " + pediu, pediu.toString().contains("toque:Coment"));
        arrastar(v.getWidth() * .5f, v.getHeight() * .4f, 0, v.getHeight() * .12f); Thread.sleep(500); assertTrue("subiu um pouco: o de cima volta", topo().getTranslationY() > -1);
        ins.runOnMainSync(() -> v.rolarPara(0)); Thread.sleep(1500); assertTrue("volta ao começo", rolagem() < 2);
        arrastar(v.getWidth() * .5f, v.getHeight() * .45f, 0, v.getHeight() * .45f); assertTrue("puxar " + pediu, pediu.contains("puxar"));
        JSONObject[] k = {null}; ins.runOnMainSync(() -> k[0] = v.copia()); assertTrue("cópia para a próxima vez", k[0].getJSONArray("ordem").length() > 2 && k[0].optInt("some") == 1);
    }
    /** O Explorar (t-explorar-nativo.mjs 360): grade com quadrinhos lado a lado, segurar, abas, e a lista do Em alta. */
    @Test public void explorar() throws Exception {
        montar("explorar-modelo.json"); foto("explorar-1"); toque("Pesquisar", 60); toque("Em alta", 60); assertTrue("busca e abas " + pediu, pediu.contains("toque:Pesquisar") && pediu.contains("toque:Em alta"));
        toque("Publicação de", 60); assertTrue("tocar no quadrinho " + pediu, pediu.stream().anyMatch(x -> x.startsWith("toque:Publicação de")));
        toque("Publicação de", 900); assertTrue("segurar " + pediu, pediu.stream().anyMatch(x -> x.startsWith("segurar:Publicação de")));
        arrastar(v.getWidth() / 2f, v.getHeight() * .8f, 0, -v.getHeight() * .55f); assertTrue("rolou", rolagem() > 60); foto("explorar-2");
        montar("explorar-alta-modelo.json"); foto("explorar-3"); toque("1º em alta", 60); assertTrue("linha do Em alta " + pediu, pediu.stream().anyMatch(x -> x.startsWith("toque:1º em alta")));
    }
    /** A Comunidade (t-comunidade-app.mjs app 360, e claro): atalhos redondos, linhas com foto, abas, segurar e o "+". */
    @Test public void comunidade() throws Exception {
        montar("comunidade-modelo.json"); foto("comunidade-1"); toque("Pesquisar", 60); toque("Trocas", 60); assertTrue("busca e abas " + pediu, pediu.contains("toque:Pesquisar") && pediu.contains("toque:Trocas"));
        toque("Meus", 60); toque("Publicar na Comunidade", 60); assertTrue("atalho e + " + pediu, pediu.contains("toque:Meus") && pediu.contains("toque:Publicar na Comunidade"));
        toque("Violão por", 900); assertTrue("segurar " + pediu, pediu.stream().anyMatch(x -> x.startsWith("segurar:Violão por")));
        arrastar(v.getWidth() / 2f, v.getHeight() * .8f, 0, -v.getHeight() * .55f); assertTrue("rolou", rolagem() > 60); foto("comunidade-2");
        montar("comunidade-modelo-claro.json"); foto("comunidade-3");
    }
    @Test public void claro() throws Exception { montar("feed-modelo-claro.json"); foto("feed-5-claro"); }
    /** Vídeo tocando no lugar dele: files/video.mp4 no lugar da 1ª foto. */
    @Test public void video() throws Exception {
        montar("feed-modelo.json"); String arq = "file://" + new File(c.getFilesDir(), "video.mp4").getPath(); JSONObject b = modelo.getJSONObject("b"); String alvo = null;
        for (java.util.Iterator<String> i = b.keys(); i.hasNext(); ) { String q = i.next(); if (!modelo.getJSONArray("ordem").toString().contains("\"" + q + "\"")) continue; JSONArray l = b.getJSONObject(q).getJSONArray("l"); for (int j = 0; j < l.length(); j++) if ("d".equals(l.getJSONArray(j).optString(0)) && l.getJSONArray(j).optDouble(4) > 200) { JSONArray d = l.getJSONArray(j), x = new JSONArray().put("v").put(d.get(1)).put(d.get(2)).put(d.get(3)).put(d.get(4)).put(0).put(arq).put(1).put(1), novo = new JSONArray(); for (int g = 0; g < l.length(); g++) { String s = l.getJSONArray(g).optString(0); if (!"h".equals(s) && !"j".equals(s) && !"i".equals(s)) novo.put(l.getJSONArray(g)); } novo.put(x); b.getJSONObject(q).put("l", novo); alvo = q; break; } if (alvo != null) break; }
        assertTrue(alvo != null); JSONObject m = new JSONObject().put("b", new JSONObject().put(alvo, new JSONObject(b.getJSONObject(alvo).toString()))); ins.runOnMainSync(() -> v.receber(m));
        trazer("v"); boolean[] viu = {false}; for (int i = 0; i < 40 && !viu[0]; i++) { Thread.sleep(500); ins.runOnMainSync(() -> viu[0] = tocando(v)); } foto("feed-6-video"); assertTrue("o vídeo toca", viu[0]);
        ins.runOnMainSync(() -> v.setVisibility(View.GONE)); Thread.sleep(500); ins.runOnMainSync(() -> viu[0] = tocando(v)); assertTrue("escondido, para", !viu[0]);
    }
    private boolean tocando(View x) { if (x instanceof VideoDiario) return ((VideoDiario) x).aparece(); if (x instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) if (tocando(((ViewGroup) x).getChildAt(i))) return true; return false; }

    private void cartoes(View x, List<MsgCartao> l) { if (x instanceof MsgCartao) l.add((MsgCartao) x); else if (x instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) cartoes(((ViewGroup) x).getChildAt(i), l); }
    private int pedidos() { int[] r = {0}; ins.runOnMainSync(() -> { List<MsgCartao> l = new ArrayList<>(); cartoes(v, l); for (MsgCartao k : l) r[0] += k.pedidosDeFoto(); }); return r[0]; }
    /** Todos os modelos (saida/modelos-app.json, t-modelos-app.mjs): nada pisca parado, e a carta do baralho voa. */
    @Test public void modelos() throws Exception {
        montar("modelos-app.json"); JSONArray o = modelo.getJSONArray("ordem"); float d = t.getResources().getDisplayMetrics().density; int n = 0; double ult = -999;
        for (int i = 0; i < o.length(); i++) {
            double y0 = o.getJSONArray(i).getDouble(0), h = o.getJSONArray(i).getDouble(1); if (h < 150) continue; final double alvo = Math.max(0, y0 - 110); if (alvo - ult < 380) continue; ult = alvo;
            ins.runOnMainSync(() -> v.irPara(alvo)); foto("modelo-" + (n < 10 ? "0" : "") + n++);
        }
        ins.runOnMainSync(() -> v.irPara(0)); Thread.sleep(1500);
        String bar = null; JSONObject b = modelo.getJSONObject("b"); for (java.util.Iterator<String> i = b.keys(); i.hasNext(); ) { String k = i.next(); JSONArray l = b.getJSONObject(k).getJSONArray("l"); for (int j = 0; j < l.length(); j++) if ("a".equals(l.getJSONArray(j).optString(0))) bar = k; }
        for (int i = 0; i < o.length(); i++) if (o.getJSONArray(i).getJSONArray(2).getJSONArray(0).getString(2).equals(bar)) { final double alvo = o.getJSONArray(i).getDouble(0) - 100; ins.runOnMainSync(() -> v.irPara(alvo)); }
        Thread.sleep(1500); int a = pedidos(); for (int i = 0; i < 6; i++) { ins.runOnMainSync(() -> { List<MsgCartao> l = new ArrayList<>(); cartoes(v, l); for (MsgCartao k : l) k.invalidate(); }); Thread.sleep(250); } int q = pedidos(); android.util.Log.i("HFFlash", "pedidos " + a + " " + q);
        assertTrue("parado não pede foto de novo: " + a + " " + q, a == q);
        JSONObject novo = new JSONObject(b.getJSONObject(bar).toString()); JSONArray l = novo.getJSONArray("l"); for (int j = 0; j < l.length(); j++) if ("a".equals(l.getJSONArray(j).optString(0))) l.getJSONArray(j).put(7, l.getJSONArray(j).getInt(7) + 1);
        JSONObject m = new JSONObject().put("b", new JSONObject().put(bar, novo)); Bitmap x = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888); ins.runOnMainSync(() -> { v.receber(m); v.measure(View.MeasureSpec.makeMeasureSpec(v.getWidth(), View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(v.getHeight(), View.MeasureSpec.EXACTLY)); v.layout(v.getLeft(), v.getTop(), v.getRight(), v.getBottom()); SystemClock.sleep(150); v.draw(new android.graphics.Canvas(x)); });
        try (FileOutputStream f = new FileOutputStream(new File(new File(c.getExternalFilesDir(null), "telas"), "modelo-voa.png"))) { x.compress(Bitmap.CompressFormat.PNG, 100, f); }
    }
    private MsgBaralho baralho() throws Exception { java.lang.reflect.Field f = MsgCartao.class.getDeclaredField("baralho"); f.setAccessible(true); MsgBaralho[] r = {null}; ins.runOnMainSync(() -> r[0] = achar(v, f)); return r[0]; }
    private MsgBaralho achar(View x, java.lang.reflect.Field f) { try { if (x instanceof ViewGroup) { for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) { MsgBaralho m = achar(((ViewGroup) x).getChildAt(i), f); if (m != null) return m; } return null; } return x instanceof MsgCartao && x.isShown() ? (MsgBaralho) f.get(x) : null; } catch (IllegalAccessException e) { return null; } }
    /** Baralho: a carta segue o dedo, passa, volta e estica; tocar também passa; o dedo ali não troca de aba nem rola a lista. */
    @Test public void baralhoDedo() throws Exception {
        montar("modelos-app.json"); JSONArray o = modelo.getJSONArray("ordem"); for (int i = 0; i < o.length(); i++) { JSONArray l = modelo.getJSONObject("b").getJSONObject(o.getJSONArray(i).getJSONArray(2).getJSONArray(0).getString(2)).getJSONArray("l"); for (int j = 0; j < l.length(); j++) if ("m".equals(l.getJSONArray(j).optString(0))) { double alvo = o.getJSONArray(i).getDouble(0) - 120; ins.runOnMainSync(() -> v.irPara(alvo)); } }
        Thread.sleep(2500); float[] p = trazer("m"); MsgBaralho b = baralho(); assertTrue(b != null && b.topo == 0); double r = rolagem(); float w = v.getWidth(); pediu.clear(); foto("baralho-1");
        long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, p[0] + w * .2f, p[1]); for (int i = 1; i <= 8; i++) { ev(t0, MotionEvent.ACTION_MOVE, p[0] + w * (.2f - .05f * i), p[1]); Thread.sleep(30); }
        float t = b.t; assertTrue("segue o dedo " + t, t > .2f && t < .9f); foto("baralho-2-dedo"); ev(t0, MotionEvent.ACTION_UP, p[0] - w * .2f, p[1]); Thread.sleep(1200); assertEquals("passou", 1, b.topo); foto("baralho-3");
        arrastar(p[0] - w * .2f, p[1], w * .45f, 0); Thread.sleep(600); assertEquals("voltou", 0, b.topo);
        arrastar(p[0] - w * .2f, p[1], w * .45f, 0); Thread.sleep(600); assertEquals("antes da primeira vem a última", 3, b.topo);
        t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, p[0], p[1]); Thread.sleep(40); ev(t0, MotionEvent.ACTION_UP, p[0], p[1]); Thread.sleep(1700); assertEquals("tocar passa", 0, b.topo);
        assertTrue("avisou a página " + pediu, pediu.toString().equals("[baralho:1, baralho:0, baralho:3, baralho:0]")); assertTrue("a lista não andou", Math.abs(rolagem() - r) < 1);
        // A página manda o mesmo desenho de novo: a carta em que a pessoa está fica.
        arrastar(p[0] + w * .2f, p[1], -w * .45f, 0); Thread.sleep(600); JSONObject m = new JSONObject().put("b", modelo.getJSONObject("b")); ins.runOnMainSync(() -> v.receber(m)); Thread.sleep(500); assertEquals(1, baralho().topo);
    }
    /** O dedo para o lado leva a lista (o Flash em cima fica) e a outra aba entra pelo outro lado. */
    @Test public void abas() throws Exception {
        montar("feed-modelo.json"); ins.runOnMainSync(() -> { try { v.receber(new JSONObject().put("lados", new JSONObject().put("e", "aba").put("d", "").put("n", 1))); } catch (Exception e) { throw new RuntimeException(e); } });
        float w = v.getWidth(), y = v.getHeight() * .62f; View lista = lista(v); View[] k = new View[2]; ins.runOnMainSync(() -> { k[0] = ((ViewGroup) lista).getChildAt(0); k[1] = ((ViewGroup) lista).getChildAt(1); }); float[] x = new float[2]; pediu.clear();
        long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, w * .8f, y); for (int i = 1; i <= 8; i++) { ev(t0, MotionEvent.ACTION_MOVE, w * (.8f - .06f * i), y); Thread.sleep(30); }
        ins.runOnMainSync(() -> { x[0] = k[0].getTranslationX(); x[1] = k[1].getTranslationX(); }); assertTrue("as publicações seguem o dedo " + x[1], x[1] < -w * .25f); assertEquals("o Flash fica", 0, x[0], .1f); foto("abas-1-dedo");
        ev(t0, MotionEvent.ACTION_UP, w * .32f, y); Thread.sleep(60); assertTrue(pediu + "", pediu.contains("aba-1") && !pediu.toString().contains("arrasto")); Thread.sleep(500);
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject(modelo.toString()).put("ir", 0).put("entrou", 1)); } catch (Exception e) { throw new RuntimeException(e); } }); Thread.sleep(1200);
        ins.runOnMainSync(() -> { for (int i = 0; i < ((ViewGroup) lista).getChildCount(); i++) { View q = ((ViewGroup) lista).getChildAt(i); x[0] = Math.max(x[0], Math.abs(q.getTranslationX())); x[1] = q.getAlpha(); } }); assertEquals("tudo no lugar", 0, x[0], .1f); assertEquals(1, x[1], .01f); foto("abas-2");
        pediu.clear(); arrastar(w * .3f, y, w * .4f, 0); assertTrue("para o Flash, quem faz é a página " + pediu, pediu.contains("arrasto1"));
    }
    private View lista(View x) { if (x instanceof androidx.recyclerview.widget.RecyclerView) return x; if (x instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) { View r = lista(((ViewGroup) x).getChildAt(i)); if (r != null) return r; } return null; }
    /** Publicação com 20 fotos: abre só as de perto e continua certa ao deslizar. */
    @Test public void vinte() throws Exception {
        montar("modelos-app.json"); JSONObject b = modelo.getJSONObject("b"); JSONArray o = modelo.getJSONArray("ordem"); String id = null;
        for (java.util.Iterator<String> i = b.keys(); i.hasNext(); ) { String k = i.next(); JSONArray l = b.getJSONObject(k).getJSONArray("l"); for (int j = 0; j < l.length(); j++) if ("t".equals(l.getJSONArray(j).optString(0)) && "1/20".equals(l.getJSONArray(j).optString(5))) id = k; }
        assertTrue("tem a de 20", id != null); for (int i = 0; i < o.length(); i++) if (o.getJSONArray(i).getJSONArray(2).getJSONArray(0).getString(2).equals(id)) { final double alvo = o.getJSONArray(i).getDouble(0) - 70; ins.runOnMainSync(() -> v.irPara(alvo)); }
        Thread.sleep(2500); List<MsgCartao> l = new ArrayList<>(); MsgCartao[] k = {null}; ins.runOnMainSync(() -> { cartoes(v, l); for (MsgCartao x : l) { JSONArray q = desenho(x); for (int j = 0; q != null && j < q.length(); j++) if (q.optJSONArray(j) != null && "h".equals(q.optJSONArray(j).optString(0)) && q.optJSONArray(j).optDouble(5) > 5000) k[0] = x; } });
        assertTrue("cartão das 20", k[0] != null); foto("vinte-1"); int[] n = {0}; ins.runOnMainSync(() -> n[0] = k[0].fotosAbertas()); assertTrue("abertas no começo: " + n[0], n[0] >= 1 && n[0] <= 5);
        int[] p = new int[2]; ins.runOnMainSync(() -> k[0].getLocationOnScreen(p)); float y = p[1] + k[0].getHeight() * .45f, w = v.getWidth();
        for (int i = 0; i < 4; i++) { arrastar(w * .85f, y, -w * .7f, 0); Thread.sleep(900); }
        Thread.sleep(1200); foto("vinte-5"); ins.runOnMainSync(() -> n[0] = k[0].fotosAbertas()); assertTrue("abertas depois de deslizar: " + n[0], n[0] >= 3 && n[0] <= 7);
    }
}
