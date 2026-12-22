package br.com.helpfloripa.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.FirebaseFirestoreException;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Localização em tempo real (22/12/2026): a página só mandava a posição com o app à vista; bloqueou a tela ou foi para o
 * mapa, quem acompanhava via o ponto parado. Aqui o próprio app manda para locais_vivos/{id} (as mesmas gravações e regras
 * da página) até o fim do tempo, com uma notificação que mostra até quando e o botão "Parar".
 */
public class LocalVivoServico extends Service implements LocationListener {
    private static final String CANAL = "hf_local_vivo", PREFS = "hf_local_vivo", ACAO_PARAR = "hf.local.PARAR";
    private static final int ID = 7340;
    /** id do compartilhamento → até quando (ms). */
    private static final Map<String, Long> vivos = new ConcurrentHashMap<>();
    private static volatile String conta = "";
    private static final AtomicInteger noCaminho = new AtomicInteger();
    private static volatile LocalVivoServico rodando;

    static boolean iniciar(Context c, String id, long ate, String uid) {
        if (id == null || !id.matches("[A-Za-z0-9]{10,40}") || ate <= System.currentTimeMillis() || uid == null || uid.isEmpty()) return false;
        if (!temPermissao(c) || !LigacaoNativa.pronto(c, uid)) return false;
        if (!uid.equals(conta)) vivos.clear();
        conta = uid; vivos.put(id, ate);
        noCaminho.incrementAndGet();
        try { ContextCompat.startForegroundService(c, new Intent(c, LocalVivoServico.class)); return true; }
        catch (Exception e) { noCaminho.decrementAndGet(); vivos.remove(id); return false; }
    }
    /** Parou pela conversa (a página grava "parado"). */
    static void tirar(Context c, String id) { if (id != null) vivos.remove(id); acabarSeVazio(); }
    /** Saiu da conta: nada continua sendo mandado em nome dela. */
    static void tirarTudo() { vivos.clear(); acabarSeVazio(); }
    static Set<String> ativos() { return rodando == null && noCaminho.get() <= 0 ? new HashSet<>() : new HashSet<>(vivos.keySet()); }
    static Set<String> parados(Context c) { return new HashSet<>(c.getSharedPreferences(PREFS, MODE_PRIVATE).getStringSet("parados", new HashSet<>())); }

    private static boolean temPermissao(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }
    private static void acabarSeVazio() {
        new Handler(Looper.getMainLooper()).post(() -> {
            LocalVivoServico s = rodando;
            if (vivos.isEmpty() && s != null && noCaminho.get() <= 0) s.stopSelf(); // com um pedido no caminho, ele mesmo encerra
        });
    }

