package br.com.helpfloripa.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.google.android.gms.tasks.Tasks;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;
import org.webrtc.PeerConnection;

/**
 * TURN das ligações nativas (22/12/2026): o mesmo serviço do site (função "credenciaisTurn" → Cloudflare). Sem TURN, parte
 * das ligações em 4G/5G e redes de empresa não conecta. Desligado até o dono pôr os segredos CF_TURN_* e virar a chave
 * TURN_LIGADO do site (servidor.js), que chega aqui pelo ChamadaNativa.config({turn}).
 * - A credencial vale ~4 h: é guardada no celular e pedida de novo só quando vence (a função limita 60 por dia).
 * - Nunca segura a ligação: criarConexao usa a que já está guardada; "aquecer" busca antes (ao abrir o site, ao chegar
 *   uma ligação). Falhou = espera 10 min para tentar de novo e a ligação segue só com o STUN, como antes.
 */
final class Turn {
    private Turn() {}
    private static final String PREFS = "hf_turn";
    private static final String URL_FUNCAO = "https://southamerica-east1-helpfloripa-61e0d.cloudfunctions.net/credenciaisTurn";
    private static final java.util.concurrent.atomic.AtomicBoolean BUSCANDO = new java.util.concurrent.atomic.AtomicBoolean(false);

    static void configurar(Context c, boolean ligado) {
        prefs(c).edit().putBoolean("ligado", ligado).apply();
        if (ligado) aquecer(c); else prefs(c).edit().remove("lista").remove("ate").apply();
    }
    static boolean ligado(Context c) { return prefs(c).getBoolean("ligado", false); }
    private static SharedPreferences prefs(Context c) { return c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** Servidores TURN guardados e ainda válidos (pelo menos 5 min de folga); vazio se desligado ou vencido. */
    static List<PeerConnection.IceServer> servidores(Context c) {
        List<PeerConnection.IceServer> r = new ArrayList<>();
        SharedPreferences sp = prefs(c);
        if (!sp.getBoolean("ligado", false) || sp.getLong("ate", 0) < System.currentTimeMillis() + 5 * 60000L) return r;
        if (!sp.getString("uid", "").equals(LigacaoNativa.uid(c))) return r; // credencial de outra conta: não usa
        try {
            JSONArray a = new JSONArray(sp.getString("lista", "[]"));
            for (int i = 0; i < a.length() && i < 6; i++) {
                JSONObject s = a.getJSONObject(i);
                List<String> urls = urlsValidas(s.opt("urls"));
                if (urls.isEmpty()) continue;
                PeerConnection.IceServer.Builder b = PeerConnection.IceServer.builder(urls);
                String u = s.optString("username", ""), p = s.optString("credential", "");
                if (!u.isEmpty()) b.setUsername(u);
                if (!p.isEmpty()) b.setPassword(p);
                r.add(b.createIceServer());
            }
        } catch (Exception ignored) {}
        return r;
    }

    private static List<String> urlsValidas(Object o) {
        List<String> l = new ArrayList<>();
        JSONArray a = o instanceof JSONArray ? (JSONArray) o : new JSONArray();
        if (o instanceof String) a.put(o);
        for (int i = 0; i < a.length() && i < 8; i++) {
            String u = a.optString(i, "");
            if (u.length() < 300 && u.matches("^(stun|turns?):[A-Za-z0-9.:\\-\\[\\]?=&_]+$") && !u.matches(".*:53(\\?.*)?$")) l.add(u);
        }
        return l;
    }

    /** Busca a credencial por trás, se a chave está ligada e a guardada venceu (nunca na linha principal). */
    static void aquecer(Context c) {
        final Context app = c.getApplicationContext();
        SharedPreferences sp = prefs(app);
        long agora = System.currentTimeMillis();
        if (!sp.getBoolean("ligado", false) || BUSCANDO.get()) return;
        if (sp.getLong("ate", 0) > agora + 30 * 60000L && sp.getString("uid", "").equals(LigacaoNativa.uid(app))) return;
        if (sp.getLong("falhouAte", 0) > agora) return;
        if (LigacaoNativa.uid(app).isEmpty()) return;
        if (!BUSCANDO.compareAndSet(false, true)) return;
        new Thread(() -> {
            try { buscar(app); }
            catch (Exception e) { prefs(app).edit().putLong("falhouAte", System.currentTimeMillis() + 10 * 60000L).apply(); }
            finally { BUSCANDO.set(false); }
        }, "hf-turn").start();
    }

    private static void buscar(Context c) throws Exception {
        AppCheckNativo.instalar(c);
        FirebaseUser u = FirebaseAuth.getInstance().getCurrentUser();
        if (u == null) throw new IllegalStateException("sem conta");
        String token = Tasks.await(u.getIdToken(false), 8, TimeUnit.SECONDS).getToken();
        if (token == null) throw new IllegalStateException("sem token");
        HttpURLConnection con = (HttpURLConnection) new URL(URL_FUNCAO).openConnection();
        try {
            con.setConnectTimeout(8000); con.setReadTimeout(10000);
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setRequestProperty("Content-Type", "application/json");
            con.setRequestProperty("Authorization", "Bearer " + token);
            // Com o App Check do app ligado, a prova vai junto (quando o Firebase passar a "Exigir", a função recusa sem ela).
            String prova = AppCheckNativo.prova();
            if (!prova.isEmpty()) con.setRequestProperty("X-Firebase-AppCheck", prova);
            try (OutputStream o = con.getOutputStream()) { o.write("{\"data\":{}}".getBytes(StandardCharsets.UTF_8)); }
            if (con.getResponseCode() != 200) throw new IllegalStateException("http " + con.getResponseCode());
            String corpo;
            try (InputStream in = con.getInputStream(); ByteArrayOutputStream b = new ByteArrayOutputStream()) {
                byte[] buf = new byte[4096]; int n, total = 0;
                while ((n = in.read(buf)) > 0) { total += n; if (total > 64 * 1024) throw new IllegalStateException("grande"); b.write(buf, 0, n); }
                corpo = b.toString("UTF-8");
            }
            JSONObject res = new JSONObject(corpo).getJSONObject("result");
            JSONArray lista = res.getJSONArray("iceServers"), limpa = new JSONArray();
            for (int i = 0; i < lista.length() && i < 6; i++) {
                JSONObject s = lista.getJSONObject(i);
                List<String> urls = urlsValidas(s.opt("urls"));
                if (urls.isEmpty()) continue;
                JSONObject x = new JSONObject();
                x.put("urls", new JSONArray(urls));
                String nome = s.optString("username", ""), senha = s.optString("credential", "");
                if (nome.length() > 512 || senha.length() > 512) continue;
                if (!nome.isEmpty()) x.put("username", nome);
                if (!senha.isEmpty()) x.put("credential", senha);
                limpa.put(x);
            }
            if (limpa.length() == 0) throw new IllegalStateException("vazia");
            long ate = res.optLong("ate", System.currentTimeMillis() + 3 * 3600_000L);
            ate = Math.min(ate, System.currentTimeMillis() + 6 * 3600_000L);
            prefs(c).edit().putString("lista", limpa.toString()).putLong("ate", ate).putString("uid", u.getUid()).remove("falhouAte").apply();
        } finally { con.disconnect(); }
    }

    /** Saiu da conta: a credencial não fica no celular. */
    static void esquecer(Context c) { prefs(c).edit().remove("lista").remove("ate").remove("uid").apply(); }
}
