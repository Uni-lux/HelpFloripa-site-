package br.com.helpfloripa.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.firebase.auth.FirebaseAuth;
import java.util.HashMap;
import java.util.Map;

/**
 * Ponte do site (chamadas.js) com as ligações nativas (LigacaoNativa):
 *   estado()            → {disponivel, uid, emLigacao}
 *   entrar({token})     → entra no Firebase nativo com o token da função "ligacao" (ação "token"), da MESMA conta do site
 *   sair()              → sai (a pessoa saiu da conta no site)
 *   ligar({para, conv, tipo, nome, foto}) → abre a ligação nativa e responde quando ela ACABA: {status, duracaoSeg}
 *   recebida({chamada, de, conversa, modo, nome, foto}) → a escuta do site viu uma ligação chegando com o app aberto:
 *                         mostra a tela de chamada recebida do app (ChamadaActivity) no lugar da do site
 */
@CapacitorPlugin(name = "ChamadaNativa")
public class ChamadaNativaPlugin extends Plugin {

    @PluginMethod
    public void estado(PluginCall call) {
        JSObject r = new JSObject();
        boolean disp = LigacaoNativa.disponivel(getContext());
        r.put("disponivel", disp);
        r.put("uid", disp ? LigacaoNativa.uid(getContext()) : "");
        r.put("emLigacao", LigacaoNativa.ocupado());
        call.resolve(r);
    }

