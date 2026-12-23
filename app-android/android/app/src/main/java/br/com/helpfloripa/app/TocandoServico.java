package br.com.helpfloripa.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Ligação chegando (23/12/2026): um serviço em primeiro plano é o ÚNICO dono do toque, da vibração, da notificação e da tela de
 * chamada. Antes cada caminho tocava do seu jeito (canal da notificação, tela, página, sistema do celular) e, conforme o
 * aparelho, a ligação aparecia muda, tocava duas vezes ou parava no meio porque o Android encerrava o app em segundo plano.
 * Vale igual com o app aberto, no fundo, fechado e com o celular bloqueado.
 *
 * O Android recusou o serviço (raro: bateria no limite, aviso entregue sem prioridade) = notificação comum com o toque do canal.
 */
public class TocandoServico extends Service {
    static final String TAG = "HFTocando";
    static final int ID = 7320;
    static final long TOCA_MS = 46000;
    private static final Handler H = new Handler(Looper.getMainLooper());

    /** A ligação que toca agora. */
    private static volatile Map<String, String> atual;
    private static volatile TocandoServico vivo;
    /** Pedidos de começar ainda no caminho: parar o serviço antes de ele aparecer FECHA o app. */
    private static final AtomicInteger noCaminho = new AtomicInteger();

    static boolean tocando(String id) { Map<String, String> a = atual; return a != null && id != null && id.equals(a.get("chamada")); }

    /** Começa a tocar. Aviso repetido da mesma ligação não recomeça; de ligação que já acabou não toca. */
    static synchronized void tocar(Context ctx, Map<String, String> dados) {
        final Context c = ctx.getApplicationContext();
        String id = Notificador.valor(dados.get("chamada"), "");
        if (id.isEmpty() || Chamadas.acabou(id) || Chamadas.silenciada(id)) return;
        if (LigacaoNativa.ocupado()) { LigacaoNativa.chegouOutra(c, dados); return; }
        if (tocando(id)) { completar(c, dados); return; }
        // Outra pessoa já está tocando: a segunda espera a vez pela notificação de chamada perdida (o servidor manda no fim).
        if (atual != null) return;
        Map<String, String> d = new HashMap<>(dados);
        if (Notificador.valor(d.get("u"), "").isEmpty()) d.put("u", LigacaoNativa.uid(c));
        atual = d;
        H.removeCallbacks(PRAZO); H.postDelayed(PRAZO, TOCA_MS); prazoCtx = c;
        Turn.aquecer(c);
        noCaminho.incrementAndGet();
        try { ContextCompat.startForegroundService(c, new Intent(c, TocandoServico.class)); }
        catch (Exception e) {
            noCaminho.decrementAndGet();
            Log.w(TAG, "sem o serviço", e);
            Notificador.chamadaSemServico(c, d);
        }
        abrirTela(c, d);
    }
    /** App na frente: a tela de chamada abre direto (no fundo quem abre é a notificação em tela cheia). */
    private static void abrirTela(Context c, Map<String, String> d) {
        if (!MainActivity.naFrente || ChamadaActivity.mostrando(d.get("chamada")) || ChamadaActivity.dispensada.equals(d.get("chamada"))) return;
        H.post(() -> { try { c.startActivity(ChamadaActivity.intent(c, d)); } catch (Exception e) { Log.w(TAG, "tela", e); } });
    }
    /** 2º aviso da mesma ligação (página e servidor): aproveita o nome, a foto e a assinatura que faltavam. */
    private static void completar(Context c, Map<String, String> d) {
        Map<String, String> a = atual; if (a == null) return;
        Map<String, String> n = new HashMap<>(a); boolean mudou = false;
        for (Map.Entry<String, String> e : d.entrySet())
            if (e.getValue() != null && !e.getValue().isEmpty() && Notificador.valor(n.get(e.getKey()), "").isEmpty()) { n.put(e.getKey(), e.getValue()); mudou = true; }
        if (mudou) { atual = n; TocandoServico s = vivo; if (s != null) H.post(s::repintar); }
        abrirTela(c, n);
    }

    private static Context prazoCtx;
    private static final Runnable PRAZO = () -> { Map<String, String> a = atual; if (a != null && prazoCtx != null) { String id = a.get("chamada"); Chamadas.resolvida(prazoCtx, id); ChamadaActivity.fechar(id); } };

