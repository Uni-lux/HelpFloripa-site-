package br.com.helpfloripa.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.drawable.IconCompat;

/**
 * Ligação em andamento (21/12/2026, relato do dono: saindo do app para outro, não ficava nada nas notificações mostrando
 * que a pessoa estava em ligação). Como no WhatsApp: uma notificação fixa "Chamada de voz · 02:15" com a foto, o tempo
 * correndo e o botão Encerrar; tocar nela volta para a ligação. É um serviço em primeiro plano do tipo microfone (e câmera
 * na chamada de vídeo): sem ele, o Android corta o microfone de um app que foi para o fundo e a outra pessoa deixa de ouvir.
 * Ligado e desligado pelo site (chamadas.js → HFNotif.emLigacao).
 */
public class LigacaoServico extends Service {
    static final String CANAL = "hf_em_ligacao";
    static final int ID = 7310;
    static final String ACAO_ENCERRAR = "hf.ligacao.ENCERRAR";

    /** Liga (ou atualiza) a notificação da ligação. Devolve false se o Android não deixou. */
    static boolean ligar(Context ctx, String nome, String foto, boolean video, long desde, String situacao) {
        Intent i = new Intent(ctx, LigacaoServico.class)
            .putExtra("nome", nome).putExtra("foto", foto).putExtra("video", video)
            .putExtra("desde", desde).putExtra("situacao", situacao).putExtra("geracao", geracao);
        try { ContextCompat.startForegroundService(ctx, i); return true; }
        catch (Exception e) { return false; } // app no fundo sem poder abrir o serviço (Android 12+): fica sem a notificação
    }

    private static volatile boolean ativo;
    /** Muda a cada desligar: um pedido de ligar que chegou atrasado (ligação já acabou) não recoloca a notificação. */
    private static volatile int geracao;
    static boolean ligado() { return ativo; }
    static void desligar(Context ctx) {
        ativo = false;
        MainActivity.ligacaoAcabou();
        geracao++;
        try { ctx.stopService(new Intent(ctx, LigacaoServico.class)); } catch (Exception ignored) {}
        // A foto que ainda estava baixando não pode recolocar a notificação depois do fim (ficava presa, sem dar para tirar).
        try { NotificationManager nm = ctx.getSystemService(NotificationManager.class); if (nm != null) nm.cancel(ID); } catch (Exception ignored) {}
    }

