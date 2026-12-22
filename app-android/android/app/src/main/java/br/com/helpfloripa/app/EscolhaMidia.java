package br.com.helpfloripa.app;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import androidx.activity.ComponentActivity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.PickVisualMediaRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.util.List;

/**
 * Seletor de fotos e vídeos do próprio Android (22/12/2026). Antes, "Galeria" abria o gerenciador de arquivos do sistema.
 * Agora os campos do site que aceitam só foto e/ou vídeo abrem o seletor de fotos do celular (álbuns, data, ordem de toque)
 * sem pedir nenhuma permissão: o app só enxerga o que a pessoa marcou.
 *
 * Continuam no gerenciador de arquivos: campos que também aceitam PDF ou documentos, e os marcados com data-arquivos no
 * site (importar figurinha: os .webp do WhatsApp ficam numa pasta que não aparece na galeria). A câmera segue como antes.
 *
 * O campo de arquivo não diz ao app QUANTAS fotos cabem: o site (app-nativo.js) avisa antes por HFNativo.escolha.
 * Celular sem o seletor: o próprio AndroidX cai no do Google Play ou no de arquivos.
 */
final class EscolhaMidia {

    static final int NENHUM = 0, FOTOS = 1, VIDEOS = 2, FOTOS_E_VIDEOS = 3;

    /** O que o campo aceita: só foto, só vídeo, os dois, ou outra coisa (NENHUM = não é caso do seletor de fotos). */
    static int tipo(String[] aceita) {
        int t = NENHUM;
        if (aceita == null) return NENHUM;
        for (String bruto : aceita) {
            if (bruto == null) continue;
            for (String um : bruto.split(",")) {
                String a = um.trim().toLowerCase(java.util.Locale.ROOT);
                if (a.isEmpty()) continue;
                if (a.startsWith("image/")) t |= FOTOS;
                else if (a.startsWith("video/")) t |= VIDEOS;
                else return NENHUM;
            }
        }
        return t;
    }

    /** Quantas dá para marcar: 1 = uma só; 0 = várias, sem limite do site. O celular tem o próprio teto. */
    static int quantas(boolean varias, int pedidas, int teto) {
        if (!varias || pedidas == 1) return 1;
        if (pedidas <= 0) return 0;
        return Math.max(1, Math.min(pedidas, teto));
    }

    private final ComponentActivity tela;
    private final ActivityResultLauncher<Intent> lancador;
    private ValueCallback<Uri[]> esperando;

    // Aviso do site para a próxima escolha (chega por outra linha de execução, sempre antes de o campo abrir).
    private volatile int pedidas = 0;
    private volatile boolean arquivos = false;

