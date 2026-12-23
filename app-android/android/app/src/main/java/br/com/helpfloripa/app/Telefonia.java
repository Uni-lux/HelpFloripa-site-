package br.com.helpfloripa.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.telecom.CallAudioState;
import android.telecom.CallEndpoint;
import android.telecom.Connection;
import android.telecom.DisconnectCause;
import android.telecom.PhoneAccount;
import android.telecom.PhoneAccountHandle;
import android.telecom.TelecomManager;
import android.telecom.VideoProfile;
import android.util.Log;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Ligação no sistema do celular (22/12/2026, pedido do dono). As ligações do Help Floripa entram no "Telecom" do Android
 * como ligações próprias do app (self-managed, como WhatsApp e Telegram). Com isso:
 *  - o botão do fone Bluetooth, do carro e do relógio atende e desliga;
 *  - uma ligação normal do chip no meio deixa a nossa EM ESPERA (e não as duas misturadas) e volta depois;
 *  - o celular sabe que a pessoa está em ligação (o som vai no fluxo de voz, outros apps não tocam por cima);
 *  - o Android deixa o app manter a ligação no fundo (serviço do tipo "ligação").
 * As telas continuam as nossas (ChamadaActivity, EmLigacaoActivity, notificação). Se o Telecom recusar, faltar no celular
 * ou a chave do site estiver desligada (servidor.js LIGACAO_SISTEMA → ChamadaNativa.config), tudo segue como antes.
 *
 * Cada ligação tem uma Conexao (ConexaoServico) ligada pelo id da chamada; nenhuma pode ficar "presa": toda saída chama
 * fim() e há um prazo de segurança para a que ainda toca.
 */
final class Telefonia {
    static final String TAG = "HFTelefonia";
    static final String ESQUEMA = "hf";
    static final String EXTRA_ID = "hf_chamada";
    private static final String CONTA = "help-floripa";
    private static final String PREFS = "hf_telefonia";
    private static final Handler H = new Handler(Looper.getMainLooper());

    /** Dados da ligação esperando a Conexao ser criada pelo sistema (por id). */
    static final Map<String, Map<String, String>> esperando = new ConcurrentHashMap<>();
    /** Conexões vivas, por id da chamada. */
    static final Map<String, ConexaoServico.Conexao> conexoes = new ConcurrentHashMap<>();
    /** Ligações que acabaram antes de a Conexao nascer (o sistema às vezes demora): nasce já cancelada. */
    static final Set<String> acabadas = Collections.newSetFromMap(new ConcurrentHashMap<>());
    private static boolean registrada;

    private Telefonia() {}

    // ---------- pode usar? ----------
    static boolean ligada(Context c) {
        try { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("ligada", true); } catch (Exception e) { return true; }
    }
    static void configurar(Context c, boolean ligar) {
        try { c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("ligada", ligar).apply(); } catch (Exception ignored) {}
        if (!ligar) registrada = false;
    }
    static boolean existe(Context c) {
        try {
            PackageManager pm = c.getPackageManager();
            return pm.hasSystemFeature("android.software.telecom") || pm.hasSystemFeature(PackageManager.FEATURE_CONNECTION_SERVICE);
        } catch (Exception e) { return false; }
    }
    private static TelecomManager tm(Context c) {
        try { return c.getSystemService(TelecomManager.class); } catch (Exception e) { return null; }
    }
    static PhoneAccountHandle conta(Context c) {
        return new PhoneAccountHandle(new ComponentName(c.getApplicationContext(), ConexaoServico.class), CONTA);
    }
    /** Registra a "conta de ligação" do app no sistema (uma vez por processo). */
    static synchronized boolean registrar(Context c) {
        if (registrada) return true;
        if (!ligada(c) || !existe(c)) return false;
        TelecomManager t = tm(c);
        if (t == null) return false;
        try {
            PhoneAccount pa = PhoneAccount.builder(conta(c), "Help Floripa")
                .setCapabilities(PhoneAccount.CAPABILITY_SELF_MANAGED | PhoneAccount.CAPABILITY_VIDEO_CALLING | PhoneAccount.CAPABILITY_SUPPORTS_VIDEO_CALLING)
                .addSupportedUriScheme(ESQUEMA)
                .setShortDescription("Ligações do Help Floripa")
                .setHighlightColor(0xFF00ADEE)
                .build();
            t.registerPhoneAccount(pa);
            registrada = true;
        } catch (Exception e) { Log.w(TAG, "registrar", e); }
        return registrada;
    }
    static Uri endereco(String id) { return Uri.fromParts(ESQUEMA, id == null ? "" : id, null); }

