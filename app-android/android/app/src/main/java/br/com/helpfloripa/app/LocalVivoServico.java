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
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.FirebaseFirestoreException;
import com.google.firebase.firestore.ListenerRegistration;
import com.google.firebase.firestore.QuerySnapshot;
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
 * Espera (02/01/2027): quem leva fica online com a tela apagada ou o app fechado. Mantém entregadores_online/{uid}, escuta os
 * pedidos perto e os chamados diretos e avisa com som. Com a página dos pedidos à vista, quem avisa é ela.
 */
public class LocalVivoServico extends Service implements LocationListener {
    private static final String CANAL = "hf_local_vivo", PREFS = "hf_local_vivo", ACAO_PARAR = "hf.local.PARAR", ACAO_OFFLINE = "hf.local.OFFLINE", CANAL_PEDIDO = "hf_pedidos";
    private static final int ID = 7340;
    /** id do compartilhamento → até quando (ms). */
    private static final Map<String, Long> vivos = new ConcurrentHashMap<>();
    /** id do pedido aceito → até quando (ms, só por segurança). */
    private static final Map<String, Long> corridas = new ConcurrentHashMap<>();
    private static volatile String conta = "";
    /** Online esperando pedido: até quando (0 = não está), com o veículo e os serviços do cadastro. */
    private static volatile long esperaAte = 0;
    private static volatile String veiculo = "";
    private static volatile List<String> servicos = new ArrayList<>();
    /** Por que a espera acabou: "pessoa" (botão da notificação), "tempo" ou "recusado" (cadastro pausado ou suspenso). */
    private static volatile String fimEspera = "";
    /** A página dos pedidos está aberta na tela: ela mesma toca e mostra. */
    private static volatile boolean paginaVista = false;
    private static final AtomicInteger noCaminho = new AtomicInteger();
    private static volatile LocalVivoServico rodando;

