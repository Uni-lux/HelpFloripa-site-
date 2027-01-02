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
 * Corridas (02/01/2027): com um pedido aceito, manda também a posição de quem leva para corridas/{id}.pos, com a tela apagada
 * ou com o Waze na frente. Acaba sozinho quando o pedido termina (as regras recusam) ou quando a página avisa.
 */
public class LocalVivoServico extends Service implements LocationListener {
    private static final String CANAL = "hf_local_vivo", PREFS = "hf_local_vivo", ACAO_PARAR = "hf.local.PARAR";
    private static final int ID = 7340;
    /** id do compartilhamento → até quando (ms). */
    private static final Map<String, Long> vivos = new ConcurrentHashMap<>();
    /** id do pedido aceito → até quando (ms, só por segurança). */
    private static final Map<String, Long> corridas = new ConcurrentHashMap<>();
    private static volatile String conta = "";
    private static final AtomicInteger noCaminho = new AtomicInteger();
    private static volatile LocalVivoServico rodando;

    static boolean iniciar(Context c, String id, long ate, String uid) { return comecar(c, vivos, id, ate, uid); }
    static boolean iniciarCorrida(Context c, String id, long ate, String uid) { return exata(c) && comecar(c, corridas, id, ate, uid); }
    private static boolean comecar(Context c, Map<String, Long> lista, String id, long ate, String uid) {
        if (id == null || !id.matches("[A-Za-z0-9]{10,40}") || ate <= System.currentTimeMillis() || uid == null || uid.isEmpty()) return false;
        if (!temPermissao(c) || !LigacaoNativa.pronto(c, uid)) return false;
        if (!uid.equals(conta)) { vivos.clear(); corridas.clear(); }
        conta = uid; lista.put(id, ate);
        noCaminho.incrementAndGet();
        try { ContextCompat.startForegroundService(c, new Intent(c, LocalVivoServico.class)); return true; }
        catch (Exception e) { noCaminho.decrementAndGet(); lista.remove(id); return false; }
    }
    private static boolean nada() { return vivos.isEmpty() && corridas.isEmpty(); }
    static void tirarCorrida(String id) { if (id != null) corridas.remove(id); acabarSeVazio(); }
    /** Parou pela conversa (a página grava "parado"). */
    static void tirar(Context c, String id) { if (id != null) vivos.remove(id); acabarSeVazio(); }
    /** Saiu da conta: nada continua sendo mandado em nome dela. */
    static void tirarTudo() { vivos.clear(); corridas.clear(); acabarSeVazio(); }
    static Set<String> ativos() { return rodando == null && noCaminho.get() <= 0 ? new HashSet<>() : new HashSet<>(vivos.keySet()); }
    static Set<String> parados(Context c) { return new HashSet<>(c.getSharedPreferences(PREFS, MODE_PRIVATE).getStringSet("parados", new HashSet<>())); }

    private static boolean temPermissao(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }
    private static boolean exata(Context c) { return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED; }
    private static void acabarSeVazio() {
        new Handler(Looper.getMainLooper()).post(() -> {
            LocalVivoServico s = rodando;
            if (s == null || noCaminho.get() > 0) return; // com um pedido no caminho, ele mesmo encerra
            if (nada()) s.stopSelf(); else { s.avisar(); if (corridas.isEmpty() && s.rapido) s.ouvir(); }
        });
    }

