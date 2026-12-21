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

    @PluginMethod
    public void entrar(PluginCall call) {
        String token = call.getString("token", "");
        if (token == null || token.isEmpty() || !LigacaoNativa.disponivel(getContext())) { call.reject("indisponivel"); return; }
        FirebaseAuth.getInstance().signInWithCustomToken(token)
            .addOnSuccessListener(r -> { JSObject o = new JSObject(); o.put("uid", r.getUser() == null ? "" : r.getUser().getUid()); call.resolve(o); })
            .addOnFailureListener(e -> call.reject("falhou", e));
    }

    @PluginMethod
    public void sair(PluginCall call) {
        try { if (LigacaoNativa.disponivel(getContext()) && !LigacaoNativa.ocupado()) FirebaseAuth.getInstance().signOut(); } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void ligar(PluginCall call) {
        String para = call.getString("para", ""), conv = call.getString("conv", "");
        if (!LigacaoNativa.pronto(getContext(), null)) { call.reject("indisponivel"); return; }
        if (LigacaoNativa.ocupado()) { call.reject("ocupado"); return; }
        call.setKeepAlive(true);
        getBridge().saveCall(call);
        LigacaoNativa l = LigacaoNativa.ligar(getContext(), para, conv, call.getString("nome", ""), call.getString("foto", ""),
            "video".equals(call.getString("tipo", "audio")), (status, seg) -> {
                JSObject r = new JSObject(); r.put("status", status); r.put("duracaoSeg", seg);
                call.resolve(r);
                getBridge().releaseCall(call);
            });
        if (l == null) { getBridge().releaseCall(call); call.reject("indisponivel"); }
    }

    @PluginMethod
    public void recebida(PluginCall call) {
        String id = call.getString("chamada", "");
        if (id == null || id.isEmpty() || !LigacaoNativa.pronto(getContext(), null)) { call.reject("indisponivel"); return; }
        if (LigacaoNativa.ocupado()) { LigacaoNativa.marcarOcupada(id); call.resolve(); return; }
        Map<String, String> d = new HashMap<>();
        for (String k : new String[]{"chamada", "de", "conversa", "modo", "nome", "foto"}) d.put(k, call.getString(k, ""));
        d.put("tocar", "1"); // a tela toca sozinha (não veio pela notificação, que é quem toca com o app fechado)
        try {
            getActivity().startActivity(ChamadaActivity.intent(getContext(), d));
            call.resolve();
        } catch (Exception e) { call.reject("tela"); }
    }
}
