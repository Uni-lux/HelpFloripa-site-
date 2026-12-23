package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.util.LruCache;
import android.widget.ImageView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Fotos redondas das telas nativas (lista de conversas, 22/12/2026). Memória + pasta do cache do app: a lista abre com as
 * fotos já guardadas, sem esperar a internet. Só baixa de endereços do site (Storage do Firebase e fotos do Google);
 * fotos antigas em "data:image" são lidas do próprio texto (até ~1,4 MB). Sem foto ou com erro = as iniciais.
 * A ImageView guarda o endereço pedido na tag: uma linha reaproveitada da lista não recebe a foto de outra pessoa.
 */
final class FotosLista {
    private FotosLista() {}
    private static final LruCache<String, Bitmap> MEM = new LruCache<String, Bitmap>(12 * 1024 * 1024) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); }
    };
    private static final ExecutorService FILA = Executors.newFixedThreadPool(3);
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static final int LADO = 144;
    // A mesma foto pedida por várias linhas ao mesmo tempo é baixada uma vez só (as linhas esperam por ela).
    private static final java.util.Map<String, java.util.List<ImageView>> BAIXANDO = new java.util.HashMap<>();

    private static final java.util.Map<String, Long> FALHOU = new java.util.HashMap<>();

    static boolean enderecoOk(String url) {
        if (url == null || url.isEmpty()) return false;
        if (url.startsWith("data:image/")) return url.length() < 1_400_000 && url.contains(";base64,");
        return url.startsWith("https://firebasestorage.googleapis.com/") || url.startsWith("https://lh3.googleusercontent.com/")
            || url.startsWith("https://storage.googleapis.com/");
    }
    // Nome do arquivo pelo SHA-256 do endereço (com o hashCode, dois endereços podiam cair no mesmo arquivo = foto trocada).
    static String chave(String url) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(url.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder();
            for (int i = 0; i < 16; i++) b.append(String.format("%02x", h[i]));
            return b.toString();
        } catch (Exception e) { return Integer.toHexString(url.hashCode()) + "_" + url.length(); }
    }
    // Muda ao sair da conta: uma foto que ainda estava baixando não volta para a memória nem para a pasta depois.
    private static volatile int geracao;
    private static File arquivo(Context c, String url) { return new File(new File(c.getCacheDir(), "fotos-lista"), chave(url) + ".png"); }

    static void pintar(Context c, ImageView v, String url, String nome) {
        String alvo = enderecoOk(url) ? url : "";
        v.setTag(alvo);
        Bitmap b = alvo.isEmpty() ? null : MEM.get(alvo);
        if (b != null) { v.setImageBitmap(b); return; }
        String chIni = "ini:" + Notificador.siglas(nome);
        Bitmap ini = MEM.get(chIni);
        if (ini == null) { ini = Notificador.iniciais(nome); MEM.put(chIni, ini); }
        v.setImageBitmap(ini);
        if (alvo.isEmpty()) return;
        // Foto que não abriu (apagada, sem internet): tenta de novo só depois de 1 min, não a cada vez que a lista se desenha.
        Long falhou = FALHOU.get(alvo);
        if (falhou != null && android.os.SystemClock.elapsedRealtime() - falhou < 60000) return;
        java.util.List<ImageView> esperando = BAIXANDO.get(alvo);
        if (esperando != null) { if (!esperando.contains(v)) esperando.add(v); return; }
        esperando = new java.util.ArrayList<>(); esperando.add(v);
        BAIXANDO.put(alvo, esperando);
        final Context app = c.getApplicationContext();
        final int ger = geracao;
        FILA.execute(() -> {
            Bitmap r = ger == geracao ? carregar(app, alvo, ger) : null;
            if (r != null && ger == geracao) MEM.put(alvo, r);
            H.post(() -> {
                java.util.List<ImageView> l = BAIXANDO.remove(alvo);
                if (r == null) FALHOU.put(alvo, android.os.SystemClock.elapsedRealtime()); else FALHOU.remove(alvo);
                if (r == null || l == null) return;
                for (ImageView x : l) if (alvo.equals(x.getTag())) x.setImageBitmap(r);
            });
        });
    }

    private static Bitmap carregar(Context c, String url, int ger) {
        File f = arquivo(c, url);
        if (f.exists()) { Bitmap b = BitmapFactory.decodeFile(f.getPath()); if (b != null) return b; }
        byte[] bytes = null;
        if (url.startsWith("data:image/")) {
            try { bytes = Base64.decode(url.substring(url.indexOf(";base64,") + 8), Base64.DEFAULT); } catch (Exception ignored) {}
        } else {
            HttpURLConnection con = null;
            try {
                con = (HttpURLConnection) new URL(url).openConnection();
                con.setConnectTimeout(6000); con.setReadTimeout(8000);
                con.setInstanceFollowRedirects(false);
                if (con.getResponseCode() != 200) return null;
                try (InputStream in = con.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
                    byte[] buf = new byte[16384]; int n, total = 0;
                    while ((n = in.read(buf)) > 0) { total += n; if (total > 6 * 1024 * 1024) return null; o.write(buf, 0, n); }
                    bytes = o.toByteArray();
                }
            } catch (Exception ignored) { return null; }
            finally { if (con != null) con.disconnect(); }
        }
        if (bytes == null || bytes.length == 0) return null;
        try {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(bytes, 0, bytes.length, o);
            if (o.outWidth <= 0 || o.outHeight <= 0 || (long) o.outWidth * o.outHeight > 60_000_000L) return null; // imagem-bomba
            int s = 1;
            while (Math.min(o.outWidth, o.outHeight) / (s * 2) >= LADO) s *= 2;
            BitmapFactory.Options d = new BitmapFactory.Options(); d.inSampleSize = s;
            Bitmap b = BitmapFactory.decodeByteArray(bytes, 0, bytes.length, d);
            if (b == null) return null;
            Bitmap r = Notificador.redonda(b);
            if (ger == geracao) try {
                f.getParentFile().mkdirs();
                try (FileOutputStream out = new FileOutputStream(f)) { r.compress(Bitmap.CompressFormat.PNG, 100, out); }
            } catch (Exception ignored) {}
            return r;
        } catch (OutOfMemoryError e) { return null; }
    }

    /** Desenho do próprio app em círculo (ex.: a foto das Notas). */
    static Bitmap redondaDoApp(Context c, int id) {
        String k = "app:" + id; Bitmap b = MEM.get(k);
        if (b == null) { b = Notificador.redonda(BitmapFactory.decodeResource(c.getResources(), id)); MEM.put(k, b); }
        return b;
    }

    /** Sair da conta: as fotos guardadas da lista saem do aparelho. */
    static void apagarTudo(Context c) {
        geracao++;
        MEM.evictAll();
        File[] fs = new File(c.getCacheDir(), "fotos-lista").listFiles();
        if (fs != null) for (File f : fs) { try { f.delete(); } catch (Exception ignored) {} }
    }
}
