package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Base64;
import android.util.LruCache;
import androidx.exifinterface.media.ExifInterface;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Fotos, figurinhas, mapas e áudios da conversa nativa: baixa uma vez, guarda no cache do app (até 200 MB, saem os mais antigos) e
 * abre de novo sem internet. Só endereços conhecidos: Storage do Firebase, o próprio site e o mapa.
 */
final class MsgMidia {
    private MsgMidia() {}
    interface Pronto { void ok(Bitmap b); }
    interface Arquivo { void ok(File f); }
    private static final LruCache<String, Bitmap> MEM = new LruCache<String, Bitmap>((int) Math.max(48L << 20, Math.min(128L << 20, Runtime.getRuntime().maxMemory() / 3))) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); }
    };
    private static final ExecutorService FILA = Executors.newFixedThreadPool(4);
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static final Map<String, List<Pronto>> ESPERA = new HashMap<>();
    private static final Map<String, Long> FALHOU = new HashMap<>();
    private static volatile int geracao;
    private static long limpou;
    private static final long TETO = 200L << 20, MAX = 25L << 20;

    static boolean enderecoOk(String u) {
        if (u == null || u.isEmpty()) return false;
        if (u.startsWith("data:")) return u.length() < 1_600_000 && u.contains(";base64,");
        return u.startsWith("https://firebasestorage.googleapis.com/") || u.startsWith("https://storage.googleapis.com/") || u.startsWith("https://helpfloripa.com.br/")
            || u.startsWith("https://tile.openstreetmap.org/") || u.startsWith("https://lh3.googleusercontent.com/");
    }
    static File pasta(Context c) { return new File(c.getCacheDir(), "msgs-midia"); }
    private static File arquivo(Context c, String u) { return new File(pasta(c), FotosLista.chave(u)); }

    /** A imagem, com o lado maior até "lado" px. Já na memória = na hora; devolve null e chama "p" depois. */
    static Bitmap imagem(Context c0, String u, int lado, Pronto p) {
        if (!enderecoOk(u)) return null;
        String k = lado + "|" + (u.length() > 300 ? FotosLista.chave(u) : u);
        Bitmap b = MEM.get(k);
        if (b != null) return b;
        Long f = FALHOU.get(k);
        if (f != null && SystemClock.elapsedRealtime() - f < 30000) return null;
        List<Pronto> l = ESPERA.get(k);
        if (l != null) { if (p != null) l.add(p); return null; }
        l = new ArrayList<>(); if (p != null) l.add(p); ESPERA.put(k, l);
        Context c = c0.getApplicationContext(); int ger = geracao;
        FILA.execute(() -> {
            Bitmap r = null;
            try { File a = trazer(c, u, ger); if (a != null) { r = abrir(a, lado); if (r == null) a.delete(); } } catch (OutOfMemoryError | Exception ignored) {}
            Bitmap fim = ger == geracao ? r : null;
            if (fim != null) MEM.put(k, fim);
            H.post(() -> { List<Pronto> q = ESPERA.remove(k); if (fim == null) FALHOU.put(k, SystemClock.elapsedRealtime()); else FALHOU.remove(k); if (q != null) for (Pronto x : q) x.ok(fim); });
        });
        return null;
    }
    static void arquivo(Context c0, String u, Arquivo f) {
        Context c = c0.getApplicationContext(); int ger = geracao;
        FILA.execute(() -> { File a = null; try { if (enderecoOk(u)) a = trazer(c, u, ger); } catch (Exception ignored) {} File r = ger == geracao ? a : null; H.post(() -> f.ok(r)); });
    }
    // Baixa (ou copia do texto) para a pasta; o nome é o SHA-256 do endereço.
    private static File trazer(Context c, String u, int ger) throws Exception {
        File f = arquivo(c, u);
        if (f.length() > 0) { f.setLastModified(System.currentTimeMillis()); return f; }
        File dir = pasta(c); dir.mkdirs();
        File t = File.createTempFile("baixando", ".tmp", dir);
        boolean ok = false; HttpURLConnection con = null;
        try {
            if (u.startsWith("data:")) { try (FileOutputStream o = new FileOutputStream(t)) { o.write(Base64.decode(u.substring(u.indexOf(";base64,") + 8), Base64.DEFAULT)); } ok = true; }
            else {
                con = (HttpURLConnection) new URL(u).openConnection();
                con.setConnectTimeout(8000); con.setReadTimeout(15000); con.setInstanceFollowRedirects(false);
                con.setRequestProperty("User-Agent", "HelpFloripa-App");
                if (con.getResponseCode() == 200) try (InputStream in = con.getInputStream(); FileOutputStream o = new FileOutputStream(t)) {
                    byte[] b = new byte[32768]; int n; long s = 0; ok = true;
                    while ((n = in.read(b)) > 0) { s += n; if (s > MAX) { ok = false; break; } o.write(b, 0, n); }
                }
            }
            if (ok && ger == geracao && t.length() > 0 && t.renameTo(f)) { limpar(dir); return f; }
            return null;
        } finally { if (con != null) con.disconnect(); t.delete(); }
    }
    private static synchronized void limpar(File dir) {
        long agora = SystemClock.elapsedRealtime();
        if (limpou > 0 && agora - limpou < 300000) return;
        limpou = agora;
        File[] fs = dir.listFiles(); if (fs == null) return;
        long s = 0; for (File f : fs) s += f.length();
        if (s < TETO) return;
        Map<File, Long> em = new HashMap<>(); for (File f : fs) em.put(f, f.lastModified()); // a hora pode mudar no meio da ordenação
        java.util.Arrays.sort(fs, (a, b) -> Long.compare(em.get(a), em.get(b)));
        for (File f : fs) { if (s < TETO * 3 / 4) break; s -= f.length(); f.delete(); }
    }
    static Bitmap abrir(File f, int lado) {
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getPath(), o);
        if (o.outWidth <= 0 || o.outHeight <= 0 || (long) o.outWidth * o.outHeight > 210_000_000L || Math.max(o.outWidth, o.outHeight) > 20000) return null; // imagem-bomba
        int s = 1; while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= lado) s *= 2;
        BitmapFactory.Options d = new BitmapFactory.Options(); d.inSampleSize = s;
        int maior = Math.max(o.outWidth, o.outHeight) / s; if (maior > lado * 1.1f) { d.inScaled = true; d.inDensity = maior; d.inTargetDensity = lado; } // no tamanho pedido: antes sobrava até 4x de memória
        Bitmap b = BitmapFactory.decodeFile(f.getPath(), d);
        if (b == null) return null; b.setDensity(Bitmap.DENSITY_NONE);
        try { // foto em pé gravada deitada
            int g = new ExifInterface(f.getPath()).getRotationDegrees();
            if (g != 0) { Matrix m = new Matrix(); m.postRotate(g); b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true); }
        } catch (Exception ignored) {}
        return b;
    }
    /** Figurinha animada (WebP): o desenho que anda; parada ou celular antigo = null. */
    static android.graphics.drawable.Drawable animada(File f) {
        if (Build.VERSION.SDK_INT < 28 || f == null) return null;
        try { android.graphics.drawable.Drawable d = ImageDecoder.decodeDrawable(ImageDecoder.createSource(f)); return d instanceof android.graphics.drawable.AnimatedImageDrawable ? d : null; }
        catch (Exception | OutOfMemoryError e) { return null; }
    }
    static void apagarTudo(Context c) {
        geracao++; MsgConversa.esquecer(); MEM.evictAll(); FALHOU.clear();
        for (String n : new String[]{"msgs-midia", "msgs-conversas"}) { File[] fs = new File(c.getCacheDir(), n).listFiles(); if (fs != null) for (File f : fs) f.delete(); }
    }
}
