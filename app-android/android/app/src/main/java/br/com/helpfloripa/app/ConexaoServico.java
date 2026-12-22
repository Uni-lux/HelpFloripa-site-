package br.com.helpfloripa.app;

import android.content.Context;
import android.os.Build;
import android.telecom.CallAudioState;
import android.telecom.CallEndpoint;
import android.telecom.Connection;
import android.telecom.ConnectionRequest;
import android.telecom.ConnectionService;
import android.telecom.DisconnectCause;
import android.telecom.PhoneAccountHandle;
import android.telecom.TelecomManager;
import android.telecom.VideoProfile;
import android.util.Log;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Lado do sistema das ligações do Help Floripa (Telefonia.java explica o porquê). O Android chama este serviço quando a
 * ligação entra (addNewIncomingCall) ou sai (placeCall); cada ligação vira uma Conexao, que repassa ao app o que veio do
 * sistema: atender/recusar/desligar pelo fone ou carro, espera por causa de uma ligação do chip e a saída do som.
 */
public class ConexaoServico extends ConnectionService {

    @Override
    public Connection onCreateIncomingConnection(PhoneAccountHandle conta, ConnectionRequest r) {
        String id = Telefonia.idDe(r);
        Map<String, String> d = id == null ? null : Telefonia.esperando.remove(id);
        if (id == null || d == null || Telefonia.acabadas.contains(id)) return Connection.createCanceledConnection();
        Conexao x = new Conexao(getApplicationContext(), id, d, false);
        Telefonia.conexoes.put(id, x);
        // Já atendida pelo app antes de o sistema criar a conexão (corrida de milissegundos): nasce em andamento.
        LigacaoNativa l = LigacaoNativa.atual();
        if (l != null && !l.terminou() && id.equals(l.id)) { x.mostrou = true; Telefonia.h().post(x::ativar); return x; }
        x.setRinging();
        x.prazo();
        return x;
    }

    @Override
    public void onCreateIncomingConnectionFailed(PhoneAccountHandle conta, ConnectionRequest r) {
        // O sistema não deixou (ex.: outra ligação que não pode esperar): a ligação toca do jeito antigo.
        String id = Telefonia.idDe(r);
        Map<String, String> d = id == null ? null : Telefonia.esperando.remove(id);
        Log.w(Telefonia.TAG, "entrada recusada pelo sistema " + id);
        if (d != null && !Telefonia.acabadas.contains(id)) mostrarTela(getApplicationContext(), d);
    }

    @Override
    public Connection onCreateOutgoingConnection(PhoneAccountHandle conta, ConnectionRequest r) {
        String id = Telefonia.idDe(r);
        Map<String, String> d = id == null ? null : Telefonia.esperando.remove(id);
        LigacaoNativa l = LigacaoNativa.atual();
        // A ligação já acabou (ou é outra): nada de conexão presa.
        if (id == null || d == null || Telefonia.acabadas.contains(id) || l == null || l.terminou() || !id.equals(l.id))
            return Connection.createCanceledConnection();
        Conexao x = new Conexao(getApplicationContext(), id, d, true);
        x.setDialing();
        Telefonia.conexoes.put(id, x);
        // Já conectou antes de o sistema criar a conexão: fica ativa logo depois de entregue ao sistema.
        if (l.fase == LigacaoNativa.Fase.CONECTADA) Telefonia.h().post(x::ativar);
        return x;
    }

    @Override
    public void onCreateOutgoingConnectionFailed(PhoneAccountHandle conta, ConnectionRequest r) {
        // Sem o sistema a ligação nativa continua igual (só sem os extras do Telecom).
        String id = Telefonia.idDe(r);
        if (id != null) Telefonia.esperando.remove(id);
        Log.w(Telefonia.TAG, "saída recusada pelo sistema " + id);
    }

    /** A tela de ligação recebida: a notificação que toca (app fechado/no fundo) ou a tela direto (app aberto). */
    static void mostrarTela(Context c, Map<String, String> d) {
        String id = d.get("chamada");
        if (ChamadaActivity.mostrando(id)) return;
        if ("1".equals(d.get("tocar"))) Telefonia.abrir(c, ChamadaActivity.intent(c, d));
        else try { Notificador.chamada(c, d); } catch (Exception e) { Log.w(Telefonia.TAG, "notificação", e); }
    }

