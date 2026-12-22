package br.com.helpfloripa.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import org.json.JSONObject;

/**
 * O que o WebView do Android não faz sozinho (14/12/2026). O site (app-nativo.js) usa:
 * - baixar({ nome, mime, dados }) — dados em base64: salva em Downloads (fotos e vídeos na Galeria, pasta Help Floripa).
 *   Antes, "Baixar meus dados", as planilhas, o QR e "Salvar foto" não faziam nada no app.
 * - compartilhar({ titulo, texto, arquivos: [{ nome, mime, dados }] }) — abre o "Compartilhar" do Android
 *   (o WebView não tem navigator.share).
 */
@CapacitorPlugin(name = "HFApp")
public class HFAppPlugin extends Plugin {

    private static final String PASTA = "Help Floripa";

    private static String limparNome(String nome) {
        String n = nome == null ? "" : nome.replaceAll("[\\\\/:*?\"<>|\\n\\r]", "_").trim();
        return n.isEmpty() ? "arquivo" : (n.length() > 120 ? n.substring(n.length() - 120) : n);
    }

    private static byte[] lerDados(String b64) {
        return Base64.decode(b64 == null ? "" : b64, Base64.DEFAULT);
    }

    /** Arquivo temporário na pasta de cache (para compartilhar e para os Androids antigos). */
    private File noCache(String nome, byte[] bytes) throws Exception {
        File base = new File(getContext().getCacheDir(), "compartilhar");
        // O que foi compartilhado há mais de um dia sai do celular (antes ia acumulando).
        File[] velhos = base.listFiles();
        long limite = System.currentTimeMillis() - 86400000L;
        if (velhos != null) for (File v : velhos) if (v.lastModified() < limite) {
            File[] dentro = v.listFiles();
            if (dentro != null) for (File x : dentro) x.delete();
            v.delete();
        }
        // Uma pasta por arquivo: duas fotos com o mesmo nome não ficam uma por cima da outra.
        File dir = new File(base, java.util.UUID.randomUUID().toString());
        dir.mkdirs();
        File f = new File(dir, limparNome(nome));
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
        return f;
    }

    private Uri uriDe(File f) {
        Context c = getContext();
        return FileProvider.getUriForFile(c, c.getPackageName() + ".fileprovider", f);
    }

    // Botão "Abrir o Gmail" das páginas de senha e confirmação (acesso.js, endereço "intent:"): o navegador entende, mas o
    // app não fazia nada ao tocar. Só estes aplicativos de e-mail; qualquer outro "intent:" vindo de uma página é ignorado.
    private static final java.util.List<String> APPS_EMAIL = java.util.Arrays.asList(
        "com.google.android.gm", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail");
    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null || !"intent".equals(url.getScheme())) return null;
        try {
            Intent p = Intent.parseUri(url.toString(), Intent.URI_INTENT_SCHEME);
            String app = p.getPackage(), volta = p.getStringExtra("browser_fallback_url");
            Intent abrir = null;
            if (app != null && APPS_EMAIL.contains(app)) abrir = getContext().getPackageManager().getLaunchIntentForPackage(app);
            else if (app == null && p.hasCategory(Intent.CATEGORY_APP_EMAIL)) abrir = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_EMAIL);
            if (abrir != null) {
                try { getActivity().startActivity(abrir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (Exception ignored) {}
            }
            if (volta != null && volta.startsWith("https://")) getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(volta)));
        } catch (Exception ignored) {}
        return true;
    }

    @PluginMethod
    public void baixar(PluginCall call) {
        final String nome = limparNome(call.getString("nome", "arquivo"));
        final String mime = call.getString("mime", "application/octet-stream");
        try {
            byte[] bytes = lerDados(call.getString("dados", ""));
            JSObject r = new JSObject();
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = getContext().getContentResolver();
                boolean imagem = mime.startsWith("image/"), video = mime.startsWith("video/");
                Uri colecao = imagem ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                    : video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                String pasta = (imagem ? Environment.DIRECTORY_PICTURES : video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_DOWNLOADS) + "/" + PASTA;
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, pasta);
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri uri = cr.insert(colecao, v);
                if (uri == null) throw new Exception("sem lugar");
                try (OutputStream o = cr.openOutputStream(uri)) { o.write(bytes); }
                catch (Exception e) { try { cr.delete(uri, null, null); } catch (Exception ignored) {} throw e; } // sem espaço: não deixa um arquivo pela metade
                v.clear();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                cr.update(uri, v, null, null);
                r.put("onde", imagem || video ? "galeria" : "downloads");
            } else {
                // Android 8 e 9: sem permissão para a pasta pública; abre o "Compartilhar/Salvar em" do sistema.
                File f = noCache(nome, bytes);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, uriDe(f));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(Intent.createChooser(i, "Salvar " + nome));
                r.put("onde", "compartilhar");
            }
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Não deu para salvar o arquivo.");
        }
    }

    @PluginMethod
    public void compartilhar(PluginCall call) {
        try {
            String titulo = call.getString("titulo", "Compartilhar");
            String texto = call.getString("texto", "");
            JSArray arquivos = call.getArray("arquivos", new JSArray());
            ArrayList<Uri> uris = new ArrayList<>();
            String tipo = null;
            for (int k = 0; k < arquivos.length(); k++) {
                JSONObject a = arquivos.getJSONObject(k);
                String m = a.optString("mime", "application/octet-stream");
                uris.add(uriDe(noCache(a.optString("nome", "arquivo"), lerDados(a.optString("dados", "")))));
                tipo = tipo == null ? m : (tipo.equals(m) ? tipo : "*/*");
            }
            Intent i;
            if (uris.isEmpty()) {
                i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
            } else if (uris.size() == 1) {
                i = new Intent(Intent.ACTION_SEND);
                i.setType(tipo);
                i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
            } else {
                i = new Intent(Intent.ACTION_SEND_MULTIPLE);
                i.setType(tipo);
                i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
            }
            if (texto != null && !texto.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, texto);
            if (titulo != null && !titulo.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, titulo);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(i, titulo));
            call.resolve();
        } catch (Exception e) {
            call.reject("Não deu para compartilhar.");
        }
    }
}
