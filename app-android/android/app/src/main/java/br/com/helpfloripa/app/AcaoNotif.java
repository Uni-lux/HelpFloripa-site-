package br.com.helpfloripa.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import androidx.core.app.Person;
import androidx.core.app.RemoteInput;
import androidx.core.graphics.drawable.IconCompat;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Botões das notificações (20/12/2026): Responder, Curtir, Marcar como lida (mensagem) e Recusar (ligação). Tudo sem abrir
 * o app: a ação vai para a função notifAcao com a assinatura que veio na notificação.
 * Responder: a resposta aparece na própria notificação como "Você" (sem tocar de novo); se não der, avisa "Não enviada".
 */
public class AcaoNotif extends BroadcastReceiver {
    static final String RESPOSTA = "hf_resposta";

    @Override
    public void onReceive(Context ctx, Intent i) {
        final String acao = i.getStringExtra("acao");
        if (acao == null) return;
        final Map<String, String> d = new HashMap<>();
        Bundle ex = i.getExtras();
        if (ex != null) for (String k : ex.keySet()) { Object v = ex.get(k); if (v instanceof String) d.put(k, (String) v); }
        String texto = null;
        if ("responder".equals(acao)) {
            Bundle r = RemoteInput.getResultsFromIntent(i);
            CharSequence cs = r != null ? r.getCharSequence(RESPOSTA) : null;
            texto = cs == null ? "" : cs.toString().trim();
            if (texto.isEmpty()) return;
        }
        final String tx = texto;
        final PendingResult pr = goAsync();
        new Thread(() -> {
            try {
                boolean recusar = "recusar".equals(acao);
                String c = recusar ? d.get("chamada") : d.get("conversa");
                if (recusar) Notificador.tirar(ctx, "chamada-" + d.get("chamada"));
                if (recusar) HFNotifPlugin.pararToque();
                if (recusar) Telefonia.fim(d.get("chamada"), "recusada");
                // Com a ligação nativa, recusa direto pelo banco (não precisa da chave da notificação).
                if (recusar && LigacaoNativa.pronto(ctx, d.get("u"))) {
                    // Espera gravar: com o app fechado, o Android pode parar o processo assim que este aviso termina, e quem
                    // ligou continuava ouvindo chamar. Não gravou (internet ruim) = tenta pelo servidor, abaixo.
                    try {
                        com.google.android.gms.tasks.Task<Void> t = LigacaoNativa.recusar(ctx, d.get("chamada"));
                        if (t != null) { com.google.android.gms.tasks.Tasks.await(t, 6, java.util.concurrent.TimeUnit.SECONDS); return; }
                    } catch (Exception ignored) {}
                }
                if ("lida".equals(acao)) Notificador.tirar(ctx, "conv-" + d.get("conversa"));
                boolean ok = Notificador.enviar(d.get("acaoUrl"), acao, d.get("u"), c, recusar ? "" : d.get("msg"), d.get("tk"), tx);
                if ("curtir".equals(acao) && ok) Notificador.tirar(ctx, "conv-" + d.get("conversa"));
                if ("responder".equals(acao)) depoisDeResponder(ctx, d, tx, ok);
            } finally { pr.finish(); }
        }).start();
    }

    /** A resposta entra na conversa da notificação como "Você" (como no WhatsApp). */
    private void depoisDeResponder(Context ctx, Map<String, String> d, String texto, boolean ok) {
        String conv = d.get("conversa");
        JSONArray h = Notificador.historico(ctx, conv);
        try { h.put(new JSONObject().put("t", ok ? texto : texto + "  · não enviada, toque para abrir").put("w", System.currentTimeMillis()).put("eu", true)); } catch (Exception ignored) {}
        Notificador.guardarHistorico(ctx, conv, h);
        String nome = Notificador.valor(d.get("titulo"), "Help Floripa");
        android.graphics.Bitmap bmp = Notificador.foto(d.get("foto"), nome);
        Person quem = new Person.Builder().setName(nome).setKey(Notificador.valor(d.get("de"), conv)).setIcon(IconCompat.createWithBitmap(bmp)).build();
        Notificador.mostrarConversa(ctx, d, quem, bmp, Notificador.historico(ctx, conv), true);
    }
}
