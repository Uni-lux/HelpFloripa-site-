package br.com.helpfloripa.app;

import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Bloqueio de print (FLAG_SECURE). O site (protecao.js) chama
 * {@code Capacitor.Plugins.TelaSegura.ligar({ ligar: true })} quando aparece na tela um conteúdo protegido pelo autor
 * e {@code ligar: false} quando ele sai. Registrado no MainActivity ANTES de o site abrir, então já vale na 1ª página.
 */
@CapacitorPlugin(name = "TelaSegura")
public class TelaSeguraPlugin extends Plugin {

    // Quem está pedindo o bloqueio agora: a página (conteúdo protegido à vista) e a conversa desenhada pelo app. Só sai com os dois fora.
    private static final java.util.Set<String> PEDIDOS = new java.util.HashSet<>();
    static void pedir(android.app.Activity a, String quem, boolean sim) {
        if (a == null) return;
        if (sim) PEDIDOS.add(quem); else PEDIDOS.remove(quem);
        if (!PEDIDOS.isEmpty()) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE); else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    @PluginMethod
    public void ligar(PluginCall call) {
        final boolean ligar = Boolean.TRUE.equals(call.getBoolean("ligar", false));
        getActivity().runOnUiThread(() -> {
            pedir(getActivity(), "pagina", ligar);
            call.resolve();
        });
    }

    /**
     * O app tem o google-services.json (Firebase ligado)? Sem ele, pedir as notificações FECHA o app
     * ("Default FirebaseApp is not initialized"). O site (push.js) pergunta antes de ligar.
     */
    @PluginMethod
    public void pushPronto(PluginCall call) {
        int id = getContext().getResources().getIdentifier("google_app_id", "string", getContext().getPackageName());
        JSObject r = new JSObject();
        r.put("pronto", id != 0);
        call.resolve(r);
    }
}