    static boolean iniciar(Context c, String id, long ate, String uid) { return comecar(c, vivos, id, ate, uid); }
    static boolean iniciarCorrida(Context c, String id, long ate, String uid) { return exata(c) && comecar(c, corridas, id, ate, uid); }
    static boolean esperar(Context c, String uid, long ate, String qualVeiculo, List<String> quais) {
        if (!exata(c) || qualVeiculo == null || qualVeiculo.isEmpty() || quais.isEmpty() || ate <= System.currentTimeMillis() || !podeComecar(c, uid)) return false;
        veiculo = qualVeiculo; servicos = new ArrayList<>(quais); fimEspera = ""; esperaAte = ate; paginaVista = true;
        if (ligar(c)) return true;
        esperaAte = 0; return false;
    }
    private static boolean esperando() { return esperaAte > 0; }
    static boolean naEspera() { return esperando() && (rodando != null || noCaminho.get() > 0); }
    static String fimDaEspera() { return fimEspera; }
    static void paginaAVista(boolean sim) {
        paginaVista = sim;
        LocalVivoServico s = rodando; if (s != null && sim) s.relogio.post(s::limparAvisos);
    }
    static void pararEspera() {
        fimEspera = "";
        LocalVivoServico s = rodando; long esta = esperaAte;
        // Desligou e ligou de novo depressa: só encerra a que estava valendo no toque.
        if (s != null) s.relogio.post(() -> { if (esperaAte == esta) s.encerrarEspera(""); acabarSeVazio(); }); else esperaAte = 0;
    }
    private static boolean comecar(Context c, Map<String, Long> lista, String id, long ate, String uid) {
        if (id == null || !id.matches("[A-Za-z0-9]{10,40}") || ate <= System.currentTimeMillis()) return false;
        if (!podeComecar(c, uid)) return false;
        lista.put(id, ate);
        if (ligar(c)) return true;
        lista.remove(id); return false;
    }
    private static boolean podeComecar(Context c, String uid) {
        if (uid == null || uid.isEmpty() || !temPermissao(c) || !LigacaoNativa.pronto(c, uid)) return false;
        if (!uid.equals(conta)) { vivos.clear(); corridas.clear(); esperaAte = 0; }
        conta = uid; return true;
    }
    private static boolean ligar(Context c) {
        noCaminho.incrementAndGet();
        try { ContextCompat.startForegroundService(c, new Intent(c, LocalVivoServico.class)); return true; }
        catch (Exception e) { noCaminho.decrementAndGet(); return false; }
    }
    private static boolean nada() { return vivos.isEmpty() && corridas.isEmpty() && !esperando(); }
    static void tirarCorrida(String id) { if (id != null) corridas.remove(id); acabarSeVazio(); }
    /** Parou pela conversa (a página grava "parado"). */
    static void tirar(Context c, String id) { if (id != null) vivos.remove(id); acabarSeVazio(); }
    /** Saiu da conta: nada continua sendo mandado em nome dela. */
    static void tirarTudo() { vivos.clear(); corridas.clear(); pararEspera(); acabarSeVazio(); }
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
            if (nada()) s.stopSelf(); else { s.avisar(); if (s.ritmo != s.ritmoCerto()) s.ouvir(); s.manterAcordado(); }
        });
    }

    private final Handler relogio = new Handler(Looper.getMainLooper());
    private LocationManager lm;
    private Location ultima, enviada, enviadaCorrida, suspeita;
    private long enviadaEm, corridaEm, chegouEm;
    private int suspeitas;
    private int ritmo;
    private boolean ouvindo, rapido, gravandoCorrida;
    // Espera de pedidos
    private PowerManager.WakeLock acordado;
    private ListenerRegistration pararPerto, pararDiretos;
    private String celula = "", ouvindoDe = "";
    private final Map<String, EsperaCorridas.Pedido> perto = new HashMap<>(), diretos = new HashMap<>();
    private final Set<String> vistos = new HashSet<>(), avisados = new HashSet<>();
    private Location enviadaPresenca;
    private long presencaEm, tocouEm, desvio, religarEm;
    private int quedas;
    private boolean ocupadoEnviado, gravandoPresenca;

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        if (i != null && ACAO_PARAR.equals(i.getAction())) { pararPelaNotificacao(startId); return START_NOT_STICKY; }
        if (i != null && ACAO_OFFLINE.equals(i.getAction())) { encerrarEspera("pessoa"); fechar(startId); return START_NOT_STICKY; }
        noCaminho.decrementAndGet();
        rodando = this;
        boolean ok = true;
        try { ServiceCompat.startForeground(this, ID, notificacao(), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0); }
        catch (Exception e) { ok = false; vivos.clear(); corridas.clear(); esperaAte = 0; }
        if (!ok || nada()) { stopSelf(startId); return START_NOT_STICKY; }
        if (esperando()) { ouvirDiretos(); limparAvisos(); }
        manterAcordado();
        if (!ouvindo || ritmo != ritmoCerto()) { presencaEm = 0; ouvir(); }
        else { enviadaEm = corridaEm = presencaEm = 0; if (ultima != null) mandar(ultima, true); }
        relogio.removeCallbacks(minuto); relogio.postDelayed(minuto, 15000);
        return START_NOT_STICKY;
    }

    /** Corrida: de 2 em 2 s; compartilhar no chat: de 5 em 5 s; só esperando pedido: de 10 em 10 s (poupa bateria). */
    private int ritmoCerto() { return !corridas.isEmpty() ? 2000 : !vivos.isEmpty() ? 5000 : 10000; }
    /** Levando ou esperando pedido, o aparelho não dorme de vez com a tela apagada. Renovado a cada volta do relógio. */
    private void manterAcordado() {
        try {
            if (!esperando() && corridas.isEmpty()) { if (acordado != null && acordado.isHeld()) acordado.release(); return; }
            if (acordado == null) { acordado = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "helpfloripa:corridas"); acordado.setReferenceCounted(false); }
            acordado.acquire(60000);
        } catch (Exception ignored) {}
    }

    @SuppressWarnings("MissingPermission")
    private void ouvir() {
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) return;
        try { lm.removeUpdates(this); } catch (Exception ignored) {}
        rapido = !corridas.isEmpty(); ritmo = ritmoCerto();
        for (String p : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) {
            try {
                if (!lm.getAllProviders().contains(p)) continue;
                lm.requestLocationUpdates(p, ritmo, 0, this, Looper.getMainLooper());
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
    @Override public void onLocationChanged(Location l) { if (l != null && melhor(l)) { ultima = l; acertarRelogio(l); chegouEm = System.currentTimeMillis(); mandar(l, false); } }
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override @SuppressWarnings("deprecation") public void onStatusChanged(String p, int s, android.os.Bundle b) {}

    /** Encerra o que venceu e, parado no lugar, confirma a posição de minuto em minuto. */
    private final Runnable minuto = new Runnable() {
        @Override public void run() {
            long agora = System.currentTimeMillis();
            boolean mudou = vivos.values().removeIf(a -> a <= agora) | corridas.values().removeIf(a -> a <= agora);
            if (!LigacaoNativa.pronto(LocalVivoServico.this, conta)) { vivos.clear(); corridas.clear(); encerrarEspera(""); stopSelf(); return; }
            // Passou do tempo: no meio de um pedido espera ele acabar.
            if (esperando() && esperaAte <= agora && corridas.isEmpty()) { encerrarEspera("tempo"); mudou = true; }
            if (nada()) { stopSelf(); return; }
            if (mudou) { avisar(); if (ritmo != ritmoCerto()) ouvir(); }
            manterAcordado();
            if (esperando()) { religarSePreciso(agora); mandarPresenca(); conferirPedidos(); }
            if (ultima != null && agora - chegouEm < 120000) mandar(ultima, agora - enviadaEm >= 55000);
            relogio.postDelayed(this, 15000);
        }
    };

    private void mandar(Location l, boolean forcar) { if (esperando()) { mandarPresenca(); ouvirPerto(); conferirPedidos(); } mandarCorrida(l); if (!vivos.isEmpty()) mandarVivos(l, forcar); }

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
        fechar(startId);
    }
    /** A gravação de quem parou ainda precisa sair: o serviço fecha 4 s depois, se não sobrou nada para fazer. */
    private void fechar(int startId) {
        if (!nada()) { avisar(); if (ritmo != ritmoCerto()) ouvir(); return; } // a corrida, a espera ou a conversa continua
        if (rodando == null && noCaminho.get() <= 0) { stopSelf(startId); return; }
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        ouvindo = false; relogio.removeCallbacks(minuto);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        relogio.postDelayed(() -> { if (nada() && noCaminho.get() <= 0) stopSelf(); }, 4000); // dá tempo de a gravação sair
    }

    // ---------- espera de pedidos (quem leva, online) ----------
    private void acertarRelogio(Location l) {
        // A hora do GPS vem dos satélites: com o relógio do celular errado, todo pedido parecia vencido.
        if (LocationManager.GPS_PROVIDER.equals(l.getProvider()) && l.getTime() > 0) { long d = l.getTime() - System.currentTimeMillis(); desvio = Math.abs(d) > 60000 ? d : 0; }
    }
    /** Presença: andando (100 m), a cada 10 s no máximo; parado, de minuto em minuto (quem pede conta 3 min). */
    private void mandarPresenca() {
        Location l = ultima;
        if (l == null || gravandoPresenca || !EsperaCorridas.noBrasil(l.getLatitude(), l.getLongitude())) return;
        long agora = System.currentTimeMillis(); boolean ocupado = !corridas.isEmpty();
        if (agora - chegouEm > 10 * 60000) return; // sem sinal há muito tempo: não finge que está ali
        float andou = enviadaPresenca == null ? 999 : enviadaPresenca.distanceTo(l);
        if (ocupado == ocupadoEnviado && agora - presencaEm < (andou >= 100 ? 10000 : 55000)) return;
        presencaEm = agora; enviadaPresenca = l; ocupadoEnviado = ocupado; gravandoPresenca = true;
        double lat = Math.round(l.getLatitude() * 1000) / 1000.0, lng = Math.round(l.getLongitude() * 1000) / 1000.0;
        Map<String, Object> d = new HashMap<>();
        d.put("uid", conta); d.put("lat", lat); d.put("lng", lng);
        d.put("geo4", EsperaCorridas.geohash(lat, lng, 4)); d.put("geo5", EsperaCorridas.geohash(lat, lng, 5));
        d.put("veiculo", veiculo); d.put("servicos", new ArrayList<>(servicos)); d.put("ocupado", ocupado); d.put("em", FieldValue.serverTimestamp());
        FirebaseFirestore.getInstance().collection("entregadores_online").document(conta).set(d).addOnCompleteListener(t -> {
            gravandoPresenca = false;
            // Cadastro pausado, suspenso, apagado ou com outro veículo: as regras recusam e a espera acaba.
            if (esperando() && recusado(t.getException())) { encerrarEspera("recusado"); acabarSeVazio(); }
        });
    }
    private static boolean recusado(Exception e) { return e instanceof FirebaseFirestoreException && ((FirebaseFirestoreException) e).getCode() == FirebaseFirestoreException.Code.PERMISSION_DENIED; }

    private void ouvirDiretos() {
        if (pararDiretos != null && ouvindoDe.equals(conta)) return;
        pararOuvidos(); ouvindoDe = conta;
        pararDiretos = FirebaseFirestore.getInstance().collection("corridas").whereEqualTo("status", "procurando").whereEqualTo("paraId", conta).limit(20)
            .addSnapshotListener((s, e) -> { if (e != null) caiu(); else trocar(diretos, s); });
        ouvirPerto();
    }
    /** Pedidos da região: a célula de ~40 km e as vizinhas; muda ao trocar de célula. */
    private void ouvirPerto() {
        Location l = ultima; if (l == null || !esperando() || ouvindoDe.isEmpty()) return;
        String c = EsperaCorridas.geohash(l.getLatitude(), l.getLongitude(), 4);
        if (c.equals(celula) && pararPerto != null) return;
        if (pararPerto != null) pararPerto.remove();
        celula = c; perto.clear();
        pararPerto = FirebaseFirestore.getInstance().collection("corridas").whereEqualTo("status", "procurando").whereEqualTo("paraId", "")
            .whereIn("geo4", EsperaCorridas.vizinhos(l.getLatitude(), l.getLongitude())).limit(60)
            .addSnapshotListener((s, e) -> { if (e != null) caiu(); else trocar(perto, s); });
    }
    /** Depois de um erro o Firestore encerra a escuta de vez: religa, esperando cada vez mais (até 5 min). */
    private void caiu() { pararOuvidos(); religarEm = System.currentTimeMillis() + Math.min(300000, 10000L << Math.min(5, quedas++)); }
    private void religarSePreciso(long agora) { if (pararDiretos == null && agora >= religarEm) ouvirDiretos(); }
    private void pararOuvidos() {
        if (pararPerto != null) pararPerto.remove(); if (pararDiretos != null) pararDiretos.remove();
        pararPerto = pararDiretos = null; celula = ouvindoDe = "";
    }
    private void trocar(Map<String, EsperaCorridas.Pedido> lista, QuerySnapshot s) {
        if (s == null) return;
        if (!s.getMetadata().isFromCache()) quedas = 0;
        lista.clear();
        for (DocumentSnapshot d : s.getDocuments()) { try { lista.put(d.getId(), ler(d)); } catch (RuntimeException ignored) {} } // um pedido estranho não derruba os outros
        conferirPedidos();
    }
    private static String txt(Object o) { return o instanceof String ? (String) o : ""; }
    private static double num(Object o) { return o instanceof Number ? ((Number) o).doubleValue() : 0; }
    private static long hora(DocumentSnapshot d, String campo) { Date t = d.getDate(campo, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE); return t == null ? 0 : t.getTime(); }
    private static EsperaCorridas.Pedido ler(DocumentSnapshot d) {
        EsperaCorridas.Pedido p = new EsperaCorridas.Pedido();
        p.id = d.getId(); p.cliente = txt(d.get("clienteId")); p.paraId = txt(d.get("paraId")); p.veiculo = txt(d.get("veiculo")); p.servico = txt(d.get("servico"));
        p.origem = txt(d.get("origem.nome")); p.destino = txt(d.get("destino.nome")); p.lat = num(d.get("origem.lat")); p.lng = num(d.get("origem.lng"));
        p.valor = num(d.get("valor")); p.raio = num(d.get("raioKm")); p.desde = Math.max(hora(d, "criadoEm"), hora(d, "procurandoEm"));
        return p;
    }
    /** Avisa os novos que servem e apaga o aviso dos que outra pessoa pegou, foram cancelados ou venceram. */
    private void conferirPedidos() {
        if (!esperando()) return;
        double lat = ultima == null ? Double.NaN : ultima.getLatitude(), lng = ultima == null ? Double.NaN : ultima.getLongitude();
        long agora = System.currentTimeMillis() + desvio;
        Map<String, EsperaCorridas.Pedido> todos = new HashMap<>(perto); todos.putAll(diretos);
        boolean levando = !corridas.isEmpty(), naTela = paginaVista && MainActivity.naFrente;
        for (String id : new ArrayList<>(avisados)) {
            EsperaCorridas.Pedido p = todos.get(id);
            if (levando || naTela || p == null || !EsperaCorridas.serve(p, conta, veiculo, servicos, lat, lng, agora)) tirarAviso(id);
        }
        if (levando) return; // um de cada vez: os que sobrarem avisam quando este acabar
        for (EsperaCorridas.Pedido p : todos.values()) {
            if (vistos.contains(p.id) || !EsperaCorridas.serve(p, conta, veiculo, servicos, lat, lng, agora)) continue;
            vistos.add(p.id);
            if (!naTela && avisados.size() < 5) avisarPedido(p, lat, lng, agora);
        }
        if (vistos.size() > 500) vistos.retainAll(todos.keySet());
    }
    private void avisarPedido(EsperaCorridas.Pedido p, double lat, double lng, long agora) {
        try {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm.getNotificationChannel(CANAL_PEDIDO) == null) {
                NotificationChannel ch = new NotificationChannel(CANAL_PEDIDO, "Pedidos de corrida e entrega", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Pedido novo perto de você, quando você está online para levar");
                ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                ch.enableVibration(true); ch.setVibrationPattern(new long[] { 0, 400, 200, 400, 200, 400 }); ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
            long t = System.currentTimeMillis(); boolean mudo = t - tocouEm < 8000; if (!mudo) tocouEm = t; // vários juntos: um som só
            String texto = EsperaCorridas.texto(p, lat, lng);
            PendingIntent abrir = PendingIntent.getActivity(this, p.id.hashCode(), MainActivity.abrirPagina(this, "entregador.html?pedido=" + p.id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            nm.notify("ped_" + p.id, ID, new NotificationCompat.Builder(this, CANAL_PEDIDO)
                .setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO).setContentTitle(EsperaCorridas.titulo(p, conta)).setContentText(texto)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(texto)).setContentIntent(abrir).setAutoCancel(true).setSilent(mudo)
                .setPriority(NotificationCompat.PRIORITY_HIGH).setVisibility(NotificationCompat.VISIBILITY_PUBLIC) // só a região e o valor
                .setTimeoutAfter(p.desde > 0 ? Math.max(1000, p.desde + EsperaCorridas.VALIDADE - agora) : EsperaCorridas.VALIDADE).build());
            avisados.add(p.id);
        } catch (Exception ignored) {}
    }
    private void tirarAviso(String id) { avisados.remove(id); try { getSystemService(NotificationManager.class).cancel("ped_" + id, ID); } catch (Exception ignored) {} }
    private void limparAvisos() { for (String id : new ArrayList<>(avisados)) tirarAviso(id); }

    /** Sai do "online": para de escutar, apaga os avisos e a presença. motivo vazio = pedido pela página ou saiu da conta. */
    private void encerrarEspera(String motivo) {
        if (!esperando()) return;
        esperaAte = 0; fimEspera = motivo;
        pararOuvidos(); limparAvisos(); perto.clear(); diretos.clear(); vistos.clear(); manterAcordado();
        presencaEm = 0; enviadaPresenca = null; quedas = 0;
        try { FirebaseFirestore.getInstance().collection("entregadores_online").document(conta).delete(); } catch (Exception ignored) {}
        if (!"tempo".equals(motivo) && !"recusado".equals(motivo)) return;
        try { // a pessoa pode achar que continua recebendo
            PendingIntent abrir = PendingIntent.getActivity(this, ID + 2, MainActivity.abrirPagina(this, "entregador.html").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            getSystemService(NotificationManager.class).notify("fim_espera", ID, new NotificationCompat.Builder(this, Notificador.CANAL_GERAL).setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO)
                .setContentTitle("Você ficou offline").setContentText("tempo".equals(motivo) ? "Toque para ficar online de novo" : "Confira o seu cadastro de entregador").setContentIntent(abrir).setAutoCancel(true).build());
        } catch (Exception ignored) {}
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
        boolean corrida = !corridas.isEmpty(), espera = !corrida && esperando();
        PendingIntent abrir = PendingIntent.getActivity(this, ID, MainActivity.abrirPagina(this, corrida || espera ? "entregador.html" : "rede.html?aba=mensagens").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent parar = PendingIntent.getService(this, ID + 1, new Intent(this, LocalVivoServico.class).setAction(ACAO_PARAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_stat_hf).setColor(Notificador.CIANO)
            .setContentTitle(corrida ? "Pedido em andamento" : espera ? "Você está online" : "Compartilhando a sua localização")
            .setContentText(corrida ? "Quem pediu acompanha a sua posição até você finalizar" : espera ? "Avisamos quando aparecer um pedido perto" : texto)
            .setOngoing(true).setSilent(true).setOnlyAlertOnce(true).setContentIntent(abrir)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE);
        if (!vivos.isEmpty()) b.addAction(0, corrida || espera ? "Parar no chat" : "Parar", parar);
        if (espera) b.addAction(0, "Ficar offline", PendingIntent.getService(this, ID + 3, new Intent(this, LocalVivoServico.class).setAction(ACAO_OFFLINE), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return b.build();
    }

    @Override
    public void onDestroy() {
        rodando = null; relogio.removeCallbacksAndMessages(null);
        if (noCaminho.get() <= 0) esperaAte = 0; // com um começo na fila, o próximo serviço continua
        pararOuvidos(); limparAvisos(); manterAcordadoFim();
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        super.onDestroy();
    }
    private void manterAcordadoFim() { try { if (acordado != null && acordado.isHeld()) acordado.release(); } catch (Exception ignored) {} }
    @Override public IBinder onBind(Intent i) { return null; }
}
