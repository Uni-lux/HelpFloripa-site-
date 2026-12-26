package br.com.helpfloripa.app;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.Parcelable;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * O que outro app mandou pelo "Compartilhar" do Android (22/12/2026): fotos, vídeos, arquivos (PDF, Word, Excel, PowerPoint, texto) e textos/links.
 * A permissão de ler o arquivo do outro app acaba quando a nossa tela fecha: por isso tudo é COPIADO antes, para uma pasta
 * só do app, e a página do site lê dali (RecebidoPlugin). As cópias saem depois de lidas, ao sair da conta ou em um dia.
 *
 * Quem manda é qualquer app instalado, então nada do que chega é confiável: só content:// de OUTRO app (um app mal-intencionado
 * poderia apontar para um arquivo nosso), só foto, vídeo e documento da lista, com limite de tamanho e de quantidade, e texto cortado.
 */
final class Recebido {
    static final int MAX_ITENS = 10, MAX_NOSSOS = 20 /* escolhidas dentro do app: 20 fotos por publicação */, MAX_TEXTO = 4000;
    static final long MAX_FOTO = 60L << 20, MAX_VIDEO = 200L << 20, MAX_DOC = 20L << 20;
    private static final String OF = "application/vnd.openxmlformats-officedocument.";
    private static final String PASTA = "recebido";

    static boolean idValido(String id) { return id != null && id.matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}"); }

    /** Só arquivo entregue por outro app. "10@pacote" = o mesmo provedor visto de outro perfil do celular. */
    static boolean aceita(String esquema, String autoridade, String pacote) {
        if (!"content".equals(esquema) || autoridade == null || autoridade.isEmpty()) return false;
        String a = autoridade.substring(autoridade.lastIndexOf('@') + 1).toLowerCase(Locale.ROOT);
        return !a.isEmpty() && !a.equals(pacote) && !a.startsWith(pacote + ".");
    }

    /** 1 = foto, 2 = vídeo, 3 = documento, 0 = outra coisa (programa, ZIP, contato, desenho SVG...). O servidor examina o documento depois. */
    static int tipo(String mime) {
        String m = mime == null ? "" : mime.toLowerCase(Locale.ROOT);
        if (m.startsWith("image/")) return m.startsWith("image/svg") ? 0 : 1;
        if (m.startsWith("video/")) return 2;
        return m.equals("application/pdf") || m.equals("text/plain") || m.equals(OF + "wordprocessingml.document") || m.equals(OF + "spreadsheetml.sheet")
            || m.equals(OF + "presentationml.presentation") ? 3 : 0;
    }

    /** O nome do documento termina com a extensão do tipo (o site e o servidor conferem por ela). */
    static String nomeDoc(String nome, String mime) {
        String m = mime.toLowerCase(Locale.ROOT);
        String e = m.endsWith("pdf") ? ".pdf" : m.endsWith("wordprocessingml.document") ? ".docx" : m.endsWith("spreadsheetml.sheet") ? ".xlsx" : m.endsWith("presentationml.presentation") ? ".pptx" : ".txt";
        String n = nome == null ? "" : nome.trim();
        return n.toLowerCase(Locale.ROOT).endsWith(e) ? n : (n.isEmpty() ? "arquivo" : n) + e;
    }

    /** Fotos que a página abre direto; as outras (HEIC, RAW, TIFF...) viram JPEG. */
    static boolean fotoComum(String mime) {
        String m = mime == null ? "" : mime.toLowerCase(Locale.ROOT);
        return m.equals("image/jpeg") || m.equals("image/jpg") || m.equals("image/png") || m.equals("image/webp") || m.equals("image/gif");
    }

    /** Texto + título: o navegador manda o nome da página separado do link. */
    static String juntarTexto(CharSequence assunto, CharSequence texto) {
        String t = texto == null ? "" : texto.toString().trim(), a = assunto == null ? "" : assunto.toString().trim();
        // O título só entra quando o texto é um link sozinho (num texto comum ele seria repetição).
        if (!a.isEmpty() && !t.contains(a) && (t.isEmpty() || t.matches("(?i)https?://\\S+"))) t = t.isEmpty() ? a : a + "\n" + t;
        if (t.length() <= MAX_TEXTO) return t;
        int fim = Character.isHighSurrogate(t.charAt(MAX_TEXTO - 1)) ? MAX_TEXTO - 1 : MAX_TEXTO; // não corta um emoji no meio
        return t.substring(0, fim);
    }

