package br.com.helpfloripa.app;

import static org.junit.Assert.*;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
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
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** O editor do Flash com o que a página manda de verdade: saida/flash-modelo*.json (t-flash-nativo.mjs painel e lote) em files/ do app. Fotos em files/telas. */
@RunWith(AndroidJUnit4.class)
public class FlashNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private Context c; private android.app.Activity t; private EditorFlash v; private final List<JSONObject> foi = new ArrayList<>(); private float d;

    @Before public void antes() { c = ins.getTargetContext(); try (android.os.ParcelFileDescriptor x = ins.getUiAutomation().executeShellCommand("am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS")) {} catch (Exception ignored) {} }
    @After public void depois() { if (t != null) ins.runOnMainSync(() -> { if (v != null) v.soltar(); t.finish(); }); }
    private JSONObject modelo(String arq) throws Exception { return new JSONObject(new String(Files.readAllBytes(new File(c.getFilesDir(), arq).toPath()), StandardCharsets.UTF_8)); }
    private void montar(JSONObject m) throws Exception {
        t = ins.startActivitySync(new Intent().setClassName(c, "br.com.helpfloripa.app.TelaTeste").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); d = c.getResources().getDisplayMetrics().density;
        ins.runOnMainSync(() -> { v = new EditorFlash(t, (o, b) -> foi.add(o), new JSONArray(java.util.Arrays.asList("#ffffff", "#111111", "#ffd60a", "#ff8a00", "#ff3d7f", "#00adee", "#38ef7d", "#8e2de2")), new JSONArray(java.util.Arrays.asList("Moderna", "Clássica", "Neon", "Máquina", "Forte", "Manuscrita"))); v.setFitsSystemWindows(true); t.getWindow().setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE); t.setContentView(v); });
        Thread.sleep(700); ins.runOnMainSync(() -> v.receber(m)); Thread.sleep(3000);
    }
    private void foto(String nome) throws Exception { Thread.sleep(900); Bitmap b = ins.getUiAutomation().takeScreenshot(); if (b == null) return; File p = new File(c.getExternalFilesDir(null), "telas"); p.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(p, nome + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 90, o); } }
    private JSONObject ultimo(String acao) { for (int i = foi.size() - 1; i >= 0; i--) if (acao.equals(foi.get(i).optString("acao"))) return foi.get(i); return null; }
    private View achar(View x, String nome) { if (nome.contentEquals(x.getContentDescription() == null ? "" : x.getContentDescription()) || (x instanceof android.widget.TextView && nome.contentEquals(((android.widget.TextView) x).getText()))) return x.isShown() ? x : null; if (x instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) x).getChildCount(); i++) { View r = achar(((ViewGroup) x).getChildAt(i), nome); if (r != null) return r; } return null; }
    private void apertar(String nome) throws Exception { boolean[] r = {false}; ins.runOnMainSync(() -> { View x = achar(v, nome); if (x != null) r[0] = x.performClick(); }); assertTrue("achou " + nome, r[0]); Thread.sleep(500); }
    private EditorPalco palco() { return (EditorPalco) v.getChildAt(0); }
    private float[] ponto(double x, double y) { int[] p = new int[2]; palco().getLocationOnScreen(p); return new float[]{p[0] + (float) x * palco().getWidth(), p[1] + (float) y * palco().getHeight()}; }
    private void ev(long t0, int a, float[]... p) {
        MotionEvent.PointerProperties[] q = new MotionEvent.PointerProperties[p.length]; MotionEvent.PointerCoords[] k = new MotionEvent.PointerCoords[p.length]; for (int i = 0; i < p.length; i++) { q[i] = new MotionEvent.PointerProperties(); q[i].id = i; q[i].toolType = MotionEvent.TOOL_TYPE_FINGER; k[i] = new MotionEvent.PointerCoords(); k[i].x = p[i][0]; k[i].y = p[i][1]; k[i].pressure = 1; k[i].size = 1; }
        MotionEvent e = MotionEvent.obtain(t0, SystemClock.uptimeMillis(), a, p.length, q, k, 0, 0, 1, 1, 0, 0, android.view.InputDevice.SOURCE_TOUCHSCREEN, 0); ins.sendPointerSync(e); e.recycle();
    }
    private void arrastar(float[] a, float[] b, boolean soltar) { long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, a); for (int i = 1; i <= 12; i++) ev(t0, MotionEvent.ACTION_MOVE, new float[]{a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12}); if (soltar) ev(t0, MotionEvent.ACTION_UP, b); }
    private void toque(float[] a) { long t0 = SystemClock.uptimeMillis(); ev(t0, MotionEvent.ACTION_DOWN, a); ev(t0, MotionEvent.ACTION_UP, a); }
    private JSONObject item(JSONObject m, String tp) { JSONArray l = m.optJSONArray("itens"); for (int i = 0; i < l.length(); i++) if (tp.equals(l.optJSONObject(i).optString("tp"))) return l.optJSONObject(i); throw new AssertionError(tp); }

    /** Da câmera para o editor: a foto fica na tela, igual à do editor, e só sai quando ele já está com ela (26/12/2026). */
    @Test public void espera() throws Exception {
        t = ins.startActivitySync(new Intent().setClassName(c, "br.com.helpfloripa.app.TelaTeste").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); d = c.getResources().getDisplayMetrics().density;
        Bitmap b = Bitmap.createBitmap(900, 1600, Bitmap.Config.ARGB_8888); b.eraseColor(0xFF2255AA); android.graphics.Canvas k = new android.graphics.Canvas(b); android.graphics.Paint q = new android.graphics.Paint(); q.setColor(0xFFFFCC33); k.drawCircle(450, 500, 200, q);
        java.io.ByteArrayOutputStream z = new java.io.ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.JPEG, 90, z); String u = "data:image/jpeg;base64," + android.util.Base64.encodeToString(z.toByteArray(), android.util.Base64.NO_WRAP);
        ins.runOnMainSync(() -> { EsperaFlash.guardar(b, true, 1); /* true = prazo de 45 s: o Android virtual passa dos 12 */ EsperaFlash.abrir(t); }); assertTrue(EsperaFlash.aberta()); foto("espera-1"); Bitmap antes = ins.getUiAutomation().takeScreenshot();
        ins.runOnMainSync(() -> { v = new EditorFlash(t, (o, g) -> foi.add(o), new JSONArray(java.util.Arrays.asList("#ffffff")), new JSONArray(java.util.Arrays.asList("a", "b", "c", "d", "e", "f"))); ((android.view.ViewGroup) t.findViewById(android.R.id.content)).addView(v); });
        Thread.sleep(900); assertTrue("o editor vazio não tira a foto", EsperaFlash.aberta()); foto("espera-2");
        JSONObject e = new JSONObject().put("modo", "foto").put("com", "foto").put("pos", new JSONArray(java.util.Arrays.asList(1, 0, 0))).put("filtro", 0).put("pub", new JSONArray(java.util.Arrays.asList("Compartilhar", 1, 0))).put("quem", new JSONArray(java.util.Arrays.asList("Todos", 0, "Quem vê"))).put("hist", new JSONObject());
        ins.runOnMainSync(() -> { try { v.receber(new JSONObject().put("e", e).put("foto", new JSONObject().put("u", u).put("w", 900).put("h", 1600))); } catch (Exception x) { throw new RuntimeException(x); } });
        for (int i = 0; i < 80 && EsperaFlash.aberta(); i++) Thread.sleep(100); assertFalse("saiu quando a foto chegou", EsperaFlash.aberta()); Bitmap depois = ins.getUiAutomation().takeScreenshot(); foto("espera-3"); // na hora: não pode haver um instante vazio
        // Mesma imagem no mesmo lugar: a borda do círculo não anda.
        if (antes != null && depois != null) { int y = Math.round(antes.getHeight() * .3f); int x1 = borda(antes, y), x2 = borda(depois, y); assertTrue("achou " + x1, x1 > 0); assertTrue(x1 + " → " + x2, Math.abs(x1 - x2) <= 3); }
        // Sem resposta nenhuma, o voltar tira.
        ins.runOnMainSync(() -> { EsperaFlash.guardar(null, true, 1); EsperaFlash.abrir(t); }); assertTrue(EsperaFlash.aberta()); ins.runOnMainSync(() -> EsperaFlash.tirar(true)); assertFalse(EsperaFlash.aberta());
    }
    private static int borda(Bitmap s, int y) { Bitmap b = s.copy(Bitmap.Config.ARGB_8888, false); for (int x = 0; x < b.getWidth(); x++) { int c = b.getPixel(x, y); if (android.graphics.Color.red(c) > 200 && android.graphics.Color.blue(c) < 120) return x; } return -1; }

    @Test public void editor() throws Exception {
        JSONObject m = modelo("flash-modelo.json"); montar(m); foto("flash-1"); assertNotNull(ultimo("medidas"));
        JSONObject x = item(m, "tx"), q = item(m, "in"), h = item(m, "fig");
        arrastar(ponto(x.optDouble("x"), x.optDouble("y")), ponto(.5, .6), true); Thread.sleep(400); JSONObject o = ultimo("mexeu"); assertEquals(x.optString("i"), o.optString("i")); assertEquals(.6, o.optDouble("y"), .03); assertEquals(.5, o.optDouble("x"), .01); assertFalse(o.has("f"));
        // pinça e giro: o 2º dedo fora da figurinha
        long t0 = SystemClock.uptimeMillis(); float[] c0 = ponto(.5, .6), c1 = {c0[0] + 90 * d, c0[1]}; ev(t0, MotionEvent.ACTION_DOWN, c0); ev(t0, MotionEvent.ACTION_POINTER_DOWN | (1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT), c0, c1);
        for (int i = 1; i <= 10; i++) ev(t0, MotionEvent.ACTION_MOVE, c0, new float[]{c0[0] + 90 * d + 4 * d * i, c0[1] + 5 * d * i}); ev(t0, MotionEvent.ACTION_POINTER_UP | (1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT), c0, new float[]{c0[0] + 130 * d, c0[1] + 50 * d}); ev(t0, MotionEvent.ACTION_UP, c0); Thread.sleep(400);
        o = ultimo("mexeu"); assertTrue("aumentou " + o, o.optDouble("f") > 1.2); assertTrue("girou " + o, o.optDouble("r") > 8);
        toque(ponto(h.optDouble("x"), h.optDouble("y"))); Thread.sleep(500); assertEquals(h.optString("i"), ultimo("tocar").optString("i"));
        // lixeira
        float[] lixo = ponto(.5, 1); lixo[1] -= 48 * d; arrastar(ponto(q.optDouble("x"), q.optDouble("y")), lixo, false); foto("flash-2-lixo"); ev(SystemClock.uptimeMillis(), MotionEvent.ACTION_UP, lixo); Thread.sleep(400); assertEquals(q.optString("i"), ultimo("apagar").optString("i"));
        // foto: dois toques e zoom
        apertar("Filtros"); foto("flash-3-filtros"); apertar("Filtro Cinema"); Thread.sleep(2500); foto("flash-4-cinema"); assertEquals(7, ultimo("filtro").optInt("n")); boolean[] r = {false}; ins.runOnMainSync(() -> r[0] = v.voltar()); assertTrue("voltar fecha os filtros", r[0]); ins.runOnMainSync(() -> r[0] = v.voltar()); assertFalse("depois é com a página", r[0]);
        apertar("Desenhar"); apertar("Neon"); arrastar(ponto(.2, .3), ponto(.8, .45), true); Thread.sleep(400); o = ultimo("traco"); assertEquals("neon", o.optString("m")); assertTrue(o.optJSONArray("p").length() >= 12); foto("flash-5-pincel"); apertar("Pronto");
    }
    @Test public void escrever() throws Exception {
        montar(modelo("flash-modelo.json")); apertar("Escrever na foto"); Thread.sleep(1500); ins.sendStringSync("Praia hoje"); Thread.sleep(500); apertar("Neon"); apertar("Cor 3"); foto("flash-6-texto"); apertar("Fundo atrás do texto: sem"); foto("flash-7-fundo"); apertar("Pronto"); JSONObject o = ultimo("texto"); assertEquals("Praia hoje", o.optString("t")); assertEquals(2, o.optInt("l")); assertEquals("#ffd60a", o.optString("c")); assertEquals(1, o.optInt("f"));
        JSONObject m = new JSONObject().put("e", new JSONObject(ultimoEstado()).put("modo", "texto").put("com", "").put("fundo", new JSONArray(java.util.Arrays.asList("#8e2de2", "#4a00e0"))).put("corT", "#ffffff").put("letra", 1).put("txt", "Olha a promoção de hoje")); ins.runOnMainSync(() -> v.receber(m)); Thread.sleep(900); foto("flash-8-modotexto");
        ins.runOnMainSync(() -> { for (int i = 0; i < v.getChildCount(); i++) { View x = v.getChildAt(i); if (x.isShown()) android.util.Log.i("HFFlash", i + " " + x.getClass().getSimpleName() + " " + x.getWidth() + "x" + x.getHeight() + " a" + x.getAlpha() + " " + x.getBackground()); } android.util.Log.i("HFFlash", "janela com foco " + t.hasWindowFocus() + " " + t.getWindow().getAttributes().dimAmount); });
    }
    private String ultimoEstado() throws Exception { return modelo("flash-modelo.json").optJSONObject("e").toString(); }
    @Test public void lote() throws Exception { montar(modelo("flash-modelo-lote.json")); foto("flash-9-lote"); JSONObject m = new JSONObject().put("e", new JSONObject(modelo("flash-modelo-lote.json").optJSONObject("e").toString()).put("com", "").put("tira", JSONObject.NULL).put("rasc", "Rascunhos · 2").put("pub", new JSONArray("[\"Compartilhar\",0,0]"))).put("itens", new JSONArray()); ins.runOnMainSync(() -> v.receber(m)); Thread.sleep(900); foto("flash-10-vazio"); }
}
