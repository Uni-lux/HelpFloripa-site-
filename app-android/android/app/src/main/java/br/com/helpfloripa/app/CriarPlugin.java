package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

/**
 * O site (criar-nativo.js) pede o começo de uma publicação ou de um flash:
 * abrir({modo: diario|flash, camera, video, rascunhos}) → {cancelado} | {modo, id} (fotos/vídeo copiados: Recebido.java, lidos em
 * pedaços pelo recebido.js) | {modo: texto|enquete|flashtexto|rascunhos} | {modo: "site"} (sem permissão ou sem câmera: a
 * página segue pelo caminho dela, com o seletor do Android). Evento "copiando" quando a escolha termina.
 */
@CapacitorPlugin(name = "Criar")
public class CriarPlugin extends Plugin {
    private volatile boolean aberto = false;

    @PluginMethod
    public void abrir(PluginCall call) {
        if (aberto) { call.reject("aberto", "aberto"); return; }
        aberto = true;
        String modo = Criar.modoValido(call.getString("modo", ""));
        getActivity().runOnUiThread(() -> {
            boolean camera = Boolean.TRUE.equals(call.getBoolean("camera", false));
            if (camera ? abrirCamera(call, modo) || abrirGaleria(call, modo) : abrirGaleria(call, modo)) return;
            fim(call, new JSObject().put("modo", "site").put("pedido", modo));
        });
    }

    private int tipo(PluginCall call) { return Boolean.TRUE.equals(call.getBoolean("video", false)) ? EscolhaMidia.FOTOS_E_VIDEOS : EscolhaMidia.FOTOS; }
    private Intent base(PluginCall call, Class<?> tela, String modo) {
        return new Intent(getContext(), tela).putExtra("tipo", tipo(call)).putExtra(Criar.MODO, modo).putExtra(Criar.RASCUNHOS, Math.max(0, Math.min(99, call.getInt("rascunhos", 0))))
            .addFlags(Intent.FLAG_ACTIVITY_NO_USER_ACTION); // não é a pessoa saindo do app (janelinha da chamada)
    }
    private boolean temGaleria(PluginCall call) { Context c = getContext(); return GaleriaActivity.existe(c) && (GaleriaActivity.acesso(c, tipo(call)) > 0 || !GaleriaActivity.recusou(c)); }
    private boolean abrirGaleria(PluginCall call, String modo) {
        if (!temGaleria(call)) return false;
        return ir(call, base(call, GaleriaActivity.class, modo).putExtra(GaleriaActivity.QUANTAS, Criar.limite(modo)));
    }
    private boolean abrirCamera(PluginCall call, String modo) {
        if (!getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) return false;
        return ir(call, base(call, CameraActivity.class, modo).putExtra(CameraActivity.GALERIA, temGaleria(call)));
    }
    private boolean ir(PluginCall call, Intent i) { try {
        startActivityForResult(call, i, "voltou");
        if (Criar.FLASH.equals(i.getStringExtra(Criar.MODO))) getActivity().overridePendingTransition(R.anim.flash_entra, R.anim.flash_empurra); // vem da esquerda, para onde o dedo puxou
        return true;
    } catch (RuntimeException e) { return false; } }

    @ActivityCallback
    private void voltou(PluginCall call, ActivityResult r) {
        if (call == null) { aberto = false; return; } // o Android fechou o app no meio: a página recomeça
        Intent d = r.getData(); int cod = r.getResultCode();
        String modo = d != null && d.getStringExtra(Criar.MODO) != null ? d.getStringExtra(Criar.MODO) : Criar.modoValido(call.getString("modo", ""));
        if (cod == GaleriaActivity.PELA_CAMERA && abrirCamera(call, modo)) return;
        if (cod == CameraActivity.PELA_GALERIA && abrirGaleria(call, modo)) return;
        if (cod == Criar.SEM_MIDIA) { fim(call, new JSObject().put("modo", modo)); return; }
        if (cod == GaleriaActivity.PELA_CAMERA || cod == CameraActivity.PELA_GALERIA || cod == GaleriaActivity.PELO_SISTEMA) { fim(call, new JSObject().put("modo", "site").put("pedido", modo)); return; }
        ArrayList<Uri> l = cod == Activity.RESULT_OK && d != null ? d.<Uri>getParcelableArrayListExtra(GaleriaActivity.URIS) : null;
        if (l == null || l.isEmpty()) { fim(call, new JSObject().put("cancelado", true)); return; }
        if (Criar.FLASH.equals(modo)) EsperaFlash.abrir(getActivity()); // a foto continua na tela até o editor aparecer
        notifyListeners("copiando", new JSObject().put("quantos", l.size()));
        final Context c = getContext().getApplicationContext();
        new Thread(() -> {
            JSObject o = new JSObject();
            try {
                Recebido.Resultado x = Recebido.copiarNossos(c, l);
                if (x.vazio()) o.put("erro", x.foraTamanho > 0 ? "tamanho" : "leitura");
                else o.put("modo", modo).put("id", x.id).put("fora", x.foraErro + x.foraTipo + x.foraTamanho);
            } catch (RuntimeException | OutOfMemoryError e) { o = new JSObject().put("erro", "leitura"); }
            fim(call, o);
        }).start();
    }
    /** O editor que vai aparecer é o da página, ou não vai aparecer nenhum. */
    @PluginMethod public void pronto(PluginCall call) { getActivity().runOnUiThread(() -> EsperaFlash.pronto(false)); call.resolve(); }
    /** A primeira abertura da câmera é a mais lenta: prepara antes (não liga a câmera). */
    @Override public void load() {
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> { try { if (getContext().checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) androidx.camera.lifecycle.ProcessCameraProvider.getInstance(getContext().getApplicationContext()); } catch (RuntimeException ignored) {} }, 4000);
    }
    private void fim(PluginCall call, JSObject o) { aberto = false; if (o.has("erro")) getActivity().runOnUiThread(() -> EsperaFlash.pronto(false)); call.resolve(o); getBridge().releaseCall(call); }
}
