package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.google.android.gms.tasks.Tasks;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.Source;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * A lista de Mensagens do app com o banco do emulador do Firebase (as MESMAS regras do site): _testes/emulador.sh, seed.mjs e
 * dados-msgs.mjs no computador, depois ./gradlew :app:connectedDebugAndroidTest -PnoAparelho com -P...class=br.com.helpfloripa.app.MensagensNoAparelhoTest
 * Fotos das telas em files/telas do app.
 */
@RunWith(AndroidJUnit4.class)
public class MensagensNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private Context c; private android.app.Activity t; private MsgLista l; private MsgDados d; private String uid;
    private final List<String> pediu = new ArrayList<>();

    @Before public void antes() throws Exception {
        c = ins.getTargetContext();
        if (FirebaseApp.getApps(c).isEmpty()) {
            FirebaseApp.initializeApp(c, new FirebaseOptions.Builder().setProjectId("demo-hf").setApiKey("teste").setApplicationId("1:1:android:1").build());
            FirebaseFirestore.getInstance().useEmulator("10.0.2.2", 8085);
            FirebaseAuth.getInstance().useEmulator("10.0.2.2", 9099);
        }
        uid = Tasks.await(FirebaseAuth.getInstance().signInWithEmailAndPassword("ana@teste.com", "teste123"), 60, TimeUnit.SECONDS).getUser().getUid();
        MsgDados.esquecer(c);
        // Janela do sistema por cima ("não está respondendo", comum no Android virtual) tomaria os toques.
        try (android.os.ParcelFileDescriptor x = ins.getUiAutomation().executeShellCommand("am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS")) {} catch (Exception ignored) {}
        t = ins.startActivitySync(new Intent().setClassName(c, "br.com.helpfloripa.app.TelaTeste").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
    private void montar(boolean escuro, boolean negocio) throws Exception {
        ins.runOnMainSync(() -> {
            d = new MsgDados(c, uid, () -> { if (l != null) l.pintar(); });
            try { d.pagina = new org.json.JSONObject("{\"temNegocio\":" + negocio + ",\"notas\":{\"linha\":\"Comprar tinta\",\"em\":" + System.currentTimeMillis() + ",\"tarefas\":2,\"atrasadas\":1},\"rascunhos\":{}}"); } catch (Exception ignored) {}
            l = new MsgLista(t, new MsgVisual(t, escuro), d, new MsgLista.Acoes() {
                public void conversa(String id) { pediu.add("conversa " + id); } public void nova() { pediu.add("nova"); } public void configuracoes() { pediu.add("config"); }
                public void suporte() { pediu.add("suporte"); } public void notas() { pediu.add("notas"); } public void tirarNotas() {}
                public void ligar(String conv, String o, String n, String f, boolean v) { pediu.add("ligar " + n + " " + v); }
                public boolean arrastoComecou(int lado) { pediu.add("arrasto " + lado); return true; } public void arrasto(float dx) {} public void arrastoFim(boolean vai, float v) { pediu.add("fim " + vai); }
            });
            t.setContentView(l); d.ligar();
        });
        esperar(() -> tem("Dani") || tem("Daniela"), "as conversas aparecem");
    }
    private void esperar(java.util.concurrent.Callable<Boolean> f, String o) throws Exception { for (int i = 0; i < 200; i++) { if (f.call()) return; Thread.sleep(200); } foto("falhou"); throw new AssertionError(o + " | na tela: " + textos()); }
    private String textos() { StringBuilder b = new StringBuilder(); ins.runOnMainSync(() -> juntar(l, b)); return b.toString(); }
    private static void juntar(View v, StringBuilder b) { if (!v.isShown()) return; if (v instanceof TextView) b.append(((TextView) v).getText()).append(" ¦ "); if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) juntar(((ViewGroup) v).getChildAt(i), b); }
    private boolean tem(String s) { return textos().contains(s); }
    private View achar(View v, String s) {
        if (!v.isShown()) return null;
        if (v instanceof TextView && ((TextView) v).getText().toString().contains(s) || v.getContentDescription() != null && v.getContentDescription().toString().startsWith(s)) return v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View r = achar(((ViewGroup) v).getChildAt(i), s); if (r != null) return r; }
        return null;
    }
    private void toque(String s, long ms) throws Exception {
        int[] p = new int[2]; View[] v = {null};
        ins.runOnMainSync(() -> { v[0] = achar(l, s); if (v[0] != null) { v[0].getLocationOnScreen(p); p[0] += v[0].getWidth() / 2; p[1] += v[0].getHeight() / 2; } });
        assertTrue("achou " + s + " em " + textos(), v[0] != null);
        long t0 = android.os.SystemClock.uptimeMillis();
        ins.sendPointerSync(MotionEvent.obtain(t0, t0, MotionEvent.ACTION_DOWN, p[0], p[1], 0)); Thread.sleep(ms);
        ins.sendPointerSync(MotionEvent.obtain(t0, android.os.SystemClock.uptimeMillis(), MotionEvent.ACTION_UP, p[0], p[1], 0)); Thread.sleep(700);
    }
    private void foto(String nome) throws Exception {
        Thread.sleep(1500);
        Bitmap b = ins.getUiAutomation().takeScreenshot(); if (b == null) return;
        File p = new File(c.getExternalFilesDir(null), "telas"); p.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(p, nome + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    private DocumentSnapshot conv(String outro) throws Exception { String[] p = {uid, outro}; java.util.Arrays.sort(p); return Tasks.await(FirebaseFirestore.getInstance().document("conversas/" + p[0] + "_" + p[1]).get(Source.SERVER), 30, TimeUnit.SECONDS); }
    private String uidDe(String nome) { for (java.util.Map.Entry<String, MsgDados.Perfil> x : d.perfis.entrySet()) if (x.getValue().nome.startsWith(nome)) return x.getKey(); return ""; }

    @Test public void lista() throws Exception {
        montar(true, true);
        esperar(() -> tem("Fixadas") && tem("Notas") && tem("Solicitações de mensagem"), "fixadas, Notas e solicitações");
        esperar(() -> tem("Guilherme Rocha quer conversar com você"), "só a solicitação que tem mensagem (chat só aberto não conta)");
        esperar(() -> tem("Eduardo Lima") && tem("Mensagem de voz") && tem("Chamada de voz perdida"), "as prévias");
        esperar(() -> tem("Você: "), "quem mandou a última fui eu"); // Daniela e Eduardo (dados-msgs.mjs)
        assertFalse("arquivada não aparece", tem("Helena"));
        assertFalse("negócio fica na outra aba", tem("Bruno Reparos"));
        foto("msg-1-escuro");
        toque("Negócios", 60);
        esperar(() -> tem("Bruno Reparos") && tem("Fica R$ 180"), "aba Negócios");
        esperar(() -> achar(l, "3") != null, "3 não lidas");
        foto("msg-2-negocios");
        toque("Bruno Reparos", 60);
        esperar(() -> !pediu.isEmpty() && pediu.get(0).startsWith("conversa "), "tocar abre a conversa");
        toque("Pessoal", 60);
        // seleção: silenciar e arquivar gravam no banco, com as regras do site
        toque("Fabiana Costa", 900);
        esperar(() -> achar(l, "Silenciar") != null, "segurar seleciona");
        foto("msg-3-selecao");
        toque("Silenciar", 60); String fabi = uidDe("Fabiana");
        esperar(() -> conv(fabi).get("silenciadaPara." + uid) != null, "silenciou no banco");
        toque("Arquivar", 60);
        esperar(() -> conv(fabi).get("arquivadaPara." + uid) != null && !tem("Fabiana"), "arquivou e saiu da lista");
        toque("Arquivadas", 60);
        esperar(() -> tem("Fabiana") && tem("Helena"), "está nas arquivadas");
        boolean[] v = {false}; ins.runOnMainSync(() -> v[0] = l.voltar());
        assertTrue("voltar sai do filtro", v[0]); esperar(() -> tem("Daniela"), "volta a todas");
        ins.runOnMainSync(() -> v[0] = l.voltar()); assertFalse("na lista, o voltar é da página", v[0]);
        toque("Notas", 60); assertEquals("notas", pediu.get(pediu.size() - 1));
        // dedo para o lado
        float y = l.getHeight() * .7f, x = l.getWidth() * .7f; long t0 = android.os.SystemClock.uptimeMillis();
        ins.sendPointerSync(MotionEvent.obtain(t0, t0, MotionEvent.ACTION_DOWN, x, y, 0));
        for (int i = 1; i <= 10; i++) ins.sendPointerSync(MotionEvent.obtain(t0, t0 + i * 20, MotionEvent.ACTION_MOVE, x - i * l.getWidth() * .06f, y, 0));
        ins.sendPointerSync(MotionEvent.obtain(t0, t0 + 220, MotionEvent.ACTION_UP, x - l.getWidth() * .6f, y, 0)); Thread.sleep(500);
        assertTrue("deslizou: " + pediu, pediu.contains("arrasto -1") && pediu.contains("fim true"));
    }
    @Test public void chamadas() throws Exception {
        montar(false, false);
        esperar(() -> achar(l, "Chamadas, 2 perdidas novas") != null, "o número no telefone da aba");
        foto("msg-4-claro");
        toque("Chamadas", 60);
        esperar(() -> tem("Recentes") && tem("Fabiana Costa") && tem(" chamadas · ") && tem("12 min"), "registro de chamadas");
        foto("msg-5-chamadas");
        toque("Chamada de vídeo para Eduardo", 60);
        assertEquals("ligar Eduardo Lima true", pediu.get(pediu.size() - 1));
        toque("Eduardo Lima", 60);
        // O histórico é uma janela por cima: confere o que está mesmo na tela.
        esperar(() -> { android.view.accessibility.AccessibilityNodeInfo r = ins.getUiAutomation().getRootInActiveWindow(); return r != null && !r.findAccessibilityNodeInfosByText("Tirar do registro").isEmpty(); }, "abre o histórico com a pessoa");
        foto("msg-6-historico");
        MsgDados.Conv[] nl = {null}; ins.runOnMainSync(() -> { for (MsgDados.Conv x : d.conversas) if (x.naoLida()) nl[0] = x; d.lendo(nl[0].id, null); assertTrue("abriu: sai do número na hora", d.lendoAgora(nl[0])); }); String idl = nl[0].id;
        esperar(() -> { boolean[] r = {false}; ins.runOnMainSync(() -> { for (MsgDados.Conv x : d.conversas) if (x.id.equals(idl)) r[0] = !x.naoLida(); }); return r[0]; }, "e o app grava a leitura mesmo sem a página");
        ins.sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK); Thread.sleep(800);
        toque("Pessoal", 60); toque("Chamadas", 60);
        esperar(() -> tem("Recentes"), "volta às chamadas"); ins.runOnMainSync(() -> assertEquals(0, d.perdidasNovas()));
    }
}
