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
    public void parar(PluginCall call) { LocalVivoServico.tirar(getContext(), call.getString("id", "")); call.resolve(); }
    @PluginMethod
    public void estado(PluginCall call) {
        JSObject o = new JSObject();
        o.put("ids", JSArray.from(LocalVivoServico.ativos().toArray(new String[0])));
        o.put("parados", JSArray.from(LocalVivoServico.parados(getContext()).toArray(new String[0])));
        call.resolve(o);
    }
}
