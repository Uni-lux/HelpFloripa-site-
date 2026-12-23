package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.AppOpsManager;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;
import android.util.Rational;
import java.util.Collections;

/**
 * Janelinha flutuante (picture-in-picture) das chamadas de vídeo, usada pela tela nativa (EmLigacaoActivity) e pela
 * ligação feita pelo site dentro do app (MainActivity). 22/12/2026, relato do dono: saindo do app, a janelinha não
 * aparecia e o vídeo parava.
 */
final class JanelaPip {
    private JanelaPip() {}

    /** O celular tem janelinha (alguns aparelhos/Android Go não têm). */
    static boolean existe(Context c) {
        return Build.VERSION.SDK_INT >= 26 && c.getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE);
    }

    /** A pessoa (ou o fabricante: Xiaomi, alguns Samsung) não desligou a janelinha deste app nas configurações. */
    static boolean permitida(Context c) {
        if (!existe(c)) return false;
        try {
            AppOpsManager ops = c.getSystemService(AppOpsManager.class);
            if (ops == null) return true;
            int m = Build.VERSION.SDK_INT >= 29
                ? ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_PICTURE_IN_PICTURE, Process.myUid(), c.getPackageName())
                : ops.checkOpNoThrow(AppOpsManager.OPSTR_PICTURE_IN_PICTURE, Process.myUid(), c.getPackageName());
            return m == AppOpsManager.MODE_ALLOWED || m == AppOpsManager.MODE_DEFAULT;
        } catch (Exception e) { return true; }
    }

    /** Abre o ajuste da janelinha deste app (ou, se o celular não tiver essa tela, a página do app nas configurações). */
    static void abrirAjuste(Activity a) {
        Uri pkg = Uri.parse("package:" + a.getPackageName());
        try { a.startActivity(new Intent("android.settings.PICTURE_IN_PICTURE_SETTINGS", pkg)); return; } catch (Exception ignored) {}
        try { a.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)); } catch (Exception ignored) {}
    }

    /** Janelinha 9:16 com o botão Encerrar (vai para o LigacaoServico, que encerra a ligação nativa ou a do site). */
    static PictureInPictureParams params(Context c, boolean autoEntrar) {
        PictureInPictureParams.Builder b = new PictureInPictureParams.Builder().setAspectRatio(new Rational(9, 16));
        if (autoEntrar) {
            Intent fim = new Intent(c, LigacaoServico.class).setAction(LigacaoServico.ACAO_ENCERRAR);
            PendingIntent pf = PendingIntent.getService(c, 7311, fim, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            RemoteAction encerrar = new RemoteAction(Icon.createWithResource(c, R.drawable.ic_lig_recusar), "Encerrar", "Encerrar a ligação", pf);
            LigacaoNativa l = LigacaoNativa.atual();
            if (l != null && !l.terminou()) { // na ligação do app, também dá para calar o microfone e desligar a câmera sem abrir a tela
                PendingIntent pm = PendingIntent.getService(c, 7312, new Intent(c, LigacaoServico.class).setAction(LigacaoServico.ACAO_MIC), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                String t = l.mic ? "Silenciar" : "Ligar o microfone";
                RemoteAction mic = new RemoteAction(Icon.createWithResource(c, l.mic ? R.drawable.ic_lig_mic : R.drawable.ic_lig_mic_off), t, t, pm);
                PendingIntent pc = PendingIntent.getService(c, 7313, new Intent(c, LigacaoServico.class).setAction(LigacaoServico.ACAO_CAM), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                String tc = l.cam ? "Desligar a câmera" : "Ligar a câmera";
                b.setActions(java.util.Arrays.asList(mic, encerrar, new RemoteAction(Icon.createWithResource(c, l.cam ? R.drawable.ic_lig_video : R.drawable.ic_lig_video_off), tc, tc, pc)));
            } else b.setActions(Collections.singletonList(encerrar));
        }
        if (Build.VERSION.SDK_INT >= 31) { b.setAutoEnterEnabled(autoEntrar); b.setSeamlessResizeEnabled(true); }
        return b.build();
    }
}