    // ---------- ligação chegando ----------
    /**
     * Entrega a ligação ao sistema. Devolve false se não deu (quem chamou mostra a notificação/tela como antes).
     * Dando certo, o sistema chama ConexaoServico, que mostra a nossa tela (onShowIncomingCallUi).
     */
    static boolean recebida(Context c, Map<String, String> d) {
        String id = Notificador.valor(d.get("chamada"), "");
        // Aviso repetido de uma ligação que já acabou aqui (push duplicado ou atrasado): não toca de novo.
        if (!id.isEmpty() && acabadas.contains(id)) return true;
        if (id.isEmpty() || conexoes.containsKey(id) || esperando.containsKey(id) || !registrar(c)) return false;
        TelecomManager t = tm(c);
        if (t == null) return false;
        try {
            if (Build.VERSION.SDK_INT >= 26 && !t.isIncomingCallPermitted(conta(c))) return false; // ex.: ligação de emergência
            esperando.put(id, new HashMap<>(d));
            Bundle extras = new Bundle();
            extras.putParcelable(TelecomManager.EXTRA_INCOMING_CALL_ADDRESS, endereco(id));
            extras.putString(EXTRA_ID, id);
            // O vídeo só é dito ao sistema quando a pessoa atende (Conexao.ativar): tocando como "vídeo", ele já mexe na saída do
            // som durante o toque. A nossa tela mostra que é de vídeo do mesmo jeito.
            t.addNewIncomingCall(conta(c), extras);
            // Segurança: o sistema não respondeu em 3 s (ou não pediu a tela): a ligação toca do jeito antigo — nunca fica
            // sem tela. Se a Conexao nascer depois, nasce cancelada (o id já saiu de "esperando").
            final Context app = c.getApplicationContext();
            H.postDelayed(() -> {
                Map<String, String> ainda = esperando.remove(id);
                if (ainda != null) { Log.w(TAG, "sem resposta do sistema " + id); ConexaoServico.mostrarTela(app, ainda); return; }
                ConexaoServico.Conexao x = conexoes.get(id);
                if (x != null && !x.mostrou && x.getState() == Connection.STATE_RINGING) x.onShowIncomingCallUi();
            }, 3000);
            return true;
        } catch (Exception e) {
            Log.w(TAG, "recebida", e);
            esperando.remove(id);
            return false;
        }
    }

