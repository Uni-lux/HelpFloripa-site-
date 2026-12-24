package br.com.helpfloripa.app;

import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** Guarda na galeria (pasta "Help Floripa") uma foto ou um vídeo da conversa. */
final class MsgBaixar {
    private MsgBaixar() {}
    interface Fim { void ok(boolean certo); }
    static String mime(byte[] b) {
        if (b.length > 11 && (b[0] & 255) == 0xFF && (b[1] & 255) == 0xD8) return "image/jpeg";
        if (b.length > 11 && (b[0] & 255) == 0x89 && b[1] == 'P') return "image/png";
        if (b.length > 11 && b[0] == 'R' && b[8] == 'W' && b[9] == 'E') return "image/webp";
        if (b.length > 11 && b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p') return "video/mp4";
        if (b.length > 11 && (b[0] & 255) == 0x1A && (b[1] & 255) == 0x45) return "video/webm";
        return "";
    }
    static void guardar(Context c, File f, Fim fim) {
        Handler h = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            boolean ok = false; Uri u = null;
            try {
                byte[] b = new byte[16]; try (InputStream i = new FileInputStream(f)) { if (i.read(b) < 12) throw new java.io.IOException(); }
                String m = mime(b); if (m.isEmpty()) throw new java.io.IOException(); boolean video = m.startsWith("video");
                ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, "HelpFloripa_" + System.currentTimeMillis() + "." + (m.endsWith("jpeg") ? "jpg" : m.substring(6))); v.put(MediaStore.MediaColumns.MIME_TYPE, m);
                if (Build.VERSION.SDK_INT >= 29) { v.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Help Floripa"); v.put(MediaStore.MediaColumns.IS_PENDING, 1); }
                u = c.getContentResolver().insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                try (InputStream i = new FileInputStream(f); OutputStream o = c.getContentResolver().openOutputStream(u)) { byte[] q = new byte[65536]; int n; while ((n = i.read(q)) > 0) o.write(q, 0, n); }
                if (Build.VERSION.SDK_INT >= 29) { ContentValues p = new ContentValues(); p.put(MediaStore.MediaColumns.IS_PENDING, 0); c.getContentResolver().update(u, p, null, null); }
                ok = true;
            } catch (Exception e) { if (u != null) try { c.getContentResolver().delete(u, null, null); } catch (RuntimeException ignored) {} }
            boolean r = ok; h.post(() -> fim.ok(r));
        }).start();
    }
}
