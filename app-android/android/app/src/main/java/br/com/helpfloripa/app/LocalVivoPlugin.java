package br.com.helpfloripa.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Localização em tempo real pelo próprio app (local-vivo.js → LocalVivoServico):
 *   iniciar({id, ate, uid}) → {ok} (ok=false: a página manda a posição, como no navegador)
 *   parar({id}) · estado() → {ids: [mandando agora], parados: [encerrados pela notificação]}
 *   corrida({id, ate, uid}) → {ok} · pararCorrida({id}): a posição de quem leva um pedido (entregador.js)
 *   esperar({uid, ate, veiculo, servicos}) → {ok, avisos} · pararEspera() · vista({sim}): online com a tela apagada; avisos=false: notificações desligadas
 *   estado() traz também {espera, fimEspera}
 */
@CapacitorPlugin(name = "LocalVivo")
public class LocalVivoPlugin extends Plugin {
    @PluginMethod
    public void iniciar(PluginCall call) {
        Double ate = call.getDouble("ate", 0.0);
        JSObject o = new JSObject();
        o.put("ok", LocalVivoServico.iniciar(getContext(), call.getString("id", ""), ate == null ? 0 : ate.longValue(), call.getString("uid", "")));
        call.resolve(o);
    }
    @PluginMethod
    public void corrida(PluginCall call) {
        Double ate = call.getDouble("ate", 0.0);
        JSObject o = new JSObject();
        o.put("ok", LocalVivoServico.iniciarCorrida(getContext(), call.getString("id", ""), ate == null ? 0 : ate.longValue(), call.getString("uid", "")));
        call.resolve(o);
    }
    @PluginMethod
    public void pararCorrida(PluginCall call) { LocalVivoServico.tirarCorrida(call.getString("id", "")); call.resolve(); }
    @PluginMethod
    public void esperar(PluginCall call) {
        Double ate = call.getDouble("ate", 0.0);
        java.util.List<String> quais = new java.util.ArrayList<>();
        JSArray a = call.getArray("servicos", new JSArray());
        for (int i = 0; a != null && i < a.length(); i++) { String q = a.optString(i, ""); if ("corrida".equals(q) || "entrega".equals(q)) quais.add(q); }
        JSObject o = new JSObject();
        o.put("ok", LocalVivoServico.esperar(getContext(), call.getString("uid", ""), ate == null ? 0 : ate.longValue(), call.getString("veiculo", ""), quais));
        o.put("avisos", androidx.core.app.NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(o);
    }
    @PluginMethod
    public void pararEspera(PluginCall call) { LocalVivoServico.pararEspera(); call.resolve(); }
    @PluginMethod
    public void vista(PluginCall call) { LocalVivoServico.paginaAVista(Boolean.TRUE.equals(call.getBoolean("sim", false))); call.resolve(); }
    @PluginMethod
    public void parar(PluginCall call) { LocalVivoServico.tirar(getContext(), call.getString("id", "")); call.resolve(); }
    @PluginMethod
    public void estado(PluginCall call) {
        JSObject o = new JSObject();
        o.put("ids", JSArray.from(LocalVivoServico.ativos().toArray(new String[0])));
        o.put("parados", JSArray.from(LocalVivoServico.parados(getContext()).toArray(new String[0])));
        o.put("espera", LocalVivoServico.naEspera());
        o.put("fimEspera", LocalVivoServico.fimDaEspera());
        call.resolve(o);
    }
}