    /** Criar no onCreate da tela (o Android exige o registro antes de ela aparecer). */
    EscolhaMidia(ComponentActivity tela) {
        this.tela = tela;
        lancador = tela.registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), r -> {
            List<Uri> uris = new ActivityResultContracts.PickMultipleVisualMedia().parseResult(r.getResultCode(), r.getData());
            ValueCallback<Uri[]> cb = esperando;
            esperando = null;
            entregar(uris.isEmpty() ? null : uris.toArray(new Uri[0]), cb);
        });
    }

    void aviso(int quantas, boolean pedeArquivos) {
        pedidas = Math.max(0, quantas);
        arquivos = pedeArquivos;
    }

    // A página SEMPRE precisa de uma resposta (mesmo "nada"): sem ela o campo de arquivo para de abrir.
    private void entregar(Uri[] uris, ValueCallback<Uri[]> cb) {
        if (cb == null) return;
        boolean converter = false;
        if (uris != null && Build.VERSION.SDK_INT >= 28) for (Uri u : uris) if (u != null && ehHeic(tela.getContentResolver().getType(u))) converter = true;
        if (!converter) { cb.onReceiveValue(uris); return; }
        new Thread(() -> {
            Uri[] prontas = uris.clone();
            for (int i = 0; i < prontas.length; i++) if (prontas[i] != null) prontas[i] = emJpeg(prontas[i]);
            tela.runOnUiThread(() -> cb.onReceiveValue(prontas));
        }).start();
    }
    /** Para as escolhas que seguem pelo Capacitor (Suporte, comprovantes, câmera): a mesma entrega, com o HEIC em JPEG. */
    ValueCallback<Uri[]> comJpeg(ValueCallback<Uri[]> cb) { return uris -> entregar(uris, cb); }

    /**
     * Foto HEIC ("alta eficiência" da Samsung e da Xiaomi, fotos vindas de iPhone): a página do app não abre esse formato
     * ("Não foi possível abrir esta imagem"). O Android abre: vira JPEG, já na posição certa, antes de ir para a página.
     */
    static boolean ehHeic(String mime) {
        String m = mime == null ? "" : mime.toLowerCase(java.util.Locale.ROOT);
        return m.startsWith("image/heic") || m.startsWith("image/heif");
    }
    private static final int LADO_MAX = 4096;
    private Uri emJpeg(Uri u) {
        if (Build.VERSION.SDK_INT < 28 || !ehHeic(tela.getContentResolver().getType(u))) return u;
        File f = null;
        try {
            Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(tela.getContentResolver(), u), (d, info, s) -> {
                d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                float k = LADO_MAX / (float) Math.max(w, h);
                if (k < 1) d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
            });
            File dir = new File(new File(tela.getCacheDir(), PASTA), java.util.UUID.randomUUID().toString());
            dir.mkdirs();
            f = new File(dir, "foto.jpg");
            try (FileOutputStream o = new FileOutputStream(f)) { if (!b.compress(Bitmap.CompressFormat.JPEG, 92, o)) throw new java.io.IOException("jpeg"); }
            b.recycle();
            return FileProvider.getUriForFile(tela, tela.getPackageName() + ".fileprovider", f);
        } catch (Exception | OutOfMemoryError e) {
            if (f != null) f.delete();
            return u; // não deu: vai a original, como antes
        }
    }

    /** true = o seletor abriu e vai responder à página; false = segue pelo caminho de antes (câmera, arquivos). */
    boolean abrir(ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams p) {
        int pedidasAgora = pedidas;
        boolean arquivosAgora = arquivos;
        aviso(0, false); // vale para uma escolha só
        limpar(tela, 86400000L); // as cópias de mais de um dia saem
        if (p.isCaptureEnabled()) return false;
        int t = tipo(p.getAcceptTypes());
        if (t == NENHUM) return false;
        try {
            // Pastas do celular (importar figurinha): o pedido comum de "escolher arquivo" de imagem abre a galeria nos
            // Androids novos, onde a pasta de figurinhas do WhatsApp não aparece. Este abre sempre o gerenciador de arquivos.
            Intent i = arquivosAgora
                ? new ActivityResultContracts.OpenDocument().createIntent(tela, p.getAcceptTypes()).addCategory(Intent.CATEGORY_OPENABLE)
                : intencao(t, quantas(p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE, pedidasAgora, teto()));
            // Não é a pessoa saindo do app: sem isto, numa chamada de vídeo minimizada o app viraria janelinha.
            i.addFlags(Intent.FLAG_ACTIVITY_NO_USER_ACTION);
            entregar(null, esperando); // uma escolha anterior que ficou sem resposta
            esperando = cb;
            lancador.launch(i);
            return true;
        } catch (ActivityNotFoundException | IllegalArgumentException | IllegalStateException | SecurityException e) {
            esperando = null;
            return false;
        }
    }

    private static int teto() {
        try {
            if (Build.VERSION.SDK_INT >= 33) return Math.max(2, android.provider.MediaStore.getPickImagesMaxLimit());
        } catch (Throwable ignored) {}
        return 100;
    }

    private Intent intencao(int t, int n) {
        ActivityResultContracts.PickVisualMedia.VisualMediaType tipo =
            t == FOTOS ? ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE
            : t == VIDEOS ? ActivityResultContracts.PickVisualMedia.VideoOnly.INSTANCE
            : ActivityResultContracts.PickVisualMedia.ImageAndVideo.INSTANCE;
        PickVisualMediaRequest.Builder b = new PickVisualMediaRequest.Builder()
            .setMediaType(tipo)
            .setAccentColor(Color.parseColor("#00ADEE") & 0xFFFFFFFFL);
        // Várias: o número da ordem de toque aparece em cada uma, e é nessa ordem que elas entram na publicação.
        if (n != 1) b.setOrderedSelection(true);
        if (n > 1) b.setMaxItems(n);
        PickVisualMediaRequest pedido = b.build();
        if (n == 1) return new ActivityResultContracts.PickVisualMedia().createIntent(tela, pedido);
        return (n > 1 ? new ActivityResultContracts.PickMultipleVisualMedia(n) : new ActivityResultContracts.PickMultipleVisualMedia())
            .createIntent(tela, pedido);
    }

    private static final String PASTA = "escolhidas";
    /**
     * Cópias que ficam no celular: fotos tiradas pela câmera do sistema (pasta do Capacitor, nunca saíam) e as convertidas
     * em JPEG. Saem as mais velhas que "idade"; ao sair da conta (Notificador.esquecerTudo), todas.
     */
    static void limpar(Context c, long idade) {
        long limite = System.currentTimeMillis() - idade;
        try {
            File[] fs = c.getExternalFilesDir(Environment.DIRECTORY_PICTURES).listFiles();
            if (fs != null) for (File f : fs) if (f.isFile() && f.getName().startsWith("JPEG_") && f.lastModified() <= limite) f.delete();
        } catch (Exception ignored) {}
        try {
            File[] ds = new File(c.getCacheDir(), PASTA).listFiles();
            if (ds != null) for (File d : ds) if (d.lastModified() <= limite) {
                File[] dentro = d.listFiles();
                if (dentro != null) for (File f : dentro) f.delete();
                d.delete();
            }
        } catch (Exception ignored) {}
    }
}
