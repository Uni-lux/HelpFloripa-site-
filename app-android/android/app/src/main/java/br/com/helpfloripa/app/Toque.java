package br.com.helpfloripa.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;

/**
 * Toque das ligações (23/12/2026). É o toque do próprio celular, em repetição, com vibração. Em alguns aparelhos (dois chips,
 * toque "Nenhum", música do cartão que o app não pode ler) o Android não entrega o som: nesses, toca o do Help Floripa
 * (res/raw/toque_help.ogg, feito para o app). Som e vibração escolhidos em Ajustes → Notificações → Ligações valem aqui também.
 */
final class Toque {
    private Toque() {}
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static final AudioAttributes COMO_TOQUE = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    private static MediaPlayer som;
    private static Vibrator vib;

    static Uri nosso(Context c) {
        return Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + c.getPackageName() + "/" + R.raw.toque_help);
    }
    /** O toque do celular, ou null se não há nenhum que toque de verdade. */
    static Uri doCelular(Context c) {
        try {
            Uri u = RingtoneManager.getActualDefaultRingtoneUri(c, RingtoneManager.TYPE_RINGTONE);
            if (u == null) return null;
            // O Android guarda uma cópia do toque que qualquer app pode ler; sem ela, o próprio arquivo.
            Uri copia = Uri.parse("content://settings/system/ringtone_cache");
            return abre(c, copia) ? copia : abre(c, u) ? u : null;
        } catch (Exception e) { return null; }
    }
    private static boolean abre(Context c, Uri u) {
        try (AssetFileDescriptor f = c.getContentResolver().openAssetFileDescriptor(u, "r")) { return f != null && f.getLength() != 0; }
        catch (Exception e) { return false; }
    }

    static int filtro(Context c) {
        try { return c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter(); }
        catch (Exception e) { return NotificationManager.INTERRUPTION_FILTER_UNKNOWN; }
    }
    static boolean naoPerturbe(Context c) {
        int f = filtro(c);
        return f != NotificationManager.INTERRUPTION_FILTER_ALL && f != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
    }
    /**
     * Quem toca é o app? No "Não perturbe" (que pode liberar algumas pessoas) e do Android 17 em diante (limita o som de app em
     * segundo plano), quem decide e toca é o canal da notificação.
     */
    static boolean peloApp(Context c) { return Build.VERSION.SDK_INT < 37 && !naoPerturbe(c); }

    /** A lua está ligada e as ligações do Help Floripa não têm permissão para tocar mesmo assim. */
    static boolean caladoPelaLua(Context c) {
        if (!naoPerturbe(c)) return false;
        try {
            NotificationChannel k = c.getSystemService(NotificationManager.class).getNotificationChannel(Notificador.canalLigacao(c));
            return k == null || !k.canBypassDnd() || filtro(c) == NotificationManager.INTERRUPTION_FILTER_NONE;
        } catch (Exception e) { return true; }
    }

    static synchronized boolean tocando() { return som != null || vib != null; }

    static synchronized void tocar(Context ctx) {
        final Context c = ctx.getApplicationContext();
        parar();
        try {
            AudioManager am = c.getSystemService(AudioManager.class);
            int modo = am == null ? AudioManager.RINGER_MODE_NORMAL : am.getRingerMode();
            if (modo == AudioManager.RINGER_MODE_SILENT || naoPerturbe(c)) return;
            // Falando no telefone do chip: só vibra (o toque sairia no meio da conversa).
            boolean noChip = am != null && am.getMode() == AudioManager.MODE_IN_CALL;
            NotificationChannel canal = null;
            try { canal = c.getSystemService(NotificationManager.class).getNotificationChannel(Notificador.canalLigacao(c)); } catch (Exception ignored) {}
            boolean mudo = canal != null && (canal.getSound() == null || canal.getImportance() < NotificationManager.IMPORTANCE_DEFAULT);
            if (modo == AudioManager.RINGER_MODE_NORMAL && !mudo && !noChip) {
                Uri dele = canal == null ? null : canal.getSound(); // a pessoa escolheu outro som nos ajustes do Android
                boolean padrao = dele == null || dele.equals(nosso(c)) || dele.equals(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE));
                Uri cel = doCelular(c);
                if (!(!padrao && comecar(c, dele)) && !(cel != null && comecar(c, cel))) comecar(c, nosso(c));
            }
            if (canal == null || canal.shouldVibrate() || modo == AudioManager.RINGER_MODE_VIBRATE) vibrar(c);
        } catch (Exception ignored) {}
    }
    private static boolean comecar(Context c, Uri u) {
        MediaPlayer m = new MediaPlayer();
        try {
            m.setAudioAttributes(COMO_TOQUE);
            m.setDataSource(c, u);
            m.setLooping(true);
            m.setOnErrorListener((x, a, b) -> { synchronized (Toque.class) { if (som == x) { som = null; try { x.release(); } catch (Exception ignored) {} if (!u.equals(nosso(c))) comecar(c, nosso(c)); } } return true; });
            m.prepare(); m.start();
            som = m; return true;
        } catch (Exception e) { try { m.release(); } catch (Exception ignored) {} return false; }
    }
    private static void vibrar(Context c) {
        Vibrator v = c.getSystemService(Vibrator.class);
        if (v == null || !v.hasVibrator()) return;
        VibrationEffect e = VibrationEffect.createWaveform(new long[]{0, 700, 250, 700, 1350}, 0);
        // Dizendo que é toque: com o app no fundo, o Android ignora vibração sem motivo declarado.
        if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, new VibrationAttributes.Builder().setUsage(VibrationAttributes.USAGE_RINGTONE).build());
        else v.vibrate(e, COMO_TOQUE);
        vib = v;
    }
    static synchronized void parar() {
        try { if (som != null) { som.stop(); som.release(); } } catch (Exception ignored) {}
        try { if (vib != null) vib.cancel(); } catch (Exception ignored) {}
        som = null; vib = null;
    }

    /** Tocando pelo canal: em alguns celulares, com a tela bloqueada, a notificação aparece muda. Sem som em 1,8 s, o app toca. */
    static void garantir(Context ctx, String id) {
        final Context c = ctx.getApplicationContext();
        H.postDelayed(() -> {
            try {
                if (!TocandoServico.tocando(id) || Chamadas.silenciada(id) || LigacaoNativa.ocupado() || tocando() || naoPerturbe(c)) return;
                AudioManager am = c.getSystemService(AudioManager.class);
                if (am == null) return;
                for (AudioPlaybackConfiguration p : am.getActivePlaybackConfigurations()) {
                    int uso = p.getAudioAttributes().getUsage();
                    if (uso == AudioAttributes.USAGE_NOTIFICATION_RINGTONE || uso == AudioAttributes.USAGE_NOTIFICATION) return; // já toca
                }
                tocar(c);
            } catch (Exception ignored) {}
        }, 1800);
    }

    /** Celular bloqueado com a tela apagada e sem a permissão de tela cheia: ao menos acende a tela com a ligação. */
    @SuppressWarnings("deprecation")
    static void acenderTela(Context c) {
        try {
            PowerManager pm = c.getSystemService(PowerManager.class);
            if (pm == null || pm.isInteractive() || naoPerturbe(c)) return;
            pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP, "hf:ligacao-tela").acquire(12000);
        } catch (Exception ignored) {}
    }
}
