package br.com.helpfloripa.app;

import android.app.Notification;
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
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * "Enviando 3 fotos para Ana · 45%" (24/12/2026, pedido do dono). A página envia (envio-fundo.js) e conta o andamento; aqui fica a
 * notificação, e o serviço não deixa o celular parar o envio com o app no fundo. Terminou: some. Não foi: fica o aviso, que abre a conversa.
 */
public class EnvioServico extends Service {
    private static final String CANAL = "hf_envio";
    private static final int ID = 7340;
    private static final class Envio { String titulo = "", texto = "", url = ""; int p; }
    private static final Map<String, Envio> andando = new LinkedHashMap<>();
    private static volatile boolean ligado;
    private static final AtomicInteger noCaminho = new AtomicInteger();

    /** estado: andando | ok | erro. Sempre na linha principal. */
    static void mudou(Context ctx, String id, String estado, String titulo, String texto, String url, int p) {
        Context c = ctx.getApplicationContext();
        if ("andando".equals(estado)) {
            Envio e = andando.get(id); boolean novo = e == null; if (novo) andando.put(id, e = new Envio());
            e.titulo = titulo; e.texto = texto; e.url = url; e.p = Math.max(0, Math.min(100, p));
            if (novo && !ligado) { ligado = true; noCaminho.incrementAndGet(); try { ContextCompat.startForegroundService(c, new Intent(c, EnvioServico.class)); } catch (Exception x) { noCaminho.decrementAndGet(); ligado = false; mostrar(c); } }
            else mostrar(c);
            return;
        }
        if (andando.remove(id) == null) return;
        if ("erro".equals(estado)) {
            canal(c);
            avisar(c, "envio-" + id, base(c, url, id.hashCode()).setContentTitle(titulo).setContentText(texto).setAutoCancel(true).build());
        }
        if (andando.isEmpty()) desligar(c); else mostrar(c);
    }
    private static void desligar(Context c) {
        ligado = false;
        // Parar com um pedido ainda no caminho fecharia o app: nesse caso ele mesmo se encerra ao chegar.
        if (noCaminho.get() <= 0) try { c.stopService(new Intent(c, EnvioServico.class)); } catch (Exception ignored) {}
        try { c.getSystemService(NotificationManager.class).cancel(ID); } catch (Exception ignored) {}
    }
    /** A página saiu ou recarregou: ninguém mais conta o andamento. */
    static void paginaNova(Context c) { if (!andando.isEmpty()) { andando.clear(); desligar(c.getApplicationContext()); } }

    private static void canal(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CANAL) != null) return;
        NotificationChannel ch = new NotificationChannel(CANAL, "Envio de fotos, vídeos e arquivos", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("Mostra o andamento do que você está enviando"); ch.setSound(null, null); ch.enableVibration(false); ch.setShowBadge(false); nm.createNotificationChannel(ch);
    }
    private static NotificationCompat.Builder base(Context c, String url, int cod) {
        Intent i = (url.isEmpty() ? new Intent(c, MainActivity.class) : MainActivity.abrirPagina(c, url)).setAction("hf.ENVIO." + cod).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return new NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO).setSilent(true).setOnlyAlertOnce(true)
            .setContentIntent(PendingIntent.getActivity(c, cod, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }
    private static Notification montar(Context c) {
        canal(c); Envio e = andando.isEmpty() ? new Envio() : andando.values().iterator().next(); int n = andando.size(), p = 0; for (Envio x : andando.values()) p += x.p;
        p = n == 0 ? 0 : p / n;
        return base(c, e.url, ID).setContentTitle(n > 1 ? "Enviando (" + n + ")" : e.titulo.isEmpty() ? "Enviando" : e.titulo).setContentText((e.texto.isEmpty() || n > 1 ? "" : e.texto + " · ") + p + "%")
            .setProgress(100, p, p == 0).setOngoing(true).setCategory(NotificationCompat.CATEGORY_PROGRESS).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE).build();
    }
    private static void mostrar(Context c) { if (!andando.isEmpty()) try { c.getSystemService(NotificationManager.class).notify(ID, montar(c)); } catch (Exception ignored) {} }
    private static void avisar(Context c, String tag, Notification n) { try { c.getSystemService(NotificationManager.class).notify(tag, ID, n); } catch (Exception ignored) {} }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        try { ServiceCompat.startForeground(this, ID, montar(this), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC : 0); }
        catch (Exception e) { ligado = false; }
        noCaminho.decrementAndGet(); // só depois do startForeground: parar antes dele fecharia o app
        if (!ligado) { stopSelf(startId); if (!andando.isEmpty()) mostrar(this); }
        return START_NOT_STICKY;
    }
    // Android 15+: o sistema limita o tempo deste tipo de serviço; o envio continua enquanto o app estiver aberto.
    @Override public void onTimeout(int startId, int tipo) { ligado = false; stopSelf(); }
    @Override public void onTaskRemoved(Intent i) { andando.clear(); ligado = false; stopSelf(); super.onTaskRemoved(i); }
    @Override public IBinder onBind(Intent i) { return null; }
}
