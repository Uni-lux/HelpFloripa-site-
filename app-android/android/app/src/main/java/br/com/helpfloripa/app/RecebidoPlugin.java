package br.com.helpfloripa.app;

import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.RandomAccessFile;
import java.nio.file.Files;
import org.json.JSONArray;

/**
 * O site (recebido.js) lê o que chegou pelo "Compartilhar" (Recebido.java):
 * - info({id}) → {texto, itens: [{nome, mime, tam, mini}], foraTipo, foraTamanho, foraErro};
 * - ler({id, i, pos, tam}) → {dados}: um pedaço em base64 (um vídeo de 200 MB inteiro não caberia na memória);
 * - apagar({id}).
 */
@CapacitorPlugin(name = "Recebido")
public class RecebidoPlugin extends Plugin {
    private static final int MAX_PEDACO = 3 << 20;

    private File pasta(PluginCall call) {
        String id = call.getString("id", "");
        if (!Recebido.idValido(id)) return null;
        File d = Recebido.pasta(getContext(), id);
        return d.isDirectory() ? d : null;
    }

    @PluginMethod
    public void info(PluginCall call) {
        File d = pasta(call);
        if (d == null) { call.reject("nao-existe", "nao-existe"); return; }
        try {
            JSObject r = new JSObject(new String(Files.readAllBytes(new File(d, "info.json").toPath()), "UTF-8"));
            JSONArray itens = r.getJSONArray("itens");
            for (int i = 0; i < itens.length(); i++) {
                File m = new File(d, i + ".mini");
                if (m.isFile()) itens.getJSONObject(i).put("mini", "data:image/jpeg;base64," + Base64.encodeToString(Files.readAllBytes(m.toPath()), Base64.NO_WRAP));
            }
            call.resolve(r);
        } catch (Exception e) { call.reject("nao-existe", "nao-existe"); }
    }

    @PluginMethod
    public void ler(PluginCall call) {
        File d = pasta(call);
        int i = call.getInt("i", -1), tam = call.getInt("tam", 0);
        double pos = call.getDouble("pos", 0.0);
        if (d == null || i < 0 || i >= Recebido.MAX_NOSSOS || pos < 0 || tam <= 0 || tam > MAX_PEDACO) { call.reject("nao-existe", "nao-existe"); return; }
        try (RandomAccessFile f = new RandomAccessFile(new File(d, String.valueOf(i)), "r")) {
            long resta = f.length() - (long) pos;
            byte[] b = new byte[(int) Math.max(0, Math.min(tam, resta))];
            f.seek((long) pos);
            f.readFully(b);
            call.resolve(new JSObject().put("dados", Base64.encodeToString(b, Base64.NO_WRAP)));
        } catch (Exception | OutOfMemoryError e) { call.reject("nao-existe", "nao-existe"); }
    }

    @PluginMethod
    public void apagar(PluginCall call) {
        File d = pasta(call);
        if (d != null) Recebido.apagar(d);
        call.resolve();
    }
}
