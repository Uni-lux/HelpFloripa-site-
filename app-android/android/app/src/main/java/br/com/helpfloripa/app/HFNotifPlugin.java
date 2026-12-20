package br.com.helpfloripa.app;

import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Notificações desenhadas pelo app (Notificador.java). O site (push.js) vê que o plugin existe e grava o aparelho com
 * nativo: 2 (o servidor passa a mandar as notificações novas). Também: tirar a notificação de uma conversa que a pessoa
 * abriu ou de uma ligação que a tela do site atendeu (limpar), e saber se a ligação pode tocar em tela cheia.
 */
@CapacitorPlugin(name = "HFNotif")
public class HFNotifPlugin extends Plugin {

    @PluginMethod
    public void limpar(PluginCall call) {
        Notificador.tirar(getContext(), call.getString("tag"));
        call.resolve();
    }

    /** Conversa aberta e à vista no Mensagens ("" = nenhuma): só dela a notificação não aparece (HFMensageiro). */
    @PluginMethod
    public void conversa(PluginCall call) {
        String id = call.getString("id", "");
        MainActivity.conversaAberta = id == null ? "" : id;
        if (!MainActivity.conversaAberta.isEmpty()) Notificador.tirar(getContext(), "conv-" + MainActivity.conversaAberta);
        call.resolve();
    }

    /** Alguém entrou ou saiu da conta (firebase.js): entrado, o app abre sem a abertura animada (MainActivity). */
    @PluginMethod
    public void sessao(PluginCall call) {
        boolean logado = Boolean.TRUE.equals(call.getBoolean("logado", false));
        getContext().getSharedPreferences(MainActivity.PREFS_SESSAO, android.content.Context.MODE_PRIVATE)
            .edit().putBoolean("logado", logado).apply();
        call.resolve();
    }

    @PluginMethod
    public void estado(PluginCall call) {
        JSObject r = new JSObject();
        r.put("nativo", 2);
        boolean telaCheia = true;
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = getContext().getSystemService(NotificationManager.class);
            telaCheia = nm != null && nm.canUseFullScreenIntent();
        }
        r.put("telaCheia", telaCheia);
        call.resolve(r);
    }

    /** Android 14+: abre o ajuste "Notificações em tela cheia" do app (para a ligação aparecer com a tela bloqueada). */
    @PluginMethod
    public void ajusteTelaCheia(PluginCall call) {
        try {
            Intent i = Build.VERSION.SDK_INT >= 34
                ? new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getContext().getPackageName()))
                : new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception ignored) {}
        call.resolve();
    }
}
