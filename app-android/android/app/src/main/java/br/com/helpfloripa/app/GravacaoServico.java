package br.com.helpfloripa.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import java.util.concurrent.atomic.AtomicInteger;

/** "Gravando áudio": mantém o microfone da mensagem de voz ligado com a tela apagada ou em outro app (GravadorPlugin). */
public class GravacaoServico extends Service {
    private static final String CANAL = "hf_gravacao";
    private static final int ID = 7330;
    private static volatile boolean quer;
    private static final AtomicInteger noCaminho = new AtomicInteger();

    static void ligar(Context c) {
        if (quer) return;
        quer = true; noCaminho.incrementAndGet();
        try { ContextCompat.startForegroundService(c, new Intent(c, GravacaoServico.class)); }
        catch (Exception e) { noCaminho.decrementAndGet(); quer = false; } // app no fundo: grava enquanto o Android deixar
    }
    static void desligar(Context c) {
        if (!quer) return;
        quer = false;
        // Parar com um pedido ainda no caminho fecharia o app: nesse caso ele mesmo se encerra ao chegar.
        if (noCaminho.get() <= 0) try { c.stopService(new Intent(c, GravacaoServico.class)); } catch (Exception ignored) {}
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        noCaminho.decrementAndGet();
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(CANAL) == null) {
            NotificationChannel ch = new NotificationChannel(CANAL, "Gravando áudio", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Aparece enquanto você grava uma mensagem de voz"); ch.setSound(null, null); ch.enableVibration(false);
            nm.createNotificationChannel(ch);
        }
        PendingIntent abrir = PendingIntent.getActivity(this, ID, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO)
            .setContentTitle("Gravando mensagem de voz").setContentText("Toque para voltar e enviar")
            .setOngoing(true).setSilent(true).setOnlyAlertOnce(true).setUsesChronometer(true).setWhen(System.currentTimeMillis())
            .setContentIntent(abrir).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE);
        try { ServiceCompat.startForeground(this, ID, b.build(), Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0); }
        catch (Exception e) { quer = false; }
        if (!quer) stopSelf(startId);
        return START_NOT_STICKY;
    }
    // Tirou o app dos recentes: a página que ia enviar não existe mais.
    @Override public void onTaskRemoved(Intent i) { quer = false; stopSelf(); super.onTaskRemoved(i); }
    @Override public IBinder onBind(Intent i) { return null; }
}
