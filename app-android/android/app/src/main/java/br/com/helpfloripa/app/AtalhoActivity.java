package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/**
 * Atalhos do ícone do app (segurar o ícone, 22/12/2026): Mensagens, Nova publicação, Novo flash e Meus negócios.
 * O Android abre um atalho limpando a tarefa dele; por isso o atalho vem para cá (tarefa própria, sem tela) e daqui o app
 * é levado para a frente na página certa, sem recarregar o que já estava aberto à toa.
 * Mensagens: a lista nativa (ConversasActivity) se ela já abriu antes nesta conta; senão a aba do site.
 * Só os 4 destinos fixos (o "destino" que vier de fora e não for um deles abre o app normal).
 */
public class AtalhoActivity extends Activity {
    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        String d = getIntent() != null ? getIntent().getStringExtra("destino") : null;
        try {
            Intent app = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if ("mensagens".equals(d) && ConversasActivity.podeAbrirSozinha(this)) {
                startActivities(new Intent[]{ app, ConversasActivity.intent(this, LigacaoNativa.uid(this), -1, -1) });
            } else {
                String url = "mensagens".equals(d) ? "rede.html?aba=mensagens"
                    : "publicar".equals(d) ? "feed.html?publicar=1"
                    : "flash".equals(d) ? "feed.html?novoFlash=1"
                    : "negocios".equals(d) ? "negocios.html" : null;
                if (url != null) app = MainActivity.abrirPagina(this, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(app);
            }
        } catch (Exception ignored) {}
        finish();
    }
}
