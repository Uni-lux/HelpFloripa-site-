package br.com.helpfloripa.app;

import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

/**
 * Toque das ligações (23/12/2026). O toque é o do próprio celular. Em alguns aparelhos (dois chips, toque "Nenhum", música do
 * cartão que o app não pode ler) o Android não entrega o som e, no lugar, toca um bipe de reserva que parece um despertador
 * (relato do dono). Nesses, toca o do Help Floripa (res/raw/toque_help.ogg, feito para o app).
 */
final class Toque {
    private Toque() {}
    private static final Handler H = new Handler(Looper.getMainLooper());

    /** O toque de agora é o que substitui o da notificação: para junto com ela (Notificador.tirar). */
    static volatile boolean daNotificacao;

    static Uri nosso(Context c) {
        return Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + c.getPackageName() + "/" + R.raw.toque_help);
    }
    /** O toque do celular, ou null se não há nenhum que toque de verdade. */
    static Uri doCelular(Context c) {
        try {
            Uri u = RingtoneManager.getActualDefaultRingtoneUri(c, RingtoneManager.TYPE_RINGTONE);
            if (u == null) return null;
            // O Android guarda uma cópia do toque que qualquer app pode ler; sem ela, o próprio arquivo.
            return abre(c, Uri.parse("content://settings/system/ringtone_cache")) || abre(c, u) ? u : null;
        } catch (Exception e) { return null; }
    }
    static Uri som(Context c) { Uri u = doCelular(c); return u != null ? u : nosso(c); }

    private static boolean abre(Context c, Uri u) {
        try (AssetFileDescriptor f = c.getContentResolver().openAssetFileDescriptor(u, "r")) { return f != null && f.getLength() != 0; }
        catch (Exception e) { return false; }
    }

    static boolean naoPerturbe(Context c) {
        try {
            int f = c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
            return f != NotificationManager.INTERRUPTION_FILTER_ALL && f != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
        } catch (Exception e) { return false; }
    }

    /**
     * Confere, um instante depois de a notificação aparecer, se a ligação está mesmo tocando. Em alguns celulares, com a tela
     * bloqueada, a notificação aparece muda. Com o som do celular ligado e nada tocando, o app toca.
     */
    static void garantir(Context ctx, String id) {
        final Context c = ctx.getApplicationContext();
        H.postDelayed(() -> {
            try {
                if (!Notificador.ativa(c, "chamada-" + id) || Telefonia.silenciada(id) || Telefonia.acabadas.contains(id)) return;
                if (LigacaoNativa.ocupado() || HFNotifPlugin.tocando() || naoPerturbe(c)) return;
                AudioManager am = c.getSystemService(AudioManager.class);
                if (am == null || am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL || !Notificador.canalComSom(c)) return;
                for (AudioPlaybackConfiguration p : am.getActivePlaybackConfigurations()) {
                    int uso = p.getAudioAttributes().getUsage();
                    if (uso == AudioAttributes.USAGE_NOTIFICATION_RINGTONE || uso == AudioAttributes.USAGE_NOTIFICATION) return; // já toca
                }
                HFNotifPlugin.tocarToque(c, false);
                daNotificacao = true;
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