    // ---------- ligação saindo (só a nativa) ----------
    static void saindo(Context c, LigacaoNativa l) {
        if (l == null || l.terminou() || !registrar(c)) return;
        TelecomManager t = tm(c);
        if (t == null) return;
        try {
            Map<String, String> d = new HashMap<>();
            d.put("chamada", l.id); d.put("nome", l.nome); d.put("modo", l.video ? "video" : "audio"); d.put("saindo", "1");
            esperando.put(l.id, d);
            Bundle dentro = new Bundle(); dentro.putString(EXTRA_ID, l.id);
            Bundle extras = new Bundle();
            extras.putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, conta(c));
            extras.putBundle(TelecomManager.EXTRA_OUTGOING_CALL_EXTRAS, dentro);
            if (l.video) extras.putInt(TelecomManager.EXTRA_START_CALL_WITH_VIDEO_STATE, VideoProfile.STATE_BIDIRECTIONAL);
            t.placeCall(endereco(l.id), extras);
        } catch (Exception e) { Log.w(TAG, "saindo", e); esperando.remove(l.id); }
    }

    // ---------- estado ----------
    /** A ligação nativa foi atendida/conectou: a Conexao fica "ativa" no sistema. */
    static void ativa(String id) {
        H.post(() -> { ConexaoServico.Conexao x = id == null ? null : conexoes.get(id); if (x != null) x.ativar(); });
    }
    /** A pessoa tocou em "voltar à ligação" (o sistema não tirou da espera sozinho depois da ligação do chip). */
    static void retomar(String id) {
        H.post(() -> {
            ConexaoServico.Conexao x = id == null ? null : conexoes.get(id);
            LigacaoNativa l = LigacaoNativa.atual();
            if (l == null || l.terminou() || !l.id.equals(id)) return;
            if (x != null && x.getState() == Connection.STATE_HOLDING) { try { x.setActive(); } catch (Exception ignored) {} }
            l.emEspera(false); l.refazerSom();
        });
    }
    /** Ligações silenciadas pela pessoa ("Mensagem", botão de volume): não voltam a tocar nem a abrir a tela sozinhas. */
    private static final Set<String> silenciadas = Collections.newSetFromMap(new ConcurrentHashMap<>());
    static void silenciar(String id) {
        if (id == null || id.isEmpty() || !silenciadas.add(id)) return;
        H.postDelayed(() -> silenciadas.remove(id), 120000);
    }
    static boolean silenciada(String id) { return id != null && silenciadas.contains(id); }
    /** Ligações que a página já recebeu e está mostrando (ou mandou o app mostrar). */
    private static final Set<String> naPagina = Collections.newSetFromMap(new ConcurrentHashMap<>());
    static void paginaCuida(String id) {
        if (id == null || id.isEmpty()) return;
        naPagina.add(id);
        H.postDelayed(() -> naPagina.remove(id), 120000);
    }
    /**
     * App na frente: quem toca é a página. Se em 4 s ela não deu sinal (carregando, travada, com a conexão do banco parada ou na
     * tela sem internet), a ligação toca pelo app. Antes não tocava nada e virava chamada perdida com o app aberto.
     */
    static void conferirPagina(Context c, Map<String, String> d) {
        final String id = Notificador.valor(d.get("chamada"), "");
        final Context app = c.getApplicationContext();
        H.postDelayed(() -> {
            if (id.isEmpty() || naPagina.contains(id) || acabadas.contains(id) || jaTocando(app, id) || ChamadaActivity.mostrando(id)
                || LigacaoNativa.ocupado() || LigacaoServico.ligado()) return;
            Log.w(TAG, "a página não tocou " + id);
            // Fora da linha principal: a notificação lê a foto guardada.
            new Thread(() -> { try { if (!recebida(app, d)) Notificador.chamada(app, d); } catch (Exception ignored) {} }).start();
        }, 4000);
    }
    /** Esta ligação já está tocando neste celular (no sistema ou pela notificação): um 2º aviso dela não recomeça o toque. */
    static boolean jaTocando(Context c, String id) {
        return id != null && (conexoes.containsKey(id) || esperando.containsKey(id) || Notificador.ativa(c, "chamada-" + id));
    }
    static boolean temConexao(String id) { return id != null && conexoes.containsKey(id); }
    static boolean tocando(String id) {
        ConexaoServico.Conexao x = id == null ? null : conexoes.get(id);
        return x != null && x.getState() == Connection.STATE_RINGING;
    }

    /**
     * A ligação acabou (qualquer motivo): tira do sistema. status: recusada, perdida, cancelada, encerrada, ocupada,
     * atendida-site (atendeu pelo site: a ligação segue na página, como antes), erro...
     */
    static void fim(String id, String status) {
        if (id == null || id.isEmpty()) return;
        acabadas.add(id);
        esperando.remove(id);
        H.post(() -> {
            ConexaoServico.Conexao x = conexoes.remove(id);
            if (x != null) x.encerrar(causa(status));
            H.postDelayed(() -> acabadas.remove(id), 120000);
        });
    }
    /** O aviso de fim chegou: um "está ligando" atrasado não toca mais. Não vale para a ligação que está em andamento aqui. */
    static void marcarAcabada(String id) {
        LigacaoNativa l = LigacaoNativa.atual();
        if (id == null || id.isEmpty() || (l != null && !l.terminou() && id.equals(l.id))) return;
        if (acabadas.add(id)) H.postDelayed(() -> acabadas.remove(id), 120000);
    }
    /** Só tira se ainda está tocando (a tela/ notificação parou de tocar sem atender pelo app). */
    static void fimSeTocando(String id, String status) { if (tocando(id) || esperando.containsKey(id)) fim(id, status); }

    static DisconnectCause causa(String status) {
        if (status == null) status = "";
        switch (status) {
            case "recusada": return new DisconnectCause(DisconnectCause.REJECTED);
            case "perdida": return new DisconnectCause(DisconnectCause.MISSED);
            case "cancelada": return new DisconnectCause(DisconnectCause.CANCELED);
            case "ocupada": return new DisconnectCause(DisconnectCause.BUSY);
            case "local": return new DisconnectCause(DisconnectCause.LOCAL);
            case "atendida-site": return new DisconnectCause(DisconnectCause.OTHER, "atendida no site");
            case "outro-aparelho": return new DisconnectCause(DisconnectCause.ANSWERED_ELSEWHERE);
            case "erro": return new DisconnectCause(DisconnectCause.ERROR);
            default: return new DisconnectCause(DisconnectCause.REMOTE);
        }
    }

    // ---------- som pelo sistema ----------
    /**
     * Com a Conexao ativa, a saída do som vai pelo sistema (o jeito certo para ligações próprias). Devolve a saída
     * escolhida ("alto", "bluetooth", "fio", "fone") ou null se não deu (quem chamou usa o AudioManager, como antes).
     */
    static String rota(String id, boolean alto) {
        ConexaoServico.Conexao x = id == null ? null : conexoes.get(id);
        if (x == null || x.getState() != Connection.STATE_ACTIVE) return null;
        try { return x.rota(alto); } catch (Exception e) { Log.w(TAG, "rota", e); return null; }
    }

    // ---------- auxiliares para a Conexao ----------
    static String idDe(android.telecom.ConnectionRequest r) {
        String id = null;
        Bundle b = r == null ? null : r.getExtras();
        if (b != null) {
            id = b.getString(EXTRA_ID);
            if (id == null) { Bundle in = b.getBundle(TelecomManager.EXTRA_INCOMING_CALL_EXTRAS); if (in != null) id = in.getString(EXTRA_ID); }
            if (id == null) { Bundle out = b.getBundle(TelecomManager.EXTRA_OUTGOING_CALL_EXTRAS); if (out != null) id = out.getString(EXTRA_ID); }
        }
        if (id == null && r != null && r.getAddress() != null && ESQUEMA.equals(r.getAddress().getScheme())) id = r.getAddress().getSchemeSpecificPart();
        return id;
    }
    static Handler h() { return H; }

    /** Abre uma tela a partir do sistema (serviço): sem quebrar se o Android não deixar. */
    static void abrir(Context c, Intent i) {
        try { c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { Log.w(TAG, "abrir", e); }
    }

    // Constantes de rota usadas pela Conexao (evita repetir).
    static int rotaAntiga(boolean alto, int suportadas) {
        if (alto) return CallAudioState.ROUTE_SPEAKER;
        if ((suportadas & CallAudioState.ROUTE_BLUETOOTH) != 0) return CallAudioState.ROUTE_BLUETOOTH;
        if ((suportadas & CallAudioState.ROUTE_WIRED_HEADSET) != 0) return CallAudioState.ROUTE_WIRED_HEADSET;
        return CallAudioState.ROUTE_EARPIECE;
    }
    static String nomeRota(int r) {
        return r == CallAudioState.ROUTE_SPEAKER ? "alto" : r == CallAudioState.ROUTE_BLUETOOTH ? "bluetooth" : r == CallAudioState.ROUTE_WIRED_HEADSET ? "fio" : "fone";
    }
    static String nomePonto(int tipo) {
        if (Build.VERSION.SDK_INT < 34) return "fone";
        return tipo == CallEndpoint.TYPE_SPEAKER ? "alto" : tipo == CallEndpoint.TYPE_BLUETOOTH ? "bluetooth" : tipo == CallEndpoint.TYPE_WIRED_HEADSET ? "fio" : "fone";
    }
}
