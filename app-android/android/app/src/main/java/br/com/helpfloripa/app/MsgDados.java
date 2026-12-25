package br.com.helpfloripa.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import com.google.firebase.Timestamp;
import com.google.firebase.firestore.AggregateSource;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.ListenerRegistration;
import com.google.firebase.firestore.MetadataChanges;
import com.google.firebase.firestore.Query;
import com.google.firebase.firestore.QuerySnapshot;
import com.google.firebase.firestore.SetOptions;
import com.google.firebase.firestore.Source;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Dados do Mensagens nativo (23/12/2026): conversas, conta, perfis, não lidas, online e chamadas, direto do Firestore do
 * app (com a cópia do celular: abre na hora). As mesmas leituras e gravações do site (mensagens-app.js), com as mesmas regras.
 * Tudo roda na linha principal; `tela` é avisada (juntando mudanças quase simultâneas) para se redesenhar.
 */
final class MsgDados {
    static final String PREFS = "hf_msgs";
    static final class Perfil { String nome = "", nick = "", foto = ""; boolean verificado, existe = true, veio; long lidoEm; }
    static final class Conv {
        String id, outro, ultima = "", remetente = "", tipo = "pessoal", tituloCtx = "", chaveCtx = "|";
        long atualizado, minhaLeitura, lidoOutro, entregueOutro, vistoOutro, ocultaEm, arquivadaEm, digitando;
        Timestamp leitura;
        boolean fixada, silenciada, pedidoParaMim, saindo, minhaUltima;
        boolean naoLida() { return !pedidoParaMim && !remetente.isEmpty() && !minhaUltima && atualizado > minhaLeitura; }
        boolean oculta() { return ocultaEm > 0 && atualizado <= ocultaEm; }
        boolean arquivada() { return MsgTextos.arquivada(arquivadaEm, silenciada, atualizado); }
    }
    static final class Chamada {
        String id, conv = "", outro, status = ""; boolean saiu, video; long em, aceitaEm, fimEm;
        MsgTextos.Situacao sit() { return MsgTextos.situacao(saiu, status, aceitaEm, fimEm); }
        boolean tocando(long agora) { return "chamando".equals(status) && agora - em < 60000; }
    }

    final Context ctx;
    final String uid;
    private final FirebaseFirestore db;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable tela;
    private boolean ligado, fim, avisoMarcado;
    private final List<ListenerRegistration> regs = new ArrayList<>();
    private ListenerRegistration regConversas;

    final List<Conv> conversas = new ArrayList<>();
    final Map<String, Perfil> perfis = new HashMap<>();
    private final Map<String, long[]> contagens = new HashMap<>(); // id → {atualizado, n}
    final Set<String> restritos = new HashSet<>(), bloqueados = new HashSet<>(), online = new HashSet<>();
    private final Set<String> meusBloqueios = new HashSet<>(), bloqueiosDeles = new HashSet<>();
    private final Map<String, String[]> classes = new HashMap<>(); // id do par → {tipo, chave do contexto}
    boolean carregou, semServidor, leitura = true, mostrarOnline = true;
    private long onlineEm;
    // digitando: conta de quando chegou aqui, não pelo relógio da outra pessoa
    private final Map<String, long[]> digita = new HashMap<>();
    /** O que só a página sabe (rascunhos, Notas, suporte...), guardado para a próxima abertura. */
    JSONObject pagina = new JSONObject();