    /** Uma ligação no sistema. */
    static final class Conexao extends Connection {
        final Context ctx;
        final String id;
        final Map<String, String> d;
        final boolean saindo;
        private boolean acabou;
        volatile boolean mostrou;
        private final List<CallEndpoint> pontos = new ArrayList<>();
        private CallEndpoint pontoAtual;

        Conexao(Context c, String id, Map<String, String> d, boolean saindo) {
            this.ctx = c; this.id = id; this.d = new HashMap<>(d); this.saindo = saindo;
            setConnectionProperties(PROPERTY_SELF_MANAGED);
            setAudioModeIsVoip(true);
            int cap = CAPABILITY_SUPPORT_HOLD | CAPABILITY_HOLD | CAPABILITY_MUTE;
            setConnectionCapabilities(cap);
            setAddress(Telefonia.endereco(id), TelecomManager.PRESENTATION_ALLOWED);
            setCallerDisplayName(Notificador.nomeDaLigacao(d), TelecomManager.PRESENTATION_ALLOWED);
            setVideoState("video".equals(d.get("modo")) ? VideoProfile.STATE_BIDIRECTIONAL : VideoProfile.STATE_AUDIO_ONLY);
        }

        /** Segurança: tocando há mais que o tempo de toque sem ninguém resolver = perdida (não fica presa no sistema). */
        void prazo() {
            Telefonia.h().postDelayed(() -> { if (!acabou && getState() == STATE_RINGING) Telefonia.fim(id, "perdida"); }, 50000);
        }

        void ativar() {
            // Em espera por causa de uma ligação do chip: a nossa reconectar (troca de rede) não pode "roubar" a ligação do chip.
            if (acabou || getState() == STATE_ACTIVE || getState() == STATE_HOLDING) return;
            setActive();
            // Ao ficar ativa, o sistema escolhe a saída do som: refaz a nossa escolha (alto-falante no vídeo, fone...).
            LigacaoNativa l = LigacaoNativa.atual();
            if (l != null && id.equals(l.id)) l.refazerSom();
        }

        void encerrar(DisconnectCause c) {
            if (acabou) return;
            acabou = true;
            try { setDisconnected(c); } catch (Exception ignored) {}
            try { destroy(); } catch (Exception ignored) {}
        }

        private LigacaoNativa minha() {
            LigacaoNativa l = LigacaoNativa.atual();
            return l != null && !l.terminou() && id.equals(l.id) ? l : null;
        }

        // ---------- o que vem do sistema ----------
        @Override public void onShowIncomingCallUi() {
            if (mostrou || acabou) return;
            mostrou = true;
            mostrarTela(ctx, d);
        }

        @Override public void onAnswer() { atender(); }
        @Override public void onAnswer(int videoState) { atender(); }

        private void atender() {
            if (acabou) return;
            // A tela de chamada recebida está aberta: ela mesma atende (pelo app ou pelo site).
            if (ChamadaActivity.atenderAgora(id)) return;
            // Fone/carro/relógio atendeu: pela ligação nativa direto.
            if (LigacaoNativa.pronto(ctx, d.get("u")) && LigacaoNativa.atender(ctx, d)) {
                Notificador.tirar(ctx, "chamada-" + id);
                HFNotifPlugin.pararToque();
                return;
            }
            // Sem ela, a tela do app abre e atende pelo site. A notificação continua tocando até a tela abrir (ela tira):
            // se o Android não deixar abrir a tela com o app no fundo, a pessoa ainda consegue atender pela notificação.
            Map<String, String> dj = new HashMap<>(d); dj.put("atenderJa", "1"); dj.remove("tocar");
            Telefonia.abrir(ctx, ChamadaActivity.intent(ctx, dj).setAction("hf.ATENDERJA." + id));
        }

        @Override public void onReject() { recusar(); }
        @Override public void onReject(int motivo) { recusar(); }

        private void recusar() {
            if (acabou) return;
            Notificador.tirar(ctx, "chamada-" + id);
            HFNotifPlugin.pararToque();
            ChamadaActivity.fechar(id);
            final Map<String, String> copia = new HashMap<>(d);
            if (LigacaoNativa.pronto(ctx, d.get("u"))) LigacaoNativa.recusar(ctx, id);
            else new Thread(() -> Notificador.enviar(copia.get("acaoUrl"), "recusar", copia.get("u"), id, "", copia.get("tk"), null)).start();
            Telefonia.fim(id, "recusada");
        }