    /** Para de tocar e tira a notificação desta ligação. */
    static synchronized void parar(Context c, String id) {
        if (id == null) return;
        Notificador.cancelar(c, "chamada-" + id); // a de reserva, sem o serviço
        if (!tocando(id)) return;
        atual = null;
        H.removeCallbacks(PRAZO);
        Toque.parar();
        if (noCaminho.get() <= 0) try { c.stopService(new Intent(c, TocandoServico.class)); } catch (Exception ignored) {}
    }
    /** Só cala (botão de volume, "Mensagem"): a notificação continua, para ainda atender ou recusar. */
    static void silenciar(Context c, String id) {
        Chamadas.silenciar(id);
        if (!tocando(id)) return;
        Toque.parar();
        TocandoServico s = vivo;
        if (s != null) H.post(s::repintar);
        else Notificador.chamadaSemServico(c, atual);
    }

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        vivo = this;
        Map<String, String> d = atual;
        final Map<String, String> mostrar = d != null ? d : new HashMap<>();
        boolean ok = naFrente(Notificador.montarChamada(this, mostrar, canal(), Chamadas.silenciada(mostrar.get("chamada"))));
        // Só depois de aparecer: contando antes, quem parasse a ligação nesse meio tempo derrubava o serviço ainda invisível e o
        // Android FECHAVA o app (ligação que começa e acaba no mesmo instante).
        synchronized (TocandoServico.class) {
            if (i != null) noCaminho.decrementAndGet();
            if (d == null || !ok || atual == null) { tirar(startId); return START_NOT_STICKY; } // já acabou, ou o Android recusou
        }
        if (Chamadas.silenciada(d.get("chamada"))) return START_NOT_STICKY;
        Toque.acenderTela(this);
        if (Toque.peloApp(this)) Toque.tocar(this); else Toque.garantir(this, d.get("chamada"));
        buscarFoto(d);
        return START_NOT_STICKY;
    }
    /** O toque é do app (canal mudo) ou, quando só o Android sabe decidir (Não perturbe por pessoa, Android 17+), do canal. */
    private String canal() { return Toque.peloApp(this) ? Notificador.CANAL_TELA : Notificador.canalLigacao(this); }

    private boolean naFrente(Notification n) {
        try { ServiceCompat.startForeground(this, ID, n, Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL : 0); return true; }
        catch (Exception e) { Log.w(TAG, "naFrente", e); return false; }
    }
    private void repintar() {
        Map<String, String> d = atual;
        if (d == null || vivo != this) return;
        Map<String, String> n = new HashMap<>(d); n.put("_atualizar", "1");
        try { getSystemService(NotificationManager.class).notify(ID, Notificador.montarChamada(this, n, canal(), Chamadas.silenciada(d.get("chamada")))); } catch (Exception ignored) {}
    }
    /** A notificação sai na hora com as iniciais; a foto entra depois, sem recomeçar o toque. */
    private void buscarFoto(Map<String, String> d) {
        String url = d.get("foto");
        if (url == null || url.isEmpty() || Notificador.fotoGuardada(url) != null) return;
        final String id = d.get("chamada");
        new Thread(() -> { Notificador.foto(url, d.get("nome")); if (tocando(id) && Notificador.fotoGuardada(url) != null) H.post(this::repintar); }).start();
    }
    private void tirar(int startId) {
        try { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE); } catch (Exception ignored) {}
        stopSelf(startId);
    }
    @Override public void onDestroy() {
        if (vivo == this) vivo = null;
        try { getSystemService(NotificationManager.class).cancel(ID); } catch (Exception ignored) {}
        // Encerrado pelo Android no meio do toque: a notificação comum continua tocando.
        Map<String, String> d = atual;
        if (d != null && noCaminho.get() <= 0) Notificador.chamadaSemServico(this, d); else if (d == null) Toque.parar();
        super.onDestroy();
    }
    /** Para os testes e para a tela: os dados completos da ligação que toca. */
    static Bundle dados() { Bundle b = new Bundle(); Map<String, String> a = atual; if (a != null) for (Map.Entry<String, String> e : a.entrySet()) b.putString(e.getKey(), e.getValue()); return b; }
    @Override public IBinder onBind(Intent i) { return null; }
}
