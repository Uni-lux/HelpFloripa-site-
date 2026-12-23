package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import android.app.Instrumentation;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.view.MotionEvent;
import android.service.notification.StatusBarNotification;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.util.HashMap;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Telas e toque das ligações num Android de verdade ou virtual (sem internet nem conta: o motor é de mentira).
 * Uso: ./gradlew :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=br.com.helpfloripa.app.LigacaoNoAparelhoTest
 * As fotos das telas ficam em files/telas do app.
 */
@RunWith(AndroidJUnit4.class)
public class LigacaoNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();
    private static final long LENTO = 5000; // o Android virtual sem aceleração demora a desenhar
    private Context c;
    // Um nome por rodada: ligação encerrada não volta a tocar por 2 minutos, nem no teste seguinte.
    private final String T1 = "t1-" + System.nanoTime(), T2 = "t2-" + System.nanoTime();

    @Before public void antes() throws Exception {
        c = ins.getTargetContext();
        for (String p : new String[]{"android.permission.POST_NOTIFICATIONS", "android.permission.RECORD_AUDIO", "android.permission.CAMERA"})
            try { ins.getUiAutomation().grantRuntimePermission(c.getPackageName(), p); } catch (Exception ignored) {}
        por("atual", null, null);
    }
    @After public void depois() throws Exception { por("atual", null, null); Chamadas.resolvida(c, T1); Chamadas.resolvida(c, T2); Thread.sleep(500); }

    private static void por(String campo, Object em, Object v) throws Exception { Field f = LigacaoNativa.class.getDeclaredField(campo); f.setAccessible(true); f.set(em, v); }
    private static Map<String, String> chegando(String id, String modo) {
        Map<String, String> d = new HashMap<>();
        d.put("chamada", id); d.put("de", "x"); d.put("conversa", "x_y"); d.put("modo", modo); d.put("nome", "Suelane Maria"); d.put("u", "y");
        return d;
    }
    private void foto(String nome) throws Exception {
        Bitmap b = null;
        for (int i = 0; b == null && i < 4; i++) { b = ins.getUiAutomation().takeScreenshot(); if (b == null) Thread.sleep(700); }
        if (b == null) return;
        File p = new File(c.getExternalFilesDir(null), "telas"); p.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(p, nome + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    private StatusBarNotification notificacao(int id) {
        for (StatusBarNotification n : c.getSystemService(NotificationManager.class).getActiveNotifications()) if (n.getId() == id) return n;
        return null;
    }
    private void esperar(java.util.concurrent.Callable<Boolean> f, String o) throws Exception {
        for (int i = 0; i < 100; i++) { if (f.call()) return; Thread.sleep(200); }
        throw new AssertionError(o);
    }

    @Test public void tocaUmaVezEPara() throws Exception {
        TocandoServico.tocar(c, chegando(T1, "video"));
        esperar(() -> notificacao(TocandoServico.ID) != null, "a notificação da ligação aparece");
        esperar(Toque::tocando, "toca");
        TocandoServico.tocar(c, chegando(T1, "video")); // aviso repetido
        assertTrue(TocandoServico.tocando(T1));
        TocandoServico.silenciar(c, T1);
        esperar(() -> !Toque.tocando(), "silenciar cala");
        Thread.sleep(800);
        assertTrue("mas a notificação continua, para ainda atender", notificacao(TocandoServico.ID) != null);
        Chamadas.resolvida(c, T1);
        esperar(() -> notificacao(TocandoServico.ID) == null, "acabou: a notificação sai");
        TocandoServico.tocar(c, chegando(T1, "video")); // aviso atrasado
        Thread.sleep(800);
        assertFalse("ligação que acabou não volta a tocar", Toque.tocando());
        // Começou e acabou no mesmo instante: o app não pode cair (serviço pedido e nunca mostrado).
        TocandoServico.tocar(c, chegando(T2, "audio")); Chamadas.resolvida(c, T2);
        Thread.sleep(2500);
        assertEquals(null, notificacao(TocandoServico.ID));
        assertFalse(Toque.tocando());
    }

    @Test public void telaRecebida() throws Exception {
        for (String modo : new String[]{"video", "audio"}) {
            c.startActivity(ChamadaActivity.intent(c, chegando("t" + modo, modo)));
            esperar(() -> ChamadaActivity.mostrando("t" + modo), "a tela abre");
            Thread.sleep(LENTO); foto("recebida-" + modo);
            ChamadaActivity.fechar("t" + modo); Thread.sleep(700);
        }
    }

    @Test public void telaEmLigacao() throws Exception {
        Constructor<?> k = LigacaoNativa.class.getDeclaredConstructors()[0]; k.setAccessible(true);
        LigacaoNativa l = (LigacaoNativa) k.newInstance(c, "e1", "y", "x", "x_y", "Suelane Maria", "", false, true);
        por("atual", null, l);
        c.startActivity(new Intent(c, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        esperar(() -> EmLigacaoActivity.naFrente, "a tela abre");
        Thread.sleep(LENTO); foto("chamando");
        l.inicio = System.currentTimeMillis() - 125000; l.fase = LigacaoNativa.Fase.CONECTADA;
        Thread.sleep(LENTO); foto("conectada");
        l.mic = false; l.saida = "alto"; l.outroMic = false; l.aviso = "Suelane silenciou o microfone"; l.qualidade = 1; l.cam = true;
        Thread.sleep(LENTO); foto("mudo-alto-avisos");
        l.inicio = 0; l.aviso = "Sem resposta"; l.fase = LigacaoNativa.Fase.FIM; l.fim = "perdida"; l.cam = false; por("terminou", l, true);
        Thread.sleep(LENTO); foto("sem-resposta");
    }

    private LigacaoNativa ligacao(String id, boolean video) throws Exception {
        Constructor<?> k = LigacaoNativa.class.getDeclaredConstructors()[0]; k.setAccessible(true);
        LigacaoNativa l = (LigacaoNativa) k.newInstance(c, id, "y", "x", "x_y", "Suelane Maria", "", video, true);
        por("atual", null, l);
        return l;
    }
    private static void som(LigacaoNativa l, boolean liga) throws Exception {
        java.lang.reflect.Method m = LigacaoNativa.class.getDeclaredMethod("audioLigacao", boolean.class); m.setAccessible(true); m.invoke(l, liga);
    }
    /** Chamando, sem conversa ainda: o modo de ligação e o Viva-voz continuam valendo depois dos 6 s em que o Android os desfazia. */
    @Test public void vivaVozChamando() throws Exception {
        android.media.AudioManager am = c.getSystemService(android.media.AudioManager.class);
        LigacaoNativa l = ligacao("s1", false);
        c.startActivity(new Intent(c, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        esperar(() -> EmLigacaoActivity.naFrente, "a tela abre");
        java.lang.reflect.Method toca = LigacaoNativa.class.getDeclaredMethod("tocarChamando", boolean.class); toca.setAccessible(true);
        ins.runOnMainSync(() -> { try { som(l, true); toca.invoke(l, true); l.usarSaida("alto"); } catch (Exception x) { throw new RuntimeException(x); } });
        for (int i = 0; i < 28; i++) {
            Thread.sleep(500);
            assertEquals("modo de ligação aos " + i / 2 + " s", android.media.AudioManager.MODE_IN_COMMUNICATION, am.getMode());
            if (i > 2 && android.os.Build.VERSION.SDK_INT >= 31) assertEquals("alto-falante aos " + i / 2 + " s", android.media.AudioDeviceInfo.TYPE_BUILTIN_SPEAKER, am.getCommunicationDevice().getType());
            if (i == 14) ins.runOnMainSync(() -> { try { toca.invoke(l, false); } catch (Exception x) { throw new RuntimeException(x); } }); // atendeu, conectando
        }
        ins.runOnMainSync(() -> { try { som(l, false); } catch (Exception x) { throw new RuntimeException(x); } });
        assertEquals(android.media.AudioManager.MODE_NORMAL, am.getMode());
    }
    /** A janelinha do Android é desenhada pelo SystemUI, que a imagem de teste "atd" não tem (nela vale a do app). */
    private boolean temSystemUi() {
        try { c.getPackageManager().getPackageInfo("com.android.systemui", 0); return true; } catch (Exception e) { return false; }
    }
    /** Minimizar: voz = pílula dentro do app; vídeo = janelinha do Android e, fechada ela, a janelinha do app. Tocar volta. */
    @Test public void minimizar() throws Exception {
        for (String caso : new String[]{"voz", "janelinha", "sem-janelinha"}) {
            final boolean video = !"voz".equals(caso);
            ins.getUiAutomation().executeShellCommand("appops set " + c.getPackageName() + " PICTURE_IN_PICTURE " + ("sem-janelinha".equals(caso) ? "ignore" : "allow")).close();
            LigacaoNativa l = ligacao("m" + caso, video);
            c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
            Thread.sleep(1500);
            for (int i = 0; i < 60 && !MainActivity.naFrente; i++) Thread.sleep(1000); // a página demora no Android virtual
            esperar(() -> MainActivity.naFrente, "o app abre");
            // A página cai no Android virtual e o app reabre a cada meio minuto, no meio dos toques: aqui ela sai da frente.
            ins.runOnMainSync(() -> { android.webkit.WebView w = MainActivity.aberta().getBridge().getWebView(); ((android.view.ViewGroup) w.getParent()).removeView(w); w.destroy(); });
            Thread.sleep(LENTO);
            l.inicio = System.currentTimeMillis() - 31000; l.fase = LigacaoNativa.Fase.CONECTADA;
            EmLigacaoActivity a = (EmLigacaoActivity) ins.startActivitySync(new Intent(c, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            esperar(() -> EmLigacaoActivity.naFrente && JanelaNoApp.vista() == null, "na tela da ligação não há pílula");
            Thread.sleep(2000);
            java.lang.reflect.Method volta = EmLigacaoActivity.class.getDeclaredMethod("voltar"); volta.setAccessible(true);
            ins.runOnMainSync(() -> { try { volta.invoke(a); } catch (Exception x) { throw new RuntimeException(x); } });
            if (video && JanelaPip.permitida(c) && temSystemUi()) {
                esperar(() -> EmLigacaoActivity.naJanelinha, "a janelinha do Android abre");
                esperar(() -> MainActivity.naFrente, "e o app fica embaixo");
                Thread.sleep(LENTO); foto("minimizada-android");
                assertTrue("continua na janelinha", a.isInPictureInPictureMode());
                assertEquals("sem as duas ao mesmo tempo", null, JanelaNoApp.vista());
                ins.runOnMainSync(() -> a.moveTaskToBack(true)); // fechada no X
            }
            esperar(() -> MainActivity.naFrente && JanelaNoApp.vista() != null && JanelaNoApp.vista().getVisibility() == android.view.View.VISIBLE, "a ligação minimizada aparece no app: " + caso);
            Thread.sleep(LENTO); foto("minimizada-" + caso);
            if (video) {
                tocarAte("Desligar o microfone", () -> !l.mic && botao("Ligar o microfone") != null);
                Thread.sleep(LENTO); foto("minimizada-mudo-" + caso);
                tocarAte("Ligar o microfone", () -> l.mic);
                esperar(() -> botao("Desligar a câmera") != null || botao("Ligar a câmera") != null, "botão da câmera");
                assertEquals("os botões não abrem a tela", false, EmLigacaoActivity.naFrente);
            } else {
                tocarAte("Desligar o microfone", () -> !l.mic && botao("Ligar o microfone") != null);
                Thread.sleep(LENTO); foto("minimizada-voz-mudo");
                assertFalse("silenciar não desliga nem abre a tela", l.terminou() || EmLigacaoActivity.naFrente);
                tocarAte("Ligar o microfone", () -> l.mic);
                android.view.View fim = botao("Encerrar a ligação");
                tocarEm(fim); Thread.sleep(1500); foto("minimizada-dica");
                assertFalse("um toque não desliga", l.terminou());
                arrastar(fim, 40, true); Thread.sleep(1000);
                assertFalse("arrastar pouco não desliga", l.terminou());
                assertEquals("e o botão volta", 0f, fim.getTranslationX(), .5f);
                arrastar(fim, 100, false); Thread.sleep(LENTO); assertTrue("o botão acompanha o dedo", fim.getTranslationX() < -100); foto("minimizada-arrastando");
                assertFalse(l.terminou());
                soltar(MotionEvent.ACTION_CANCEL); Thread.sleep(1000);
                assertFalse("gesto interrompido não desliga", l.terminou());
            }
            ins.runOnMainSync(() -> JanelaNoApp.vista().performClick());
            esperar(() -> EmLigacaoActivity.naFrente && JanelaNoApp.vista() == null, "tocar volta para a ligação");
            por("terminou", l, true); l.fase = LigacaoNativa.Fase.FIM;
            ins.runOnMainSync(a::finish);
            esperar(() -> !EmLigacaoActivity.aVista, "a tela fecha");
            Thread.sleep(1000);
            assertEquals("acabou: nada fica no app", null, JanelaNoApp.vista());
        }
    }

    private float dedoX, dedoY; private long dedoEm;
    private static android.view.View botao(String nome) { return achar(JanelaNoApp.vista(), nome); }
    private static android.view.View achar(android.view.View v, String nome) {
        if (v == null) return null;
        if (nome.contentEquals(v.getContentDescription() == null ? "" : v.getContentDescription())) return v;
        if (v instanceof android.view.ViewGroup) for (int i = 0; i < ((android.view.ViewGroup) v).getChildCount(); i++) { android.view.View r = achar(((android.view.ViewGroup) v).getChildAt(i), nome); if (r != null) return r; }
        return null;
    }
    private void dedo(int acao, float x, float y) {
        if (acao == MotionEvent.ACTION_DOWN) dedoEm = android.os.SystemClock.uptimeMillis();
        dedoX = x; dedoY = y;
        MotionEvent m = MotionEvent.obtain(dedoEm, android.os.SystemClock.uptimeMillis(), acao, x, y, 0);
        ins.runOnMainSync(() -> MainActivity.aberta().getWindow().getDecorView().dispatchTouchEvent(m)); m.recycle();
    }
    private void soltar(int acao) { dedo(acao, dedoX, dedoY); }
    private static float[] meio(android.view.View v) { int[] o = new int[2]; v.getLocationInWindow(o); return new float[]{o[0] + v.getWidth() / 2f, o[1] + v.getHeight() / 2f}; }
    private void tocarEm(android.view.View v) throws Exception { assertTrue("o botão existe", v != null); float[] p = meio(v); dedo(MotionEvent.ACTION_DOWN, p[0], p[1]); Thread.sleep(60); soltar(MotionEvent.ACTION_UP); Thread.sleep(300); }
    /** No Android virtual a página (WebView) cai e o app reabre a cada meio minuto: só repete o toque se foi isso que o engoliu. */
    private void tocarAte(String nome, java.util.concurrent.Callable<Boolean> f) throws Exception {
        for (int vez = 0; vez < 4; vez++) {
            esperar(() -> botao(nome) != null && botao(nome).isShown() && botao(nome).getWidth() > 0, "botão à vista: " + nome);
            MainActivity antes = MainActivity.aberta(); float[] p = meio(botao(nome));
            tocarEm(botao(nome));
            for (int i = 0; i < 20; i++) { if (f.call()) return; Thread.sleep(200); }
            assertTrue("o toque valeu: " + nome + " em " + p[0] + "," + p[1], antes != MainActivity.aberta());
        }
        throw new AssertionError(nome);
    }
    private void arrastar(android.view.View v, int dp, boolean solta) throws Exception {
        float d = c.getResources().getDisplayMetrics().density * dp; float[] p = meio(v);
        dedo(MotionEvent.ACTION_DOWN, p[0], p[1]);
        for (int i = 1; i <= 8; i++) { dedo(MotionEvent.ACTION_MOVE, p[0] - d * i / 8, p[1]); Thread.sleep(20); }
        if (solta) soltar(MotionEvent.ACTION_UP);
    }
    /** Arrastar até o fim desliga de verdade. */
    @Test public void arrastarDesliga() throws Exception {
        c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        for (int i = 0; i < 6 && !MainActivity.naFrente; i++) Thread.sleep(10000);
        LigacaoNativa l = ligacao("arr", false);
        l.inicio = System.currentTimeMillis() - 31000; l.fase = LigacaoNativa.Fase.CONECTADA;
        JanelaNoApp.conferir();
        esperar(() -> JanelaNoApp.vista() != null && JanelaNoApp.vista().getVisibility() == android.view.View.VISIBLE, "a pílula aparece");
        Thread.sleep(LENTO);
        arrastar(botao("Encerrar a ligação"), 100, true);
        esperar(l::terminou, "desligou");
        esperar(() -> JanelaNoApp.vista() == null, "a pílula sai");
    }
    /** "Ligar de volta" da chamada perdida: nada de Mensagens no caminho; já em ligação, só mostra a tela dela. */
    @Test public void retornarVaiDireto() throws Exception {
        LigacaoNativa l = ligacao("ret", false);
        Map<String, String> d = chegando(T1, "audio");
        RetornoActivity.botao(c, d, "perdida-x", 991).send();
        esperar(() -> EmLigacaoActivity.naFrente, "abre a tela da ligação");
        assertFalse(RetornoActivity.aberta);
        por("terminou", l, true); l.fase = LigacaoNativa.Fase.FIM;
    }

    /** O vídeo aparece de verdade (tela cheia e quadro pequeno) e troca de tamanho sem sumir: vídeo preto foi o defeito mais comum. */
    @Test public void videoAparece() throws Exception {
        org.webrtc.PeerConnectionFactory.initialize(org.webrtc.PeerConnectionFactory.InitializationOptions.builder(c).createInitializationOptions());
        Constructor<?> k = LigacaoNativa.class.getDeclaredConstructors()[0]; k.setAccessible(true);
        LigacaoNativa l = (LigacaoNativa) k.newInstance(c, "v1", "y", "x", "x_y", "Suelane Maria", "", true, true);
        por("atual", null, l);
        android.app.Activity a = ins.startActivitySync(new Intent(c, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        final TelaVideo[] t = new TelaVideo[2];
        ins.runOnMainSync(() -> {
            android.widget.FrameLayout f = new android.widget.FrameLayout(a); f.setElevation(60);
            t[0] = new TelaVideo(a, LigacaoNativa.contextoEgl()); t[1] = new TelaVideo(a, LigacaoNativa.contextoEgl()); t[1].cantos(30);
            f.addView(t[0], new android.widget.FrameLayout.LayoutParams(-1, -1)); f.addView(t[1], new android.widget.FrameLayout.LayoutParams(220, 320));
            a.addContentView(f, new android.view.ViewGroup.LayoutParams(-1, -1));
        });
        // Azul na tela cheia, vermelho no quadro (Y, U, V), quadros em pé (rotação 90) como os da câmera do celular.
        for (int i = 0; i < 40; i++) { quadro(t[0], 41, 240, 110); quadro(t[1], 82, 90, 240); Thread.sleep(120); }
        Thread.sleep(LENTO); foto("video");
        Bitmap b = ins.getUiAutomation().takeScreenshot();
        int grande = b.getPixel(b.getWidth() / 2, b.getHeight() / 2), peq = b.getPixel(110, 160);
        assertTrue("azul na tela cheia: " + Integer.toHexString(grande), android.graphics.Color.blue(grande) > 150 && android.graphics.Color.red(grande) < 90);
        assertTrue("vermelho no quadro: " + Integer.toHexString(peq), android.graphics.Color.red(peq) > 150 && android.graphics.Color.blue(peq) < 90);
        ins.runOnMainSync(() -> { t[0].soltar(); t[1].soltar(); a.finish(); });
        Thread.sleep(1000);
    }
    private static void quadro(TelaVideo t, int y, int u, int v) {
        org.webrtc.JavaI420Buffer b = org.webrtc.JavaI420Buffer.allocate(320, 240);
        cheio(b.getDataY(), y); cheio(b.getDataU(), u); cheio(b.getDataV(), v);
        org.webrtc.VideoFrame f = new org.webrtc.VideoFrame(b, 90, System.nanoTime());
        t.onFrame(f); f.release();
    }
    private static void cheio(java.nio.ByteBuffer b, int v) { for (int i = 0; i < b.capacity(); i++) b.put(i, (byte) v); }
}
