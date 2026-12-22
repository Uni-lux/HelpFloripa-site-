package br.com.helpfloripa.app;

import android.content.Context;
import com.google.firebase.FirebaseApp;
import com.google.firebase.appcheck.FirebaseAppCheck;
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory;

/**
 * App Check do Firebase do app (22/12/2026): o banco e as funções recebem a prova de que o pedido veio do app do Help
 * Floripa instalado pela Play Store (Play Integrity). O site já manda a dele (reCAPTCHA Enterprise); o app (ligações e
 * lista de conversas nativas) ainda não mandava — sem isso não dá para "Exigir" o App Check no Firebase.
 * Desligado por padrão: só liga quando o site manda ChamadaNativa.config({appCheck: true}) (chave APP_CHECK_APP do
 * chamadas.js), DEPOIS que o app estiver registrado no App Check com o SHA-256 da Play (_regras/APP-ANDROID-LEIA-ME.md).
 * APK de teste instalado fora da Play não passa no Play Integrity: no modo "monitorar" do Firebase continua funcionando.
 */
final class AppCheckNativo {
    private AppCheckNativo() {}
    private static final String PREFS = "hf_appcheck";
    private static volatile boolean instalado = false;

    static void configurar(Context c, boolean ligado) {
        c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("ligado", ligado).apply();
        if (ligado) instalar(c);
        // Desligar só vale na próxima abertura do app (o Firebase não tira o provedor já instalado).
    }

    /** Instala o Play Integrity uma vez, se a chave está ligada (chamado antes de usar o Firebase nativo). */
    static void instalar(Context c) {
        if (instalado) return;
        Context app = c.getApplicationContext();
        if (!app.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("ligado", false)) return;
        try {
            if (FirebaseApp.getApps(app).isEmpty() && FirebaseApp.initializeApp(app) == null) return;
            FirebaseAppCheck.getInstance().installAppCheckProviderFactory(PlayIntegrityAppCheckProviderFactory.getInstance());
            instalado = true;
        } catch (Exception ignored) {}
    }

    /** A prova de agora (fora da linha principal; até 6 s). Vazio se o App Check não está ligado ou não respondeu. */
    static String prova() {
        if (!instalado) return "";
        try {
            com.google.firebase.appcheck.AppCheckToken t = com.google.android.gms.tasks.Tasks.await(
                FirebaseAppCheck.getInstance().getAppCheckToken(false), 6, java.util.concurrent.TimeUnit.SECONDS);
            return t != null && t.getToken() != null ? t.getToken() : "";
        } catch (Exception e) { return ""; }
    }
}
