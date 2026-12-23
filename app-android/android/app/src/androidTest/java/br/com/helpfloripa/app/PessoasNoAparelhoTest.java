package br.com.helpfloripa.app;

import static org.junit.Assert.*;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.HashMap;
import java.util.Map;
import org.junit.Test;
import org.junit.runner.RunWith;

/** A conversa vira "conversa com uma pessoa" no Android: a foto dela vai no lugar do ícone do app (23/12/2026). */
@RunWith(AndroidJUnit4.class)
public class PessoasNoAparelhoTest {
    private final Context ctx = InstrumentationRegistry.getInstrumentation().getTargetContext();

    @Test public void fotoDaPessoaNaNotificacao() throws Exception {
        InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(ctx.getPackageName(), "android.permission.POST_NOTIFICATIONS");
        Pessoas.esquecer(ctx);
        Notificador.criarCanais(ctx);
        // Uma "foto" já guardada, como a que o app baixa do Storage.
        String url = "https://firebasestorage.googleapis.com/teste-foto";
        Bitmap f = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(f); c.drawColor(Color.rgb(230, 120, 40));
        android.graphics.Paint p = new android.graphics.Paint(); p.setColor(Color.WHITE); c.drawCircle(96, 96, 40, p);
        java.lang.reflect.Method m = Notificador.class.getDeclaredMethod("arqFoto", String.class); m.setAccessible(true);
        java.io.File arq = (java.io.File) m.invoke(null, url); arq.getParentFile().mkdirs();
        try (java.io.FileOutputStream o = new java.io.FileOutputStream(arq)) { f.compress(Bitmap.CompressFormat.PNG, 100, o); }

        Map<String, String> d = new HashMap<>();
        d.put("tipo", "mensagem"); d.put("titulo", "Suelane Maria"); d.put("texto", "Kkkkkk"); d.put("de", "bbb222"); d.put("conversa", "aaa111_bbb222");
        d.put("foto", url); d.put("tk", "x"); d.put("acaoUrl", "https://exemplo.invalid"); d.put("u", "aaa111"); d.put("msg", "m1");
        Notificador.mensagem(ctx, d);
        android.app.NotificationManager nm = ctx.getSystemService(android.app.NotificationManager.class);
        Thread.sleep(2500);
        android.app.Notification n = null;
        for (android.service.notification.StatusBarNotification s : nm.getActiveNotifications()) if ("conv-aaa111_bbb222".equals(s.getTag())) n = s.getNotification();
        assertNotNull("notificação na tela", n);
        assertEquals("conv-aaa111_bbb222", n.getShortcutId());
        ShortcutInfoCompat a = null;
        for (ShortcutInfoCompat s : ShortcutManagerCompat.getDynamicShortcuts(ctx)) if (s.getId().equals("conv-aaa111_bbb222")) a = s;
        assertNotNull("conversa registrada", a);
        assertEquals("Suelane Maria", a.getShortLabel().toString());
        android.os.ParcelFileDescriptor fd = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("screencap -p /sdcard/pessoa-1.png"); fd.close();
        Thread.sleep(6000);

        // Reação no mesmo modelo.
        d.put("tipo", "reacao"); d.put("nome", "Suelane Maria"); d.put("tag", "reac-m1"); d.put("texto", "Reagiu com ❤️ à sua mensagem: oi"); d.put("url", "mensagens.html");
        Notificador.aviso(ctx, d); Thread.sleep(1500);
        n = null;
        for (android.service.notification.StatusBarNotification s : nm.getActiveNotifications()) if ("reac-m1".equals(s.getTag())) n = s.getNotification();
        assertNotNull(n); assertEquals("conv-aaa111_bbb222", n.getShortcutId());

        // Sair da conta: nada fica no celular.
        Notificador.esquecerTudo(ctx); Thread.sleep(500);
        assertTrue(ShortcutManagerCompat.getDynamicShortcuts(ctx).isEmpty());
    }

    @Test public void soIdDeConversa() {
        assertTrue(Pessoas.conversaOk("abcDEF123_xyz-9"));
        assertFalse(Pessoas.conversaOk("a&b=1")); assertFalse(Pessoas.conversaOk("../x")); assertFalse(Pessoas.conversaOk("")); assertFalse(Pessoas.conversaOk(null));
    }
}
