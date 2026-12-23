package br.com.helpfloripa.app;

import androidx.annotation.NonNull;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * Recebe as notificações do Firebase com o app aberto, no fundo ou FECHADO (20/12/2026). Fica no lugar do serviço do
 * plugin do Capacitor (o AndroidManifest tira o dele) e continua avisando o plugin (super), que repassa ao site quando
 * o app está aberto.
 * As do Help Floripa novas vêm com data.hf = "2" (functions/push.js corpoAndroidNativo) e são desenhadas aqui
 * (Notificador.java). Mensagem que chega = avisa o servidor que foi entregue (✓✓ cinza para quem mandou).
 */
public class HFMensageiro extends MessagingService {

    @Override
    public void onMessageReceived(@NonNull RemoteMessage rm) {
        super.onMessageReceived(rm);
        Map<String, String> d = rm.getData();
        if (d == null || !"2".equals(d.get("hf"))) return;
        String tipo = d.get("tipo");
        if (tipo == null) tipo = "";
        // Ninguém entrado neste celular, ou o aviso é de outra conta (a pessoa saiu e outra entrou): não mostra.
        if (!HFNotifPlugin.daContaDaqui(this, d.get("u"))) return;
        try {
            switch (tipo) {
                case "mensagem":
                    // Mostra sempre, como no WhatsApp, menos quando a pessoa está com ESTA conversa aberta na tela (o chat já
                    // mostra a mensagem). Antes, com o app aberto em outra aba (Diário, Perfil...), não aparecia nada.
                    boolean nestaConversa = MainActivity.naFrente && d.get("conversa") != null && d.get("conversa").equals(MainActivity.conversaAberta);
                    // Primeiro mostra; o "entregue" vai depois (antes a notificação esperava essa ida ao servidor, até 16 s).
                    try { if (!nestaConversa) Notificador.mensagem(this, d); } catch (Exception ignored) {}
                    // Chegou ao aparelho: entregue (mesmo com o app fechado, como no WhatsApp).
                    Notificador.enviar(d.get("acaoUrl"), "entregue", d.get("u"), d.get("conversa"), d.get("msg"), d.get("tk"), null);
                    break;
                case "reacao":
                    // Com a conversa aberta na tela a reação já aparece lá.
                    if (!(MainActivity.naFrente && d.get("conversa") != null && d.get("conversa").equals(MainActivity.conversaAberta))) Notificador.aviso(this, d);
                    break;
                case "chamada":
                    // Na frente, a tela de chamada do site já toca; fechado ou no fundo, toca aqui, em tela cheia.
                    // Já numa ligação pelo app: quem ligou vê "Ocupado".
                    if (LigacaoNativa.ocupado()) { LigacaoNativa.chegouOutra(this, d); break; }
                    // Numa ligação feita pela página: ela mesma responde "Ocupado". Antes o toque de chamada saía no ouvido.
                    if (LigacaoServico.ligado()) break;
                    // A tela de chamada do app já está tocando (veio pela escuta do site): nada de 2º toque.
                    // Pelo sistema do celular (Telefonia: fone/carro atendem, ligação do chip põe em espera); sem ele, como antes.
                    // A página no fundo pode ter visto a ligação antes deste aviso: já tocando, não recomeça o toque.
                    if (MainActivity.naFrente) { Telefonia.conferirPagina(this, d); break; }
                    if (!Telefonia.jaTocando(this, d.get("chamada")) && !ChamadaActivity.mostrando(d.get("chamada")) && !Telefonia.recebida(this, d)) Notificador.chamada(this, d);
                    break;
                case "chamada_fim":
                    Notificador.fimDaChamada(this, d);
                    break;
                case "chamada_perdida":
                    Notificador.chamadaPerdida(this, d);
                    break;
                default:
                    if (d.get("titulo") != null && !d.get("titulo").isEmpty()) Notificador.aviso(this, d);
            }
        } catch (Exception ignored) {
            // Nunca derruba o app por causa de uma notificação.
        }
    }
}