    private final Handler relogio = new Handler(Looper.getMainLooper());
    private LocationManager lm;
    private Location ultima, enviada;
    private long enviadaEm;
    private boolean ouvindo;

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        if (i != null && ACAO_PARAR.equals(i.getAction())) { pararPelaNotificacao(startId); return START_NOT_STICKY; }
        noCaminho.decrementAndGet();
        rodando = this;
        boolean ok = true;
        try { ServiceCompat.startForeground(this, ID, notificacao(), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0); }
        catch (Exception e) { ok = false; vivos.clear(); }
        if (!ok || vivos.isEmpty()) { stopSelf(startId); return START_NOT_STICKY; }
        if (!ouvindo) ouvir();
        else { enviadaEm = 0; if (ultima != null) mandar(ultima, true); }
        relogio.removeCallbacks(minuto); relogio.postDelayed(minuto, 15000);
        return START_NOT_STICKY;
    }

    @SuppressWarnings("MissingPermission")
    private void ouvir() {
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) return;
        for (String p : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) {
            try {
                if (!lm.getAllProviders().contains(p)) continue;
                lm.requestLocationUpdates(p, 5000, 0, this, Looper.getMainLooper());
                ouvindo = true;
                Location g = lm.getLastKnownLocation(p);
                if (g != null && System.currentTimeMillis() - g.getTime() < 60000 && melhor(g)) ultima = g;
            } catch (Exception ignored) {} // sem a localização exata, o GPS recusa e fica a da rede
        }
        if (ultima != null) mandar(ultima, true);
    }

    /** A posição da rede (centenas de metros) não passa na frente de um GPS de agora. */
    private boolean melhor(Location l) {
        return ultima == null || l.getTime() - ultima.getTime() > 20000 || l.getAccuracy() <= ultima.getAccuracy() * 1.5f;
    }
    @Override public void onLocationChanged(Location l) { if (l != null && melhor(l)) { ultima = l; mandar(l, false); } }
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override @SuppressWarnings("deprecation") public void onStatusChanged(String p, int s, android.os.Bundle b) {}

    /** Encerra o que venceu e, parado no lugar, confirma a posição de minuto em minuto. */
    private final Runnable minuto = new Runnable() {
        @Override public void run() {
            long agora = System.currentTimeMillis();
            boolean mudou = vivos.values().removeIf(a -> a <= agora);
            if (vivos.isEmpty() || !LigacaoNativa.pronto(LocalVivoServico.this, conta)) { vivos.clear(); stopSelf(); return; }
            if (mudou) avisar();
            if (ultima != null && agora - ultima.getTime() < 120000) mandar(ultima, agora - enviadaEm >= 55000);
            relogio.postDelayed(this, 15000);
        }
    };

    private void mandar(Location l, boolean forcar) {
        long agora = System.currentTimeMillis();
        if (!forcar) { float andou = enviada == null ? 999 : enviada.distanceTo(l); if (andou < 15 || agora - enviadaEm < 5000) return; }
        enviada = l; enviadaEm = agora;
        Map<String, Object> d = new HashMap<>();
        d.put("lat", Math.round(l.getLatitude() * 1e5) / 1e5); d.put("lng", Math.round(l.getLongitude() * 1e5) / 1e5);
        d.put("precisao", Math.round(l.getAccuracy())); d.put("rumo", l.hasBearing() ? Math.round(l.getBearing()) : 0);
        d.put("atualizadoEm", FieldValue.serverTimestamp());
        for (String id : new ArrayList<>(vivos.keySet())) {
            FirebaseFirestore.getInstance().collection("locais_vivos").document(id).update(d).addOnFailureListener(e -> {
                if (!(e instanceof FirebaseFirestoreException)) return;
                FirebaseFirestoreException.Code c = ((FirebaseFirestoreException) e).getCode();
                // Parado em outro aparelho, vencido ou com bloqueio entre os dois: não insiste.
                if (c == FirebaseFirestoreException.Code.PERMISSION_DENIED || c == FirebaseFirestoreException.Code.NOT_FOUND) { vivos.remove(id); acabarSeVazio(); }
            });
        }
    }

    private void pararPelaNotificacao(int startId) {
        List<String> ids = new ArrayList<>(vivos.keySet());
        vivos.clear();
        Set<String> p = parados(this); if (p.size() > 40) p.clear(); p.addAll(ids);
        getSharedPreferences(PREFS, MODE_PRIVATE).edit().putStringSet("parados", p).apply();
        for (String id : ids) {
            Map<String, Object> d = new HashMap<>(); d.put("parado", true); d.put("atualizadoEm", FieldValue.serverTimestamp());
            try { FirebaseFirestore.getInstance().collection("locais_vivos").document(id).update(d); } catch (Exception ignored) {}
        }
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        relogio.removeCallbacks(minuto);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        relogio.postDelayed(() -> { if (vivos.isEmpty() && noCaminho.get() <= 0) stopSelf(); }, 4000); // dá tempo de a gravação sair
    }

    private void avisar() { try { getSystemService(NotificationManager.class).notify(ID, notificacao()); } catch (Exception ignored) {} }
    private android.app.Notification notificacao() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(CANAL) == null) {
            NotificationChannel ch = new NotificationChannel(CANAL, "Localização em tempo real", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Aparece enquanto você compartilha a sua localização"); ch.setSound(null, null); ch.enableVibration(false);
            nm.createNotificationChannel(ch);
        }
        long ate = 0; for (long a : vivos.values()) ate = Math.max(ate, a);
        String texto = vivos.size() > 1 ? "Em " + vivos.size() + " conversas" : "Até " + new java.text.SimpleDateFormat("HH:mm", new Locale("pt", "BR")).format(new Date(ate));
        PendingIntent abrir = PendingIntent.getActivity(this, ID, MainActivity.abrirPagina(this, "rede.html?aba=mensagens").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent parar = PendingIntent.getService(this, ID + 1, new Intent(this, LocalVivoServico.class).setAction(ACAO_PARAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO)
            .setContentTitle("Compartilhando a sua localização").setContentText(texto)
            .setOngoing(true).setSilent(true).setOnlyAlertOnce(true).setContentIntent(abrir)
            .addAction(0, "Parar", parar)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE).build();
    }

    @Override
    public void onDestroy() {
        rodando = null; relogio.removeCallbacksAndMessages(null);
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