        @Override public void onDisconnect() {
            if (acabou) return;
            if (getState() == STATE_RINGING) { recusar(); return; }
            LigacaoNativa l = minha();
            if (l != null) l.encerrar();
            Telefonia.fim(id, "local");
        }
        @Override public void onAbort() { onDisconnect(); }

        @Override public void onHold() {
            LigacaoNativa l = minha();
            if (l == null) return;
            setOnHold();
            l.emEspera(true);
        }
        @Override public void onUnhold() {
            LigacaoNativa l = minha();
            if (l == null) return;
            setActive();
            l.emEspera(false);
            l.refazerSom();
        }

        @Override public void onSilence() {
            // Botão de volume durante o toque: para de tocar e a notificação continua (sem som).
            HFNotifPlugin.pararToque();
            if (!Notificador.ativa(ctx, "chamada-" + id)) return;
            Map<String, String> s = new HashMap<>(d); s.put("_atualizar", "1"); s.put("_silenciar", "1"); s.put("_semFoto", "1");
            try { Notificador.chamada(ctx, s); } catch (Exception ignored) {}
        }

        @Override public void onCallAudioStateChanged(CallAudioState s) {
            if (Build.VERSION.SDK_INT >= 34 || s == null) return;
            LigacaoNativa l = minha();
            if (l != null) l.saidaDoSistema(Telefonia.nomeRota(s.getRoute()), false);
        }
        @Override public void onAvailableCallEndpointsChanged(List<CallEndpoint> lista) {
            boolean antesVazia;
            synchronized (pontos) { antesVazia = pontos.isEmpty(); pontos.clear(); if (lista != null) pontos.addAll(lista); }
            // As saídas chegaram depois de a ligação ficar ativa: aplica agora a escolha (alto-falante no vídeo...).
            LigacaoNativa l = minha();
            if (antesVazia && l != null && getState() == STATE_ACTIVE) l.refazerSom();
        }
        @Override public void onCallEndpointChanged(CallEndpoint p) {
            pontoAtual = p;
            LigacaoNativa l = minha();
            if (l != null && p != null && Build.VERSION.SDK_INT >= 34) l.saidaDoSistema(Telefonia.nomePonto(p.getEndpointType()), false);
        }

        // ---------- saída do som ----------
        String rota(boolean alto) {
            if (Build.VERSION.SDK_INT >= 34) {
                CallEndpoint escolhido = null;
                synchronized (pontos) {
                    for (CallEndpoint p : pontos) {
                        int t = p.getEndpointType();
                        if (alto && t == CallEndpoint.TYPE_SPEAKER) { escolhido = p; break; }
                        if (!alto && (t == CallEndpoint.TYPE_BLUETOOTH || t == CallEndpoint.TYPE_WIRED_HEADSET)) { escolhido = p; break; }
                    }
                    if (escolhido == null && !alto) for (CallEndpoint p : pontos) if (p.getEndpointType() == CallEndpoint.TYPE_EARPIECE) { escolhido = p; break; }
                }
                if (escolhido == null) return null; // o sistema ainda não disse as saídas: fica com o AudioManager
                if (pontoAtual == null || pontoAtual.getEndpointType() != escolhido.getEndpointType())
                    requestCallEndpointChange(escolhido, ctx.getMainExecutor(), new android.os.OutcomeReceiver<Void, android.telecom.CallEndpointException>() {
                        @Override public void onResult(Void r) {}
                        // O sistema não trocou (ex.: fone saiu no meio): a tela mostra a saída de verdade.
                        @Override public void onError(android.telecom.CallEndpointException e) {
                            LigacaoNativa l = minha();
                            if (l != null && pontoAtual != null) l.saidaDoSistema(Telefonia.nomePonto(pontoAtual.getEndpointType()), true);
                        }
                    });
                return Telefonia.nomePonto(escolhido.getEndpointType());
            }
            CallAudioState s = getCallAudioState();
            if (s == null) return null;
            int rota = Telefonia.rotaAntiga(alto, s.getSupportedRouteMask());
            if ((s.getSupportedRouteMask() & rota) == 0) rota = CallAudioState.ROUTE_EARPIECE;
            if (s.getRoute() != rota) setAudioRoute(rota);
            return Telefonia.nomeRota(rota);
        }
    }
}