    static String nomeLimpo(String nome, String padrao) {
        String n = nome == null ? "" : nome.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (n.length() > 100) n = n.substring(n.length() - 100);
        return n.isEmpty() ? padrao : n;
    }

    @SuppressWarnings("deprecation")
    static List<Uri> uris(Intent i) {
        List<Uri> r = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) {
                ArrayList<Parcelable> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (l != null) for (Object p : l) if (p instanceof Uri) r.add((Uri) p);
            } else {
                Object p = i.getParcelableExtra(Intent.EXTRA_STREAM);
                if (p instanceof Uri) r.add((Uri) p);
            }
        } catch (RuntimeException ignored) {} // conteúdo estranho de outro app
        return r;
    }

    interface Parar { boolean agora(); }

    static final class Resultado {
        String id = ""; int entraram, foraTipo, foraTamanho, foraErro; String texto = "";
        boolean vazio() { return entraram == 0 && texto.isEmpty(); }
    }

    static File pasta(Context c, String id) { return new File(new File(c.getCacheDir(), PASTA), id); }

    /** Copia tudo (fora da linha principal). "parar" = a pessoa cancelou. */
    static Resultado copiar(Context c, List<Uri> uris, String texto, Parar parar) { return copiar(c, uris, texto, parar, false); }

    /** Escolhidas na galeria ou tiradas na câmera do app (CriarPlugin): vieram das nossas telas, então o arquivo pode ser nosso. */
    static Resultado copiarNossos(Context c, List<Uri> uris) {
        Resultado r = copiar(c, uris, "", () -> false, true);
        // A foto da câmera já está copiada: a de antes não fica no celular.
        for (Uri u : uris) if ((c.getPackageName() + ".fileprovider").equals(u.getAuthority())) try { c.getContentResolver().delete(u, null, null); } catch (RuntimeException ignored) {}
        return r;
    }

    private static Resultado copiar(Context c, List<Uri> uris, String texto, Parar parar, boolean nossos) {
        limpar(c, 86400000L);
        Resultado r = new Resultado();
        r.texto = texto;
        r.id = UUID.randomUUID().toString();
        File dir = pasta(c, r.id);
        JSONArray itens = new JSONArray();
        if (!dir.mkdirs()) { r.foraErro = uris.size(); r.texto = ""; return r; }
        ContentResolver cr = c.getContentResolver();
        for (Uri u : uris) {
            if (parar.agora()) break;
            if (itens.length() >= (nossos ? MAX_NOSSOS : MAX_ITENS)) { r.foraTamanho++; continue; }
            if (nossos ? !"content".equals(u.getScheme()) : !aceita(u.getScheme(), u.getAuthority(), c.getPackageName())) { r.foraErro++; continue; }
            int n = itens.length();
            File f = new File(dir, String.valueOf(n));
            try {
                String mime = cr.getType(u);
                String nome = nomeDe(cr, u);
                if (tipo(mime) == 0) { String m = pelaExtensao(nome); if (m != null && (mime == null || mime.equals("application/octet-stream"))) mime = m; }
                int t = tipo(mime);
                if (t == 0) { r.foraTipo++; continue; }
                if (t == 1 && !fotoComum(mime) && gravarJpeg(cr, u, f)) { mime = "image/jpeg"; nome = "foto.jpg"; }
                else if (!gravar(cr, u, f, t == 1 ? MAX_FOTO : t == 2 ? MAX_VIDEO : MAX_DOC, parar)) { f.delete(); r.foraTamanho++; continue; }
                if (f.length() == 0) { f.delete(); r.foraErro++; continue; }
                if (t == 3) nome = nomeDoc(nome, mime); else miniatura(f, t, new File(dir, n + ".mini"));
                itens.put(new JSONObject().put("nome", nomeLimpo(nome, t == 1 ? "foto.jpg" : "video.mp4")).put("mime", mime).put("tam", f.length()));
            } catch (Exception | OutOfMemoryError e) { f.delete(); r.foraErro++; }
        }
        r.entraram = itens.length();
        try {
            JSONObject info = new JSONObject().put("texto", texto).put("itens", itens)
                .put("foraTipo", r.foraTipo).put("foraTamanho", r.foraTamanho).put("foraErro", r.foraErro);
            try (FileOutputStream o = new FileOutputStream(new File(dir, "info.json"))) { o.write(info.toString().getBytes("UTF-8")); }
        } catch (Exception e) { r.entraram = 0; r.texto = ""; r.foraErro = Math.max(1, uris.size()); }
        if (parar.agora() || r.vazio()) apagar(dir);
        return r;
    }

    private static String nomeDe(ContentResolver cr, Uri u) {
        try (Cursor q = cr.query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (q != null && q.moveToFirst() && !q.isNull(0)) return q.getString(0);
        } catch (Exception ignored) {}
        return "";
    }

    static String pelaExtensao(String nome) {
        String n = nome == null ? "" : nome.toLowerCase(Locale.ROOT);
        if (n.matches(".*\\.jpe?g")) return "image/jpeg";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.matches(".*\\.hei[cf]")) return "image/heic";
        if (n.endsWith(".mp4")) return "video/mp4";
        if (n.endsWith(".mov")) return "video/quicktime";
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".docx")) return OF + "wordprocessingml.document";
        if (n.endsWith(".xlsx")) return OF + "spreadsheetml.sheet";
        if (n.endsWith(".pptx")) return OF + "presentationml.presentation";
        if (n.endsWith(".txt")) return "text/plain";
        return null;
    }

    /** false = passou do limite (o tamanho anunciado pelo outro app não vale: conta o que chega). */
    private static boolean gravar(ContentResolver cr, Uri u, File f, long max, Parar parar) throws Exception {
        try (InputStream in = cr.openInputStream(u); OutputStream o = new FileOutputStream(f)) {
            if (in == null) throw new java.io.IOException("sem arquivo");
            byte[] b = new byte[65536]; long total = 0; int n;
            while ((n = in.read(b)) > 0) {
                total += n;
                if (total > max) return false;
                if (parar.agora()) throw new java.io.InterruptedIOException();
                o.write(b, 0, n);
            }
        }
        return true;
    }

    /** Foto num formato que a página não abre → JPEG (até 4096 px), já na posição certa. false = não deu. */
    static boolean gravarJpeg(ContentResolver cr, Uri u, File f) {
        if (Build.VERSION.SDK_INT < 28) return false;
        try {
            Bitmap b = decodificar(ImageDecoder.createSource(cr, u), 4096);
            try (FileOutputStream o = new FileOutputStream(f)) { if (!b.compress(Bitmap.CompressFormat.JPEG, 92, o)) throw new java.io.IOException("jpeg"); }
            b.recycle();
            return true;
        } catch (Exception | OutOfMemoryError e) { f.delete(); return false; }
    }

    @androidx.annotation.RequiresApi(28)
    private static Bitmap decodificar(ImageDecoder.Source s, int lado) throws Exception {
        return ImageDecoder.decodeBitmap(s, (d, info, x) -> {
            d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            int w = info.getSize().getWidth(), h = info.getSize().getHeight();
            float k = lado / (float) Math.max(w, h);
            if (k < 1) d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
        });
    }

    private static void miniatura(File f, int tipo, File destino) {
        try {
            Bitmap b = null;
            if (tipo == 2) {
                MediaMetadataRetriever m = new MediaMetadataRetriever();
                try {
                    m.setDataSource(f.getPath());
                    b = Build.VERSION.SDK_INT >= 27 ? m.getScaledFrameAtTime(500000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 360, 360) : m.getFrameAtTime(500000);
                } finally { m.release(); }
            } else if (Build.VERSION.SDK_INT >= 28) b = decodificar(ImageDecoder.createSource(f), 360);
            else {
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), o);
                o.inJustDecodeBounds = false; o.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, Math.max(o.outWidth, o.outHeight) / 360)));
                b = BitmapFactory.decodeFile(f.getPath(), o);
            }
            if (b == null) return;
            try (FileOutputStream o = new FileOutputStream(destino)) { b.compress(Bitmap.CompressFormat.JPEG, 78, o); }
            b.recycle();
        } catch (Exception | OutOfMemoryError e) { destino.delete(); } // sem miniatura: a página mostra um ícone
    }

    static void apagar(File dir) {
        File[] fs = dir.listFiles();
        if (fs != null) for (File f : fs) f.delete();
        dir.delete();
    }

    /** Sai o que é mais velho que "idade" (0 = tudo). */
    static void limpar(Context c, long idade) {
        File[] ds = new File(c.getCacheDir(), PASTA).listFiles();
        long limite = System.currentTimeMillis() - idade;
        if (ds != null) for (File d : ds) if (d.lastModified() <= limite) apagar(d);
    }

    private Recebido() {}
}