    /** Chave do site (servidor.js LIGACAO_SISTEMA): liga/desliga a ligação no sistema do celular sem app novo. */
    @PluginMethod
    public void config(PluginCall call) {
        Telefonia.configurar(getContext(), call.getBoolean("sistema", true));
        // TURN (22/12/2026): só quando o site manda "turn" (app novo + chave TURN_LIGADO); sem o campo fica como estava.
        Boolean turn = call.getBoolean("turn", null);
        if (turn != null) Turn.configurar(getContext(), turn);
        else Turn.aquecer(getContext());
        Boolean ac = call.getBoolean("appCheck", null);
        if (ac != null) AppCheckNativo.configurar(getContext(), ac);
        JSObject r = new JSObject(); r.put("sistema", Telefonia.ligada(getContext()) && Telefonia.existe(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void entrar(PluginCall call) {
        String token = call.getString("token", "");
        if (token == null || token.isEmpty() || !LigacaoNativa.disponivel(getContext())) { call.reject("indisponivel"); return; }
        FirebaseAuth.getInstance().signInWithCustomToken(token)
            .addOnSuccessListener(r -> { JSObject o = new JSObject(); o.put("uid", r.getUser() == null ? "" : r.getUser().getUid()); call.resolve(o); })
            .addOnFailureListener(e -> call.reject("falhou", e));
    }

    /**
     * Saiu da conta: encerra a ligação que houver, espera as gravações na fila (até 2,5 s) e apaga a conta, a cópia das
     * conversas e as fotos. Antes, com uma ligação em andamento, nada disso acontecia e o atalho "Mensagens" do ícone ainda
     * abria as conversas da conta que saiu.
     */
    @PluginMethod
    public void sair(PluginCall call) {
        final android.content.Context c = getContext().getApplicationContext();
        LocalVivoServico.tirarTudo();
        if (!LigacaoNativa.disponivel(c) || LigacaoNativa.uid(c).isEmpty()) { Notificador.esquecerListaAntiga(c); call.resolve(); return; }
        final String quem = LigacaoNativa.uid(c);
        new android.os.Handler(android.os.Looper.getMainLooper()).post(() -> {
            try {
                LigacaoNativa l = LigacaoNativa.atual();
                if (l != null && !l.terminou()) l.encerrar();
            } catch (Exception ignored) {}
            Notificador.esquecerListaAntiga(c);
            Turn.esquecer(c);
            new Thread(() -> {
                com.google.firebase.firestore.FirebaseFirestore f = com.google.firebase.firestore.FirebaseFirestore.getInstance();
                try { com.google.android.gms.tasks.Tasks.await(f.waitForPendingWrites(), 2500, java.util.concurrent.TimeUnit.MILLISECONDS); } catch (Exception ignored) {}
                try {
                    // Outra conta entrou enquanto isso: não mexe nela.
                    if (quem.equals(LigacaoNativa.uid(c))) {
                        FirebaseAuth.getInstance().signOut();
                        f.terminate().continueWithTask(t -> f.clearPersistence());
                    }
                } catch (Exception ignored) {}
                call.resolve();
            }, "hf-sair").start();
        });
    }

    @PluginMethod
    public void ligar(PluginCall call) {
        // Na linha principal, como o resto da ligação (o Capacitor chama o plugin numa linha dele: um "desligar" no meio
        // da criação mexia na mesma ligação ao mesmo tempo).
        new android.os.Handler(android.os.Looper.getMainLooper()).post(() -> ligarAgora(call));
    }
    private void ligarAgora(PluginCall call) {
        String para = call.getString("para", ""), conv = call.getString("conv", "");
        if (!LigacaoNativa.pronto(getContext(), null)) { call.reject("indisponivel"); return; }
        if (LigacaoNativa.ocupado()) { call.reject("ocupado"); return; }
        call.setKeepAlive(true);
        getBridge().saveCall(call);
        LigacaoNativa l = LigacaoNativa.ligar(getContext(), para, conv, call.getString("nome", ""), call.getString("foto", ""),
            "video".equals(call.getString("tipo", "audio")), (lid, status, seg) -> {
                JSObject r = new JSObject(); r.put("status", status); r.put("duracaoSeg", seg);
                r.put("id", lid);
                // O cartão da ligação no chat é escrito pela página que ligou. Se ela fechou no meio (a pessoa foi para
                // outra página), fica guardado aqui e a próxima página do Mensagens escreve (pendentes / feito).
                if (!"erro".equals(status) && !"cruzada".equals(status) && !lid.isEmpty()) guardarPendente(lid, conv, call.getString("tipo", "audio"), status, seg);
                try { call.resolve(r); getBridge().releaseCall(call); } catch (Exception ignored) {} // a página pode ter fechado
            });
        if (l == null) { getBridge().releaseCall(call); call.reject("indisponivel"); }
    }

    private static final String PREFS = "hf_lig_nativa";
    private synchronized void guardarPendente(String id, String conv, String modo, String status, long seg) {
        try {
            android.content.SharedPreferences sp = getContext().getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE);
            org.json.JSONArray a = new org.json.JSONArray(sp.getString("pendentes", "[]")), novo = new org.json.JSONArray();
            long agora = System.currentTimeMillis();
            for (int i = 0; i < a.length(); i++) { org.json.JSONObject o = a.getJSONObject(i); if (agora - o.optLong("em") < 7L * 86400000L && !id.equals(o.optString("id"))) novo.put(o); }
            org.json.JSONObject o = new org.json.JSONObject();
            o.put("id", id); o.put("conv", conv); o.put("modo", modo); o.put("status", status); o.put("duracaoSeg", seg); o.put("em", agora);
            o.put("uid", LigacaoNativa.uid(getContext()));
            novo.put(o);
            while (novo.length() > 20) novo.remove(0);
            sp.edit().putString("pendentes", novo.toString()).apply();
        } catch (Exception ignored) {}
    }

    @PluginMethod
    public void pendentes(PluginCall call) {
        JSObject r = new JSObject();
        try { r.put("lista", new com.getcapacitor.JSArray(getContext().getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE).getString("pendentes", "[]"))); }
        catch (Exception e) { r.put("lista", new com.getcapacitor.JSArray()); }
        call.resolve(r);
    }

    @PluginMethod
    public synchronized void feito(PluginCall call) {
        String id = call.getString("id", "");
        try {
            android.content.SharedPreferences sp = getContext().getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE);
            org.json.JSONArray a = new org.json.JSONArray(sp.getString("pendentes", "[]")), novo = new org.json.JSONArray();
            for (int i = 0; i < a.length(); i++) if (!id.equals(a.getJSONObject(i).optString("id"))) novo.put(a.getJSONObject(i));
            sp.edit().putString("pendentes", novo.toString()).apply();
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void recebida(PluginCall call) {
        String id = call.getString("chamada", "");
        if (id == null || id.isEmpty() || !LigacaoNativa.pronto(getContext(), null)) { call.reject("indisponivel"); return; }
        Map<String, String> d = new HashMap<>();
        for (String k : new String[]{"chamada", "de", "conversa", "modo", "nome", "foto"}) d.put(k, call.getString(k, ""));
        Telefonia.paginaCuida(id);
        if (LigacaoNativa.ocupado()) { LigacaoNativa.chegouOutra(getContext(), d); call.resolve(); return; }
        // A tela toca sozinha (não veio pela notificação). Se a notificação dessa ligação já está tocando, ela some e a
        // tela toca no lugar (antes as duas tocavam juntas).
        if (ChamadaActivity.mostrando(id)) { call.resolve(); return; }
        // "Mensagem" na tela de chamada abriu a conversa: a ligação segue só na notificação, sem a tela voltar por cima.
        if (Telefonia.silenciada(id)) { call.resolve(); return; }
        // App no fundo (a página continua viva e viu a ligação): o Android não deixa abrir tela daqui. Antes a notificação
        // que tocava era tirada e a tela não abria: a ligação ficava muda e sem como atender. Garante que algo toque.
        if (!MainActivity.naFrente) {
            if (!Telefonia.jaTocando(getContext(), id) && !Telefonia.recebida(getContext(), d)) { try { Notificador.chamada(getContext(), d); } catch (Exception ignored) {} }
            call.resolve(); return;
        }
        Notificador.tirar(getContext(), "chamada-" + id);
        d.put("tocar", "1");
        // Pelo sistema do celular: ele chama a tela (ConexaoServico.mostrarTela). Sem ele, a tela abre direto.
        if (Telefonia.recebida(getContext(), d)) { call.resolve(); return; }
        try {
            getActivity().startActivity(ChamadaActivity.intent(getContext(), d));
            call.resolve();
        } catch (Exception e) { call.reject("tela"); }
    }
}