    private static Bitmap fotoGuardada; private static String urlGuardada = "";

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACAO_ENCERRAR.equals(intent.getAction())) {
            LigacaoNativa n = LigacaoNativa.atual();
            if (n != null && !n.terminou()) n.encerrar(); else HFNotifPlugin.avisarLigacao("encerrar");
            pararAqui(startId);
            if (n == null || n.terminou()) { MainActivity.ligacaoVideo(false); MainActivity.ligacaoAcabou(); }
            return START_NOT_STICKY;
        }
        if (intent == null) { pararAqui(startId); return START_NOT_STICKY; } // o Android recriou o serviço sem a ligação
        final String nome = Notificador.valor(intent.getStringExtra("nome"), "Ligação");
        final String foto = intent.getStringExtra("foto");
        final boolean video = intent.getBooleanExtra("video", false);
        final long desde = intent.getLongExtra("desde", 0);
        final String situacao = Notificador.valor(intent.getStringExtra("situacao"), "");
        Bitmap bmp = foto != null && foto.equals(urlGuardada) && fotoGuardada != null ? fotoGuardada : Notificador.iniciais(nome);
        if (!mostrarNaFrente(montar(nome, bmp, video, desde, situacao), video)) { pararAqui(startId); return START_NOT_STICKY; }
        // O pedido chegou depois do fim da ligação (ligar e desligar quase juntos): o Android exige o startForeground acima,
        // mas a notificação sai logo em seguida (antes ficava presa "em ligação" depois de desligar).
        if (intent.getIntExtra("geracao", geracao) != geracao) { pararAqui(startId); return START_NOT_STICKY; }
        ativo = true;
        // A foto chega depois (internet), sem segurar a notificação.
        if (foto != null && !foto.isEmpty() && !foto.equals(urlGuardada)) {
            new Thread(() -> {
                Bitmap b = Notificador.foto(foto, nome);
                fotoGuardada = b; urlGuardada = foto;
                if (ativo) try { getSystemService(NotificationManager.class).notify(ID, montar(nome, b, video, desde, situacao)); } catch (Exception ignored) {}
            }).start();
        }
        return START_NOT_STICKY;
    }

    private boolean mostrarNaFrente(Notification n, boolean video) {
        int tipos = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            if (tem(Manifest.permission.RECORD_AUDIO)) tipos |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
            if (video && tem(Manifest.permission.CAMERA)) tipos |= ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA;
            if (tipos == 0) return false; // sem microfone liberado não há ligação
            // Ligação nativa no sistema do celular (Telefonia): o tipo "ligação" deixa o Android manter o app no fundo.
            LigacaoNativa l = LigacaoNativa.atual();
            if (l != null && !l.terminou() && Telefonia.temConexao(l.id)) {
                try { ServiceCompat.startForeground(this, ID, n, tipos | ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL); return true; } catch (Exception ignored) {}
            }
        }
        try { ServiceCompat.startForeground(this, ID, n, tipos); return true; }
        catch (Exception e) {
            // Câmera recusada pelo Android (ex.: app no fundo): tenta só com o microfone.
            if (Build.VERSION.SDK_INT >= 30 && (tipos & ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA) != 0) {
                try { ServiceCompat.startForeground(this, ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE); return true; } catch (Exception ignored) {}
            }
            return false;
        }
    }

    private boolean tem(String p) { return ContextCompat.checkSelfPermission(this, p) == PackageManager.PERMISSION_GRANTED; }

    private Notification montar(String nome, Bitmap bmp, boolean video, long desde, String situacao) {
        criarCanal(this);
        Person quem = new Person.Builder().setName(nome).setIcon(IconCompat.createWithBitmap(bmp)).setImportant(true).build();
        PendingIntent encerrar = PendingIntent.getService(this, ID + 1,
            new Intent(this, LigacaoServico.class).setAction(ACAO_ENCERRAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent volta = new Intent(this, LigacaoNativa.ocupado() ? EmLigacaoActivity.class : MainActivity.class).setAction("hf.VOLTAR_LIGACAO")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent abrir = PendingIntent.getActivity(this, ID + 2, volta, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_stat_hf)
            .setColor(Notificador.CIANO)
            .setLargeIcon(bmp)
            .setContentTitle(nome)
            .setContentText(situacao.isEmpty() ? (video ? "Chamada de vídeo · Help Floripa" : "Chamada de voz · Help Floripa") : situacao)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setContentIntent(abrir)
            .setStyle(NotificationCompat.CallStyle.forOngoingCall(quem, encerrar).setIsVideo(video))
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE);
        if (desde > 0) b.setWhen(desde).setShowWhen(true).setUsesChronometer(true);
        return b.build();
    }

    static void criarCanal(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CANAL) != null) return;
        NotificationChannel c = new NotificationChannel(CANAL, "Ligação em andamento", NotificationManager.IMPORTANCE_LOW);
        c.setDescription("Mostra a ligação enquanto você usa outro app, com o tempo e o botão Encerrar");
        c.setSound(null, null);
        c.enableVibration(false);
        c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(c);
    }

    // Só para se não chegou outro pedido depois deste (ligação nova logo em seguida): parar no meio dele fecharia o app.
    private void pararAqui(int pedido) {
        ativo = false;
        try { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE); } catch (Exception ignored) {}
        if (pedido > 0) stopSelf(pedido); else stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // A pessoa arrastou o app para fora da lista de recentes: a ligação acabou junto com a página.
        // A ligação nativa continua (não depende da página); a do site acabou junto com ela.
        LigacaoNativa n = LigacaoNativa.atual();
        if (n != null && !n.terminou()) { super.onTaskRemoved(rootIntent); return; }
        HFNotifPlugin.avisarLigacao("encerrar");
        pararAqui(-1);
        MainActivity.ligacaoAcabou();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
