package br.com.helpfloripa.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import androidx.core.content.LocusIdCompat;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;

/**
 * Cada conversa é registrada no Android como "conversa com uma pessoa" (23/12/2026, print do dono: a notificação mostrava a
 * ponte no lugar da foto). Do Android 11 em diante a foto só vai para o lugar do ícone quando a notificação aponta para um
 * atalho de conversa (ShortcutInfo de longa duração com a pessoa); sem ele, vários celulares põem o ícone do app.
 * O atalho também aparece ao segurar o ícone do app, como nos outros mensageiros, e abre a conversa (AtalhoActivity).
 */
final class Pessoas {
    private static final String PREFS = "hf_pessoas";
    private Pessoas() {}

    static String id(String conv) { return "conv-" + conv; }

    /** Só o id de uma conversa do site (duas contas): nada de endereço nem de outros caracteres. */
    static boolean conversaOk(String conv) { return conv != null && conv.matches("[A-Za-z0-9_-]{3,300}"); }

    /** Registra (ou atualiza) a conversa e liga a notificação a ela. Nunca atrapalha a notificação. */
    static void ligar(Context ctx, NotificationCompat.Builder b, String conv, Person quem, Bitmap foto, String marcaFoto) {
        if (!conversaOk(conv) || quem == null || foto == null) return;
        try {
            String id = id(conv), nome = quem.getName() == null ? "Conversa" : quem.getName().toString().trim();
            if (nome.isEmpty()) nome = "Conversa";
            // O Android limita quantas vezes por dia um app no fundo mexe nos atalhos: só quando o nome ou a foto mudam.
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String marca = nome + "|" + (marcaFoto == null ? "" : marcaFoto);
            if (!marca.equals(sp.getString(id, null)) || !existe(ctx, id)) {
                Intent i = new Intent(ctx, AtalhoActivity.class).setAction(Intent.ACTION_VIEW)
                    .putExtra("destino", "conversa").putExtra("conversa", conv);
                ShortcutInfoCompat s = new ShortcutInfoCompat.Builder(ctx, id)
                    .setShortLabel(nome).setLongLabel(nome).setPerson(quem).setLongLived(true)
                    .setLocusId(new LocusIdCompat(id))
                    .setIcon(IconCompat.createWithAdaptiveBitmap(adaptar(foto))).setIntent(i).build();
                if (ShortcutManagerCompat.pushDynamicShortcut(ctx, s)) sp.edit().putString(id, marca).apply();
            }
            b.setShortcutId(id).setLocusId(new LocusIdCompat(id));
        } catch (Exception ignored) {}
    }

    private static boolean existe(Context ctx, String id) {
        for (ShortcutInfoCompat s : ShortcutManagerCompat.getShortcuts(ctx, ShortcutManagerCompat.FLAG_MATCH_DYNAMIC | ShortcutManagerCompat.FLAG_MATCH_CACHED))
            if (id.equals(s.getId())) return true;
        return false;
    }

    /** O Android recorta o ícone (círculo, quadrado redondo...) e só mostra o miolo: a foto fica inteira nele. */
    static Bitmap adaptar(Bitmap foto) {
        int lado = 324, miolo = 220; // 108 e 72 (a parte que aparece), com um fio de sobra
        Bitmap out = Bitmap.createBitmap(lado, lado, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        c.drawColor(0xFF0B1B2A);
        float m = (lado - miolo) / 2f;
        c.drawBitmap(foto, null, new RectF(m, m, m + miolo, m + miolo), new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG));
        return out;
    }

    /** Saiu da conta: nomes e fotos das conversas não ficam no celular. */
    static void esquecer(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            java.util.List<String> ids = new java.util.ArrayList<>(sp.getAll().keySet());
            ShortcutManagerCompat.removeAllDynamicShortcuts(ctx);
            if (!ids.isEmpty()) ShortcutManagerCompat.removeLongLivedShortcuts(ctx, ids);
            sp.edit().clear().apply();
        } catch (Exception ignored) {}
    }
}
