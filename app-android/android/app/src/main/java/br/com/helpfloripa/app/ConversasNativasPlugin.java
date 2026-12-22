package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;

/**
 * Ponte do site com a lista de conversas nativa (ConversasActivity, 22/12/2026):
 *   abrir({uid, escuro, temNegocio, volta}) → abre a lista. Recusa ("conta") se o Firebase do app não está na MESMA
 *                         conta da página; com volta=true (a pessoa fechou uma conversa que veio da lista) só abre com o
 *                         app na frente ("fundo").
 *   evento "fechou"     → a pessoa saiu da lista pelo voltar (sem abrir conversa): a rede volta para a aba de antes.
 */
@CapacitorPlugin(name = "ConversasNativas")
public class ConversasNativasPlugin extends Plugin {
    private static volatile WeakReference<ConversasNativasPlugin> atual;

    @Override
    public void load() { atual = new WeakReference<>(this); }

    @PluginMethod
    public void abrir(PluginCall call) {
        String uid = call.getString("uid", "");
        Activity a = getActivity();
        if (a == null || uid == null || uid.isEmpty() || !LigacaoNativa.pronto(getContext(), uid)) { call.reject("conta"); return; }
        if (call.getBoolean("volta", false) && !MainActivity.naFrente) { call.reject("fundo"); return; }
        Boolean esc = call.getBoolean("escuro", null), neg = call.getBoolean("temNegocio", null);
        Intent i = ConversasActivity.intent(a, uid, esc == null ? -1 : esc ? 1 : 0, neg == null ? -1 : neg ? 1 : 0);
        a.runOnUiThread(() -> {
            try {
                a.startActivity(i);
                a.overridePendingTransition(android.R.anim.fade_in, 0);
                JSObject r = new JSObject(); r.put("ok", true); call.resolve(r);
            } catch (Exception e) { call.reject("falhou", e); }
        });
    }

    static void avisar(String evento) {
        ConversasNativasPlugin p = atual != null ? atual.get() : null;
        if (p != null) { try { p.notifyListeners(evento, new JSObject()); } catch (Exception ignored) {} }
    }
}
