package br.com.helpfloripa.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Environment;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import androidx.activity.ComponentActivity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.PickVisualMediaRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import java.io.File;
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
            responder(uris.isEmpty() ? null : uris.toArray(new Uri[0]));
        });
    }

    void aviso(int quantas, boolean pedeArquivos) {
        pedidas = Math.max(0, quantas);
        arquivos = pedeArquivos;
    }

    // A página SEMPRE precisa de uma resposta (mesmo "nada"): sem ela o campo de arquivo para de abrir.
    private void responder(Uri[] uris) {
        ValueCallback<Uri[]> cb = esperando;
        esperando = null;
        if (cb != null) cb.onReceiveValue(uris);
    }

    /** true = o seletor abriu e vai responder à página; false = segue pelo caminho de antes (câmera, arquivos). */
    boolean abrir(ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams p) {
        int pedidasAgora = pedidas;
        boolean arquivosAgora = arquivos;
        aviso(0, false); // vale para uma escolha só
        if (p.isCaptureEnabled()) { limparFotosDaCamera(); return false; }
        int t = tipo(p.getAcceptTypes());
        if (t == NENHUM || arquivosAgora) return false;
        try {
            Intent i = intencao(t, quantas(p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE, pedidasAgora, teto()));
            // Não é a pessoa saindo do app: sem isto, numa chamada de vídeo minimizada o app viraria janelinha.
            i.addFlags(Intent.FLAG_ACTIVITY_NO_USER_ACTION);
            responder(null); // uma escolha anterior que ficou sem resposta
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
            if (android.os.Build.VERSION.SDK_INT >= 33) return Math.max(2, android.provider.MediaStore.getPickImagesMaxLimit());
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

    /** Fotos tiradas pela câmera do sistema ficam numa pasta do app (Capacitor) e nunca saíam: as de mais de um dia saem. */
    private void limparFotosDaCamera() {
        try {
            File[] fs = tela.getExternalFilesDir(Environment.DIRECTORY_PICTURES).listFiles();
            long limite = System.currentTimeMillis() - 86400000L;
            if (fs != null) for (File f : fs) if (f.isFile() && f.getName().startsWith("JPEG_") && f.lastModified() < limite) f.delete();
        } catch (Exception ignored) {}
    }
}
