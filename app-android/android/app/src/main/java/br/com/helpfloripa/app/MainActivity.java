package br.com.helpfloripa.app;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/**
 * App do Help Floripa (Play Store). Abre o site numa WebView (capacitor.config.json → server.url).
 *
 * Proteção de conteúdo: o site (protecao.js) chama o plugin TelaSegura (ou, de reserva, {@code HFNativo.telaSegura(true)}) quando aparece na tela uma foto,
 * vídeo, flash ou conversa de alguém que ligou "Proteger minhas fotos e publicações", e {@code telaSegura(false)} quando
 * sai. Com isso ligado o Android põe FLAG_SECURE: o print e a gravação da tela saem pretos e a tela fica escura na
 * lista de apps abertos. O resto do app continua normal (dá para tirar print do que não é protegido).
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugin próprio do bloqueio de print: registrado antes do super.onCreate (que já começa a abrir o site).
        registerPlugin(TelaSeguraPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Reserva: window.HFNativo (o Android só entrega numa página carregada depois; o plugin acima vale desde a 1ª).
        getBridge().getWebView().addJavascriptInterface(new PonteHelpFloripa(), "HFNativo");
    }


    /** Ponte que o site enxerga como window.HFNativo. Só métodos simples, sem dados da pessoa. */
    private class PonteHelpFloripa {
        @JavascriptInterface
        public void telaSegura(final boolean ligar) {
            runOnUiThread(() -> {
                if (ligar) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            });
        }

        @JavascriptInterface
        public String versao() {
            return "1";
        }
    }
}