    private final Handler relogio = new Handler(Looper.getMainLooper());
    private LocationManager lm;
    private Location ultima, enviada, enviadaCorrida, suspeita;
    private long enviadaEm, corridaEm, chegouEm;
    private int suspeitas;
    private boolean ouvindo, rapido, gravandoCorrida;

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        if (i != null && ACAO_PARAR.equals(i.getAction())) { pararPelaNotificacao(startId); return START_NOT_STICKY; }
        noCaminho.decrementAndGet();
        rodando = this;
        boolean ok = true;
        try { ServiceCompat.startForeground(this, ID, notificacao(), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0); }
        catch (Exception e) { ok = false; vivos.clear(); corridas.clear(); }
        if (!ok || nada()) { stopSelf(startId); return START_NOT_STICKY; }
        if (!ouvindo || rapido != !corridas.isEmpty()) ouvir();
        else { enviadaEm = corridaEm = 0; if (ultima != null) mandar(ultima, true); }
        relogio.removeCallbacks(minuto); relogio.postDelayed(minuto, 15000);
        return START_NOT_STICKY;
    }

    @SuppressWarnings("MissingPermission")
    private void ouvir() {
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) return;
        try { lm.removeUpdates(this); } catch (Exception ignored) {}
        rapido = !corridas.isEmpty(); // corrida: de 2 em 2 s; compartilhar no chat: de 5 em 5 s
        for (String p : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) {
            try {
                if (!lm.getAllProviders().contains(p)) continue;
                lm.requestLocationUpdates(p, rapido ? 2000 : 5000, 0, this, Looper.getMainLooper());
                ouvindo = true;
                Location g = lm.getLastKnownLocation(p);
                if (g != null && System.currentTimeMillis() - g.getTime() < 60000 && melhor(g)) { ultima = g; chegouEm = System.currentTimeMillis(); }
            } catch (Exception ignored) {} // sem a localização exata, o GPS recusa e fica a da rede
        }
        if (ultima != null) mandar(ultima, true);
    }

    /** A posição da rede (centenas de metros) não passa na frente de um GPS de agora, nem um salto impossível (gps.js faz igual). */
    private boolean melhor(Location l) {
        if (Math.abs(l.getLatitude()) < 1e-6 && Math.abs(l.getLongitude()) < 1e-6) return false;
        if (ultima == null) return true;
        long dt = (l.getElapsedRealtimeNanos() - ultima.getElapsedRealtimeNanos()) / 1000000L;
        if (dt <= 0) return false;
        if (dt < 20000 && l.getAccuracy() > Math.max(50, ultima.getAccuracy() * (rapido ? 3f : 1.5f))) return false;
        // Túnel: só a antena responde (centenas de metros de erro). Fica no último lugar em vez de levar o carrinho pelo bairro.
        if (rapido && dt < 120000 && l.getAccuracy() > Math.max(150, ultima.getAccuracy() * 2)) return false;
        if (salto(ultima, l, dt)) {
            long d2 = suspeita == null ? 0 : (l.getElapsedRealtimeNanos() - suspeita.getElapsedRealtimeNanos()) / 1000000L;
            suspeitas = suspeita != null && !salto(suspeita, l, Math.max(500, d2)) ? suspeitas + 1 : 1;
            suspeita = l;
            if (suspeitas < 3) return false; // três seguidas no mesmo lugar novo: mudou mesmo
        }
        suspeita = null; suspeitas = 0;
        return true;
    }
    private static boolean salto(Location a, Location b, long dt) {
        float v = dt <= 6000 ? Math.min(60, Math.max(25, Math.max(a.hasSpeed() ? a.getSpeed() : 0, b.hasSpeed() ? b.getSpeed() : 0) + 15)) : 60;
        return a.distanceTo(b) > v * dt / 1000f + b.getAccuracy() + Math.min(60, a.getAccuracy());
    }
    @Override public void onLocationChanged(Location l) { if (l != null && melhor(l)) { ultima = l; chegouEm = System.currentTimeMillis(); mandar(l, false); } }
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override @SuppressWarnings("deprecation") public void onStatusChanged(String p, int s, android.os.Bundle b) {}

    /** Encerra o que venceu e, parado no lugar, confirma a posição de minuto em minuto. */
    private final Runnable minuto = new Runnable() {
        @Override public void run() {
            long agora = System.currentTimeMillis();
            boolean mudou = vivos.values().removeIf(a -> a <= agora) | corridas.values().removeIf(a -> a <= agora);
            if (nada() || !LigacaoNativa.pronto(LocalVivoServico.this, conta)) { vivos.clear(); corridas.clear(); stopSelf(); return; }
            if (mudou) avisar();
            if (ultima != null && agora - chegouEm < 120000) mandar(ultima, agora - enviadaEm >= 55000);
            relogio.postDelayed(this, 15000);
        }
    };

    private void mandar(Location l, boolean forcar) { mandarCorrida(l); if (!vivos.isEmpty()) mandarVivos(l, forcar); }

    /** Corrida: a cada 4 s andando (10 m ou mais) e a cada 20 s parado. Uma gravação por vez: sem internet, na volta vai só a de agora. */
    private void mandarCorrida(Location l) {
        if (corridas.isEmpty() || gravandoCorrida) return;
        long agora = System.currentTimeMillis();
        float andou = enviadaCorrida == null ? 999 : enviadaCorrida.distanceTo(l);
        if (agora - corridaEm < (andou >= 10 ? 4000 : 20000)) return;
        if (chegouEm > 0 && agora - chegouEm > 60000) return; // posição velha não sai como se fosse de agora
        enviadaCorrida = l; corridaEm = agora; gravandoCorrida = true;
        Map<String, Object> p = new HashMap<>();
        p.put("lat", Math.round(l.getLatitude() * 1e5) / 1e5); p.put("lng", Math.round(l.getLongitude() * 1e5) / 1e5);
        p.put("rumo", l.hasBearing() ? Math.round(l.getBearing()) : 0); p.put("vel", l.hasSpeed() ? Math.round(l.getSpeed() * 10) / 10.0 : 0);
        p.put("em", FieldValue.serverTimestamp());
        List<String> ids = new ArrayList<>(corridas.keySet());
        AtomicInteger faltam = new AtomicInteger(ids.size());
        for (String id : ids) {
            FirebaseFirestore.getInstance().collection("corridas").document(id).update("pos", p).addOnCompleteListener(t -> {
                if (faltam.decrementAndGet() <= 0) gravandoCorrida = false;
                Exception e = t.getException();
                if (!(e instanceof FirebaseFirestoreException)) return;
                FirebaseFirestoreException.Code c = ((FirebaseFirestoreException) e).getCode();
                // Entregue, cancelada ou de outra pessoa: as regras recusam e o serviço para.
                if (c == FirebaseFirestoreException.Code.PERMISSION_DENIED || c == FirebaseFirestoreException.Code.NOT_FOUND) { corridas.remove(id); acabarSeVazio(); }
            });
        }
    }
    private void mandarVivos(Location l, boolean forcar) {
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
        if (!corridas.isEmpty()) { avisar(); return; } // a corrida continua
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        ouvindo = false; relogio.removeCallbacks(minuto);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        relogio.postDelayed(() -> { if (nada() && noCaminho.get() <= 0) stopSelf(); }, 4000); // dá tempo de a gravação sair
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
        boolean corrida = !corridas.isEmpty();
        PendingIntent abrir = PendingIntent.getActivity(this, ID, MainActivity.abrirPagina(this, corrida ? "entregador.html" : "rede.html?aba=mensagens").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent parar = PendingIntent.getService(this, ID + 1, new Intent(this, LocalVivoServico.class).setAction(ACAO_PARAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO)
            .setContentTitle(corrida ? "Pedido em andamento" : "Compartilhando a sua localização")
            .setContentText(corrida ? "Quem pediu acompanha a sua posição até você finalizar" : texto)
            .setOngoing(true).setSilent(true).setOnlyAlertOnce(true).setContentIntent(abrir)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE);
        if (!vivos.isEmpty()) b.addAction(0, corrida ? "Parar no chat" : "Parar", parar);
        return b.build();
    }

    @Override
    public void onDestroy() {
        rodando = null; relogio.removeCallbacksAndMessages(null);
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
