package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import java.util.Map;

/**
 * "Ligar de volta" na notificação de chamada perdida (23/12/2026, relato do dono: abria o Mensagens, depois a conversa, e só então
 * ligava). Sem tela: já cai na tela da ligação. Se o app não puder ligar sozinho (sem permissão, ligação nativa desligada, outra
 * conta), abre a conversa e a página liga, como antes.
 */
public class RetornoActivity extends Activity {
    /** O toque é a prova de que a pessoa está aqui: a ligação só sai com o app na frente (LigacaoNativa.ligar). */
    static volatile boolean aberta;

    static PendingIntent botao(Context c, Map<String, String> d, String tag, int codigo) {
        Intent i = new Intent(c, RetornoActivity.class).setAction("hf.RETORNAR." + codigo).putExtra("tag", tag)
            .putExtra("nome", Notificador.nomeDaLigacao(d)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        for (String k : new String[]{"de", "u", "conversa", "modo", "foto"}) i.putExtra(k, d.get(k));
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private String x(String k) { return Notificador.valor(getIntent().getStringExtra(k), ""); }

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        // Recriada pelo Android ou reaberta pelos recentes: não é um toque de agora.
        if (salvo == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) {
            Notificador.tirar(this, x("tag"));
            boolean video = "video".equals(x("modo"));
            LigacaoNativa l = null;
            aberta = true;
            try {
                if (LigacaoNativa.ocupado()) startActivity(new Intent(this, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
                else {
                    if (LigacaoNativa.pronto(this, x("u"))) l = LigacaoNativa.ligarSemPagina(this, x("de"), x("conversa"), x("nome"), x("foto"), video);
                    if (l == null) startActivity(MainActivity.abrirPagina(this, "mensagens.html?conversa=" + x("conversa") + "&ligar=" + (video ? "video" : "audio"))
                        .setAction("hf.RETORNAR").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
                }
            } catch (Exception ignored) {} finally { aberta = false; }
        }
        finish();
    }
}