    MsgDados(Context c, String uid, Runnable tela) {
        ctx = c.getApplicationContext(); this.uid = uid; this.tela = tela;
        db = FirebaseFirestore.getInstance();
        try { pagina = new JSONObject(prefs().getString("pagina_" + uid, "{}")); } catch (Exception ignored) {}
        lerChamadasGuardadas();
    }
    SharedPreferences prefs() { return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    static void esquecer(Context c) { c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply(); FotosLista.apagarTudo(c); }

    void deixar(JSONObject p) {
        if (p == null) return;
        pagina = p;
        prefs().edit().putString("pagina_" + uid, p.toString()).apply();
        avisar();
    }
    boolean temNegocio() { return pagina.optBoolean("temNegocio", false); }
    /** Texto guardado pela página num mapa {conversa: texto}. */
    String daPagina(String campo, String id) { JSONObject m = pagina.optJSONObject(campo); return m == null ? "" : m.optString(id, ""); }

    void avisar() {
        if (avisoMarcado || fim) return;
        avisoMarcado = true;
        h.postDelayed(() -> { avisoMarcado = false; if (!fim) tela.run(); }, 50);
    }

    // ---------- ligar / parar ----------
    void ligar() {
        if (ligado || fim) return;
        ligado = true;
        ouvirConversas();
        regs.add(db.collection("usuarios").document(uid).addSnapshotListener((d, e) -> { if (d != null && d.exists()) { lerConta(d); avisar(); } }));
        regs.add(bloqueio("bloqueadorId", "bloqueadoId", meusBloqueios));
        regs.add(bloqueio("bloqueadoId", "bloqueadorId", bloqueiosDeles));
        lerOnline();
        lerChamadas();
        // Sem internet e sem cópia: explica, em vez de carregar para sempre.
        h.postDelayed(() -> { if (!carregou) { semServidor = true; avisar(); } }, 7000);
    }
    void parar() {
        ligado = false;
        if (regConversas != null) { regConversas.remove(); regConversas = null; }
        for (ListenerRegistration r : regs) r.remove();
        regs.clear();
        h.removeCallbacksAndMessages(null); avisoMarcado = false;
    }
    void acabar() { parar(); fim = true; }

    private ListenerRegistration bloqueio(String meu, String outro, Set<String> onde) {
        return db.collection("bloqueios").whereEqualTo(meu, uid).addSnapshotListener((s, e) -> {
            if (s == null) return;
            onde.clear();
            for (DocumentSnapshot d : s.getDocuments()) { String x = texto(d.get(outro)); if (!x.isEmpty()) onde.add(x); }
            bloqueados.clear(); bloqueados.addAll(meusBloqueios); bloqueados.addAll(bloqueiosDeles);
            avisar();
        });
    }
    private void lerConta(DocumentSnapshot d) {
        restritos.clear();
        Object r = d.get("restritos");
        if (r instanceof List) for (Object x : (List<?>) r) if (x instanceof String) restritos.add((String) x);
        Object pv = d.get("privacidade");
        if (pv instanceof Map) {
            leitura = !Boolean.FALSE.equals(((Map<?, ?>) pv).get("confirmacaoLeitura"));
            mostrarOnline = !Boolean.FALSE.equals(((Map<?, ?>) pv).get("mostrarOnline"));
        }
        classes.clear();
        Object cc = d.get("classConversas");
        if (cc instanceof Map) for (Map.Entry<?, ?> x : ((Map<?, ?>) cc).entrySet()) if (x.getValue() instanceof Map) {
            Map<?, ?> v = (Map<?, ?>) x.getValue();
            classes.put(String.valueOf(x.getKey()), new String[]{texto(v.get("t")), texto(v.get("de"))});
        }
        for (Conv c : conversas) classificar(c);
        Object v = d.get("chamadasVisto");
        if (v instanceof Number) vistoConta = Math.max(vistoConta, ((Number) v).longValue());
    }

    private void ouvirConversas() {
        if (!ligado || fim) return;
        if (regConversas != null) regConversas.remove();
        regConversas = db.collection("conversas").whereArrayContains("participantes", uid).limit(300).addSnapshotListener(MetadataChanges.INCLUDE, (s, e) -> {
            if (e != null) { // o Firestore encerra a escuta no erro
                semServidor = true; avisar();
                h.postDelayed(this::ouvirConversas, 10000);
                return;
            }
            if (s == null) return;
            boolean cache = s.getMetadata().isFromCache();
            if (carregou && s.getDocumentChanges(MetadataChanges.INCLUDE).isEmpty()) { if (!cache) semServidor = false; return; }
            List<Conv> l = new ArrayList<>();
            for (DocumentSnapshot d : s.getDocuments()) { Conv c = ler(d.getId(), uid, d.getData(DocumentSnapshot.ServerTimestampBehavior.ESTIMATE), d.getMetadata().hasPendingWrites() && d.get("atualizadoEm") == null); if (c != null) { classificar(c); l.add(c); } }
            Collections.sort(l, (a, b) -> a.fixada != b.fixada ? (a.fixada ? -1 : 1) : Long.compare(b.atualizado, a.atualizado));
            conversas.clear(); conversas.addAll(l);
            // Vazio vindo só da cópia não quer dizer que não há conversas.
            if (!cache || !l.isEmpty()) { carregou = true; semServidor = false; }
            conferirLida();
            avisar();
        });
    }

    // ---------- conversa aberta = lida (24/12/2026, print do dono: o número não zerava) ----------
    // Quem marca é a página; com a conexão dela parada, a marca não saía e a lista continuava com o número. O app confere e marca também.
    interface Viu { void ok(String conv, long em); }
    private String lendo = ""; private Viu viu; private boolean naFrente = true; private String tentou = "";
    private final Runnable marca = this::marcarLida;
    void lendo(String conv, Viu v) { lendo = conv; viu = v; h.removeCallbacks(marca); conferirLida(); avisar(); }
    void frente(boolean sim) { naFrente = sim; if (sim) conferirLida(); }
    boolean lendoAgora(Conv c) { return naFrente && c.id.equals(lendo); }
    private Conv daId(String id) { for (Conv c : conversas) if (c.id.equals(id)) return c; return null; }
    private void conferirLida() { if (lendo.isEmpty() || !naFrente) return; Conv c = daId(lendo); if (c == null || !c.naoLida()) return; h.removeCallbacks(marca); h.postDelayed(marca, 1200); }
    private void marcarLida() {
        Conv c = daId(lendo); if (c == null || !naFrente || !c.naoLida()) return; String k = c.id + ":" + c.atualizado; if (k.equals(tentou)) return; tentou = k;
        // Sem a confirmação de leitura (ou contato restrito), a marca é a que só esta pessoa usa, como no site.
        db.collection("conversas").document(c.id).set(campo(leitura && !restritos.contains(c.outro) ? "lidoEm" : "vistoEm", FieldValue.serverTimestamp()), SetOptions.merge());
        if (viu != null) viu.ok(c.id, c.atualizado);
    }

    static long ms(Object o) {
        if (o instanceof Timestamp) return ((Timestamp) o).toDate().getTime();
        if (o instanceof java.util.Date) return ((java.util.Date) o).getTime();
        return o instanceof Number ? ((Number) o).longValue() : 0;
    }
    static String texto(Object o) { return o instanceof String ? (String) o : ""; }
    private static Object minha(Map<String, Object> m, String campo, String quem) { Object x = m.get(campo); return x instanceof Map ? ((Map<?, ?>) x).get(quem) : null; }

    static Conv ler(String id, String uid, Map<String, Object> m, boolean pendente) {
        if (m == null || !id.matches("[A-Za-z0-9_-]{1,160}")) return null;
        Conv c = new Conv();
        c.id = id; c.outro = uid;
        Object ps = m.get("participantes");
        if (ps instanceof List) for (Object p : (List<?>) ps) if (p instanceof String && !uid.equals(p)) { c.outro = (String) p; break; }
        c.atualizado = ms(m.get("atualizadoEm"));
        c.ultima = texto(m.get("ultimaMensagem")); c.remetente = texto(m.get("ultimaMensagemRemetenteId"));
        c.minhaUltima = uid.equals(c.remetente);
        c.saindo = pendente && c.minhaUltima;
        for (String k : new String[]{"lidoEm", "vistoEm", "ocultaPara"}) {
            Object t = minha(m, k, uid);
            c.minhaLeitura = Math.max(c.minhaLeitura, ms(t));
            if (t instanceof Timestamp && (c.leitura == null || ((Timestamp) t).compareTo(c.leitura) > 0)) c.leitura = (Timestamp) t;
        }
        c.ocultaEm = ms(minha(m, "ocultaPara", uid));
        c.arquivadaEm = ms(minha(m, "arquivadaPara", uid));
        c.lidoOutro = ms(minha(m, "lidoEm", c.outro)); c.entregueOutro = ms(minha(m, "entregueEm", c.outro)); c.vistoOutro = ms(minha(m, "vistoEm", c.outro));
        c.digitando = ms(minha(m, "digitando", c.outro));
        c.fixada = minha(m, "fixadaPara", uid) != null && !Boolean.FALSE.equals(minha(m, "fixadaPara", uid));
        c.silenciada = minha(m, "silenciadaPara", uid) != null && !Boolean.FALSE.equals(minha(m, "silenciadaPara", uid));
        Object ctx = m.get("contexto");
        if (ctx instanceof Map) {
            String t = texto(((Map<?, ?>) ctx).get("tipo")), tit = texto(((Map<?, ?>) ctx).get("titulo"));
            c.chaveCtx = t + "|" + tit;
            if (MsgTextos.TIPO.containsKey(t)) { c.tipo = t; c.tituloCtx = tit.trim(); }
        }
        Object ped = m.get("pedido");
        // Chat só aberto, sem mensagem, não é solicitação (conversa-acesso.js solicitacaoParaMim).
        if (ped instanceof Map && !(c.remetente.isEmpty() && c.ultima.trim().isEmpty())) c.pedidoParaMim = "pendente".equals(((Map<?, ?>) ped).get("status")) && !uid.equals(((Map<?, ?>) ped).get("de"));
        return c;
    }
    /** Classificação que a pessoa escolheu: vale enquanto o assunto da conversa for o mesmo (mensagens-app.js assuntoDe). */
    private void classificar(Conv c) {
        String t = c.chaveCtx.substring(0, Math.max(0, c.chaveCtx.indexOf('|')));
        c.tipo = MsgTextos.TIPO.containsKey(t) ? t : "pessoal";
        String[] ps = {uid, c.outro}; java.util.Arrays.sort(ps);
        String[] x = classes.get(ps[0] + "_" + ps[1]);
        if (x != null && x[1].equals(c.chaveCtx) && ("pessoal".equals(x[0]) || MsgTextos.TIPO.containsKey(x[0]))) c.tipo = x[0];
    }
    String modo(Conv c) { return !temNegocio() || "pessoal".equals(c.tipo) ? "pessoal" : "negocios"; }
    boolean bloqueado(String u) { return bloqueados.contains(u); }
    boolean estaDigitando(Conv c) {
        if (!pagina.optBoolean("digitando", true)) return false;
        long agora = System.currentTimeMillis();
        long[] a = digita.get(c.outro);
        if (a == null) digita.put(c.outro, a = new long[]{c.digitando, c.digitando > 0 && Math.abs(agora - c.digitando) < 6000 ? agora : 0});
        else if (a[0] != c.digitando) { a[1] = c.digitando > a[0] ? agora : 0; a[0] = c.digitando; }
        boolean sim = agora - a[1] < 6000;
        if (sim) h.postDelayed(this::avisar, 6100);
        return sim;
    }

    // ---------- perfis ----------
    Perfil perfil(String id) {
        Perfil p = perfis.get(id);
        if (p == null) {
            perfis.put(id, p = new Perfil());
            final Perfil alvo = p;
            if (id.isEmpty()) return p;
            db.collection("perfis_publicos").document(id).get(Source.CACHE).addOnSuccessListener(s -> { if (s.exists()) { por(alvo, s); avisar(); } })
                .addOnCompleteListener(t -> renovar(id, alvo));
        } else if (System.currentTimeMillis() - p.lidoEm > 10 * 60000L && p.lidoEm > 0) renovar(id, p);
        return p;
    }
    // Nome e foto de agora: no máximo 1 leitura por pessoa a cada 10 min.
    private void renovar(String id, Perfil p) {
        long agora = System.currentTimeMillis();
        if (fim || agora - p.lidoEm < 10 * 60000L) return;
        p.lidoEm = agora;
        db.collection("perfis_publicos").document(id).get(Source.SERVER)
            .addOnSuccessListener(s -> { p.existe = s.exists(); p.veio = true; if (s.exists()) por(p, s); avisar(); })
            .addOnFailureListener(e -> p.lidoEm = agora - 9 * 60000L);
    }
    private static void por(Perfil p, DocumentSnapshot s) {
        p.veio = p.existe = true;
        p.nome = texto(s.get("nome")); p.nick = texto(s.get("nickname")); p.foto = texto(s.get("fotoPerfil")); p.verificado = Boolean.TRUE.equals(s.get("verificado"));
    }
    String nome(String id) { Perfil p = perfil(id); return p.nome.isEmpty() ? (p.veio ? "Usuário" : "") : MsgTextos.nomeCurto(p.nome); }

    /** Quantas não lidas (contagem no servidor, uma por conversa com novidade). 0 = ainda não sei. */
    long naoLidas(Conv c) {
        long[] k = contagens.get(c.id);
        if (k != null && k[0] == c.atualizado) return k[1];
        long antes = k == null ? 0 : k[1];
        long[] novo = {c.atualizado, antes};
        contagens.put(c.id, novo);
        Query q = db.collection("conversas").document(c.id).collection("mensagens");
        q = c.leitura != null ? q.whereGreaterThan("criadoEm", c.leitura) : q.whereEqualTo("remetenteId", c.outro);
        q.count().get(AggregateSource.SERVER).addOnSuccessListener(r -> { novo[1] = Math.max(1, r.getCount()); avisar(); })
            .addOnFailureListener(e -> h.postDelayed(() -> { if (contagens.get(c.id) == novo) contagens.remove(c.id); }, 60000));
        return antes;
    }
    void lerOnline() {
        if (!mostrarOnline) { online.clear(); return; }
        long agora = System.currentTimeMillis();
        if (agora - onlineEm < 2 * 60000) return;
        onlineEm = agora;
        db.collection("perfis_publicos").whereGreaterThanOrEqualTo("ultimoAcesso", new Timestamp(new java.util.Date(agora - 4 * 60000)))
            .orderBy("ultimoAcesso", Query.Direction.DESCENDING).limit(80).get(Source.SERVER).addOnSuccessListener(s -> {
                online.clear();
                for (DocumentSnapshot d : s.getDocuments()) if (!uid.equals(d.getId())) online.add(d.getId());
                avisar();
            });
    }

    // ---------- gravações (as mesmas do site: setDoc com merge) ----------
    interface Fim { void ok(boolean certo); }
    private void gravar(Collection<Conv> l, Map<String, Object> m, Fim f) {
        List<com.google.android.gms.tasks.Task<Void>> ts = new ArrayList<>();
        for (Conv c : l) ts.add(db.collection("conversas").document(c.id).set(m, SetOptions.merge()));
        // Sem internet a gravação fica na fila do celular: a tela já mudou e não espera por ela.
        com.google.android.gms.tasks.Tasks.whenAllComplete(ts).addOnSuccessListener(x -> { boolean ok = true; for (com.google.android.gms.tasks.Task<?> t : x) if (!t.isSuccessful()) ok = false; if (!ok) f.ok(false); });
        f.ok(true);
    }
    private Map<String, Object> campo(String k, Object v) { Map<String, Object> m = new HashMap<>(); m.put(k, Collections.singletonMap(uid, v)); return m; }
    void marcar(Collection<Conv> l, String campo, boolean ligar, Fim f) { gravar(l, campo(campo, ligar ? Boolean.TRUE : null), f); }
    void arquivar(Collection<Conv> l, boolean sim, Fim f) { gravar(l, campo("arquivadaPara", sim ? FieldValue.serverTimestamp() : null), f); }
    void apagar(Collection<Conv> l, Fim f) {
        Map<String, Object> m = campo("ocultaPara", FieldValue.serverTimestamp());
        m.putAll(campo("arquivadaPara", null));
        gravar(l, m, f);
    }

    /** Só para mim: usuarios.classConversas (até 300, saem as mais antigas), como no site. */
    void classificar(Conv c, String tipo) {
        String[] ps = {uid, c.outro}; java.util.Arrays.sort(ps);
        String par = ps[0] + "_" + ps[1];
        classes.put(par, new String[]{tipo, c.chaveCtx}); c.tipo = tipo;
        Map<String, Object> v = new HashMap<>(); v.put("t", tipo); v.put("de", c.chaveCtx); v.put("em", System.currentTimeMillis());
        db.collection("usuarios").document(uid).set(Collections.singletonMap("classConversas", Collections.singletonMap(par, v)), SetOptions.merge());
        avisar();
    }

    // ---------- chamadas ----------
    List<Chamada> chamadas = null; // null = ainda não leu
    boolean chamadasIncertas;
    private long vistoConta, chamadasEm;
    long limpoEm() { return prefs().getLong("limpo_" + uid, 0); }
    void limparChamadas() { prefs().edit().putLong("limpo_" + uid, System.currentTimeMillis()).apply(); avisar(); }
    void tirarChamadasDe(String u) { prefs().edit().putLong("tirou_" + uid + "_" + u, System.currentTimeMillis()).apply(); avisar(); }
    List<Chamada> chamadasVisiveis() {
        List<Chamada> r = new ArrayList<>();
        if (chamadas == null) return r;
        long limpo = limpoEm(); SharedPreferences sp = prefs();
        for (Chamada c : chamadas) if (c.em > limpo && c.em > sp.getLong("tirou_" + uid + "_" + c.outro, 0)) r.add(c);
        return r;
    }
    long vistoChamadas() { return Math.max(Math.max(vistoConta, prefs().getLong("visto_" + uid, 0)), System.currentTimeMillis() - 3 * 86400000L); }
    int perdidasNovas() {
        long visto = vistoChamadas(), agora = System.currentTimeMillis(); int n = 0;
        for (Chamada c : chamadasVisiveis()) if (!c.saiu && c.em > visto && !c.tocando(agora) && c.sit().perdida) n++;
        return n;
    }
    void viuChamadas() {
        if (chamadas == null) return;
        long ate = 0, agora = System.currentTimeMillis();
        for (Chamada c : chamadas) if (!c.tocando(agora)) ate = Math.max(ate, c.em);
        if (ate <= Math.max(vistoConta, prefs().getLong("visto_" + uid, 0))) return;
        prefs().edit().putLong("visto_" + uid, ate).apply();
        db.collection("usuarios").document(uid).update("chamadasVisto", ate);
    }
    void lerChamadas() {
        long agora = System.currentTimeMillis();
        if (agora - chamadasEm < 4000) return;
        chamadasEm = agora;
        // 1 vez por dia tudo; no resto, só o que é de 2 h antes da mais nova para cá.
        long cheio = prefs().getLong("cham_cheio_" + uid, 0), desde = 0;
        if (chamadas != null && !chamadas.isEmpty() && Math.abs(agora - cheio) < 86400000L) {
            desde = chamadas.get(0).em - 2 * 3600000L;
            for (Chamada c : chamadas) if (("chamando".equals(c.status) || ("aceita".equals(c.status) && c.fimEm == 0)) && c.em > agora - 86400000L) desde = Math.min(desde, c.em - 1000);
        }
        final long d0 = desde;
        com.google.android.gms.tasks.Task<QuerySnapshot> a = lado("de", d0), b = lado("para", d0);
        com.google.android.gms.tasks.Tasks.whenAllComplete(a, b).addOnSuccessListener(x -> {
            if (fim) return;
            boolean certo = a.isSuccessful() && b.isSuccessful() && !a.getResult().getMetadata().isFromCache() && !b.getResult().getMetadata().isFromCache();
            Map<String, Chamada> j = new HashMap<>();
            if ((d0 > 0 || !certo) && chamadas != null) for (Chamada c : chamadas) j.put(c.id, c);
            for (com.google.android.gms.tasks.Task<QuerySnapshot> t : java.util.Arrays.asList(a, b)) if (t.isSuccessful()) for (DocumentSnapshot d : t.getResult().getDocuments()) { Chamada c = chamada(d); if (c != null) j.put(c.id, c); }
            chamadasIncertas = !certo;
            List<Chamada> l = new ArrayList<>(j.values());
            Collections.sort(l, (p, q) -> Long.compare(q.em, p.em));
            if (l.size() > 120) l = new ArrayList<>(l.subList(0, 120));
            chamadas = l;
            if (certo) { if (d0 == 0) prefs().edit().putLong("cham_cheio_" + uid, agora).apply(); guardarChamadas(); }
            avisar();
        });
    }
    private com.google.android.gms.tasks.Task<QuerySnapshot> lado(String campo, long desde) {
        Query q = db.collection("chamadas").whereEqualTo(campo, uid);
        if (desde > 0) q = q.whereGreaterThan("criadoEm", new Timestamp(new java.util.Date(desde)));
        return q.orderBy("criadoEm", Query.Direction.DESCENDING).limit(50).get();
    }
    private Chamada chamada(DocumentSnapshot d) {
        Chamada c = new Chamada();
        c.id = d.getId(); c.saiu = uid.equals(d.get("de")); c.outro = texto(d.get(c.saiu ? "para" : "de"));
        c.conv = texto(d.get("conv")); c.video = "video".equals(d.get("tipo")); c.status = texto(d.get("status"));
        c.em = ms(d.get("criadoEm", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)); c.aceitaEm = ms(d.get("aceitaEm")); c.fimEm = ms(d.get("fimEm"));
        return c.outro.isEmpty() || c.em <= 0 ? null : c;
    }
    private void guardarChamadas() {
        try {
            JSONArray a = new JSONArray();
            for (Chamada c : chamadas) a.put(new JSONArray().put(c.id).put(c.conv).put(c.outro).put(c.status).put(c.saiu).put(c.video).put(c.em).put(c.aceitaEm).put(c.fimEm));
            prefs().edit().putString("cham_" + uid, a.toString()).apply();
        } catch (Exception ignored) {}
    }
    private void lerChamadasGuardadas() {
        try {
            String t = prefs().getString("cham_" + uid, "");
            if (t.isEmpty()) return;
            JSONArray a = new JSONArray(t); List<Chamada> l = new ArrayList<>();
            for (int i = 0; i < a.length(); i++) {
                JSONArray x = a.getJSONArray(i); Chamada c = new Chamada();
                c.id = x.getString(0); c.conv = x.getString(1); c.outro = x.getString(2); c.status = x.getString(3); c.saiu = x.getBoolean(4); c.video = x.getBoolean(5);
                c.em = x.getLong(6); c.aceitaEm = x.getLong(7); c.fimEm = x.getLong(8);
                l.add(c);
            }
            chamadas = l;
        } catch (Exception ignored) {}
    }
    Conv conversaDe(String outro, String id) {
        for (Conv c : conversas) if (c.id.equals(id)) return c;
        for (Conv c : conversas) if (c.outro.equals(outro)) return c;
        return null;
    }
}
