package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import androidx.core.view.WindowCompat;
import com.google.firebase.Timestamp;
import com.google.firebase.firestore.AggregateSource;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.ListenerRegistration;
import com.google.firebase.firestore.MetadataChanges;
import com.google.firebase.firestore.Query;
import com.google.firebase.firestore.SetOptions;
import com.google.firebase.firestore.Source;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lista de conversas nativa (22/12/2026, pedido do dono: "comece pelas mensagens nativas, a aba de conversas").
 * Abre na hora com a cópia do Firestore do próprio celular (a do app, que a ligação nativa já usa) e acompanha ao vivo.
 * Mostra o mesmo que a lista do site (mensagens-app.js renderizarLista): fixadas primeiro, não lidas com o número,
 * ✓ enviada / ✓✓ entregue / ✓✓ lida (verde), digitando, selo de verificado, conversas de negócio com o tipo, busca sem
 * acento, abas Pessoal | Negócios (só para quem tem negócio) e os filtros Não lidas, Solicitações, Arquivadas e Restritas.
 * Segurar uma conversa: fixar, silenciar, arquivar ou apagar só para mim (as mesmas gravações do site).
 * Tocar numa conversa abre ela no site (MainActivity.abrirNoMensagens): o chat continua sendo o do site.
 * Segurança: só abre se a conta do Firebase do app é a MESMA da página (uid conferido no plugin e aqui).
 */
public class ConversasActivity extends Activity {
    static final String EXTRA_UID = "uid", EXTRA_ESCURO = "escuro", EXTRA_NEGOCIO = "temNegocio";
    static final String PREFS = "hf_lista_conversas";
    // Cada tela com o seu Handler: com um só (estático), o onDestroy da lista que fechou apagava os passos marcados da que
    // acabou de abrir (voltar da conversa reabre a lista antes de a antiga terminar) e ela parava de se atualizar.
    private final Handler H = new Handler(Looper.getMainLooper());
    private static final Handler GERAL = new Handler(Looper.getMainLooper());
    private static final String[] TIPOS_NEG = {"servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo", "comunidade", "publicacao"};
    private static final Map<String, String> NOME_TIPO = new HashMap<>();
    private static final Map<String, Integer> COR_TIPO = new HashMap<>();
    static {
        String[][] t = {{"servicos", "Freelances", "#00adee"}, {"delivery", "Delivery", "#ff7a1a"}, {"lojinha", "Lojinha", "#b066ff"},
            {"imoveis", "Imóveis", "#2fbf71"}, {"saude", "Saúde", "#0fb5a6"}, {"automotivo", "Automotivo", "#f5b301"},
            {"comunidade", "Comunidade", "#e5487f"}, {"publicacao", "Publicação", "#f5b301"}};
        for (String[] x : t) { NOME_TIPO.put(x[0], x[1]); COR_TIPO.put(x[0], Color.parseColor(x[2])); }
    }
    // Perfis e números de não lidas lembrados entre uma abertura e outra (a lista reabre sem piscar).
    private static final Map<String, Perfil> PERFIS = new ConcurrentHashMap<>();
    private static final Map<String, long[]> CONTAGENS = new ConcurrentHashMap<>(); // id → {atualizadoEm, n}
    static volatile java.lang.ref.WeakReference<ConversasActivity> viva;

    static final class Perfil { String nome = "", nick = "", foto = ""; boolean verificado; long lidoServidorEm; boolean existe = true; }
    static final class Conv {
        String id, outro, ultima = "", remetente = "", tipo = "pessoal";
        long atualizado, minhaLeitura, lidoOutro, entregueOutro, vistoOutro, ocultaEm, digitando;
        Timestamp leituraTs; // para contar as não lidas (criadoEm > minha leitura)
        boolean fixada, silenciada, arquivada, pedidoParaMim, saindo;
        boolean naoLida() { return !pedidoParaMim && !remetente.isEmpty() && !remetente.equals(eu) && atualizado > minhaLeitura; }
        String eu;
        boolean oculta() { return ocultaEm > 0 && atualizado <= ocultaEm; }
    }

    private String uid = "";
    private boolean escuro, temNegocio, carregou, deuErro, demorou, confirmacaoLeitura = true;
    private String modo = "pessoal", filtro = "todas", termo = "";
    private final Set<String> restritos = new HashSet<>();
    private final List<Conv> todas = new ArrayList<>();
    private final List<Object> linhas = new ArrayList<>(); // Conv ou String (título de seção)
    private ListenerRegistration regConversas, regConta;
    private FirebaseFirestore db;
    private float dp;
    // cores
    private int cFundo, cTexto, cSub, cLinha, cCampo, cLida, cRealce;
    private static final int AZUL = 0xFF00ADEE;
    // views
    private ListView lista;
    private TextView titulo, contador, vazio;
    private LinearLayout chips, abas, topo;
    private EditText busca;
    private Adaptador adaptador;
    private boolean fechouPorConversa, fechando;

    /** Saiu da conta (ChamadaNativa.sair): nomes, números e fotos guardados saem do celular. */
    static void esquecer(Context c) {
        PERFIS.clear(); CONTAGENS.clear();
        c.getSharedPreferences(PREFS, MODE_PRIVATE).edit().remove("ok_uid").apply();
        FotosLista.apagarTudo(c);
        ConversasActivity a = viva != null ? viva.get() : null;
        if (a != null) a.runOnUiThread(a::finish);
    }

    /** Atalho "Mensagens" do ícone (AtalhoActivity): só abre a lista direto se ela já abriu antes nesta mesma conta. */
    static boolean podeAbrirSozinha(Context c) {
        String u = LigacaoNativa.uid(c);
        return !u.isEmpty() && u.equals(c.getSharedPreferences(PREFS, MODE_PRIVATE).getString("ok_uid", ""));
    }

    /** Chamado pelo plugin (ConversasNativas.abrir). */
    static Intent intent(Context c, String uid, int escuro, int temNegocio) {
        return new Intent(c, ConversasActivity.class)
            .putExtra(EXTRA_UID, uid).putExtra(EXTRA_ESCURO, escuro).putExtra(EXTRA_NEGOCIO, temNegocio)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        dp = getResources().getDisplayMetrics().density;
        uid = getIntent().getStringExtra(EXTRA_UID);
        if (uid == null) uid = "";
        // A conta do app precisa ser a mesma da página: outra conta (ou nenhuma) = não mostra nada e volta para o site.
        if (uid.isEmpty() || !LigacaoNativa.pronto(this, uid)) { fechouPorConversa = true; ConversasNativasPlugin.avisar("falhou"); finish(); return; }
        viva = new java.lang.ref.WeakReference<>(this);
        SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
        int e = getIntent().getIntExtra(EXTRA_ESCURO, -1);
        if (e < 0) e = sp.getInt("escuro", -1);
        if (e < 0) e = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES ? 1 : 0;
        escuro = e == 1;
        int n = getIntent().getIntExtra(EXTRA_NEGOCIO, -1);
        temNegocio = n < 0 ? sp.getBoolean("negocio_" + uid, false) : n == 1;
        modo = temNegocio ? sp.getString("modo", "pessoal") : "pessoal";
        sp.edit().putInt("escuro", escuro ? 1 : 0).putBoolean("negocio_" + uid, temNegocio).putString("ok_uid", uid).apply();
        cores();
        montar();
        if (Build.VERSION.SDK_INT >= 33) {
            try { getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::voltar); } catch (Exception ignored) {}
        }
        db = FirebaseFirestore.getInstance();
        ouvir();
        // Sem internet e sem cópia no celular: em vez de "Carregando…" para sempre, explica.
        H.postDelayed(() -> { if (!carregou && !isFinishing()) { demorou = true; pintar(); } }, 6000);
        if (n < 0) conferirNegocio();
    }

    @Override public void onBackPressed() { voltar(); }
    private void voltar() {
        // Busca aberta: o voltar limpa a busca primeiro; filtro ligado: volta para "todas".
        if (!termo.isEmpty()) { busca.setText(""); return; }
        if (!"todas".equals(filtro)) { filtro = "todas"; pintar(); return; }
        finish();
    }

    @Override
    public void finish() {
        if (fechando) return; // finish duas vezes (voltar + sair da conta) avisaria "fechou" duas vezes
        fechando = true;
        super.finish();
        overridePendingTransition(0, android.R.anim.fade_out);
        // Fechou pelo voltar (não abriu conversa): o site volta para a aba em que estava antes (rede-app.js).
        if (!fechouPorConversa) ConversasNativasPlugin.avisar("fechou");
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (regConversas != null) regConversas.remove();
        if (regConta != null) regConta.remove();
        H.removeCallbacksAndMessages(null);
    }

    // ---------- dados ----------
    private void ouvir() {
        ouvirConversas();
        regConta = db.collection("usuarios").document(uid).addSnapshotListener((d, erro) -> {
            if (d == null || !d.exists()) return;
            restritos.clear();
            Object r = d.get("restritos");
            if (r instanceof List) for (Object x : (List<?>) r) if (x instanceof String) restritos.add((String) x);
            Object pv = d.get("privacidade");
            if (pv instanceof Map) confirmacaoLeitura = !Boolean.FALSE.equals(((Map<?, ?>) pv).get("confirmacaoLeitura"));
            pintar();
        });
    }
    private void ouvirConversas() {
        if (isFinishing() || isDestroyed()) return;
        if (regConversas != null) regConversas.remove();
        Query q = db.collection("conversas").whereArrayContains("participantes", uid).limit(300);
        regConversas = q.addSnapshotListener(MetadataChanges.INCLUDE, (snap, erro) -> {
            if (erro != null) {
                deuErro = true;
                // Nada para mostrar (ex.: o banco recusou o app, sem internet na 1ª vez): a lista do site abre no lugar.
                if (todas.isEmpty()) { fechouPorConversa = true; ConversasNativasPlugin.avisar("falhou"); finish(); return; }
                // O Firestore encerra a escuta depois de um erro: liga de novo em 10 s (antes a lista ficava parada no tempo).
                H.postDelayed(this::ouvirConversas, 10000);
                pintar(); return;
            }
            if (snap == null) return;
            // Só a conexão mudou (sem documento novo): nada a fazer, menos sair do "carregando".
            if (carregou && snap.getDocumentChanges(MetadataChanges.INCLUDE).isEmpty()) return;
            List<Conv> l = new ArrayList<>();
            for (DocumentSnapshot d : snap.getDocuments()) { Conv c = ler(d); if (c != null) l.add(c); }
            Collections.sort(l, (a, b) -> a.fixada != b.fixada ? (a.fixada ? -1 : 1) : Long.compare(b.atualizado, a.atualizado));
            todas.clear(); todas.addAll(l);
            carregou = !snap.getMetadata().isFromCache() || !l.isEmpty() || carregou;
            deuErro = false;
            pintar();
        });
    }

    private void conferirNegocio() {
        db.collection("negocios").whereEqualTo("donoId", uid).limit(1).get().addOnSuccessListener(s -> {
            boolean t = !s.isEmpty();
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean("negocio_" + uid, t).apply();
            if (t != temNegocio) { temNegocio = t; if (!t) modo = "pessoal"; pintar(); }
        });
    }

    private static long ms(Object o) {
        if (o instanceof Timestamp) return ((Timestamp) o).toDate().getTime();
        if (o instanceof java.util.Date) return ((java.util.Date) o).getTime();
        if (o instanceof Number) return ((Number) o).longValue();
        return 0;
    }
    private static Object chave(Map<String, Object> m, String campo, String quem) {
        Object x = m.get(campo);
        return x instanceof Map ? ((Map<?, ?>) x).get(quem) : null;
    }
    private static String texto(Object o) { return o instanceof String ? (String) o : ""; }

    private Conv ler(DocumentSnapshot d) {
        Map<String, Object> m = d.getData(DocumentSnapshot.ServerTimestampBehavior.ESTIMATE);
        if (m == null || !d.getId().matches("[A-Za-z0-9_-]{1,160}")) return null;
        Conv c = new Conv();
        c.eu = uid;
        c.id = d.getId();
        Object ps = m.get("participantes");
        if (ps instanceof List) for (Object p : (List<?>) ps) if (p instanceof String && !uid.equals(p)) { c.outro = (String) p; break; }
        if (c.outro == null) c.outro = uid;
        c.atualizado = ms(m.get("atualizadoEm"));
        c.saindo = d.getMetadata().hasPendingWrites() && d.get("atualizadoEm") == null;
        c.ultima = texto(m.get("ultimaMensagem"));
        c.remetente = texto(m.get("ultimaMensagemRemetenteId"));
        long lido = ms(chave(m, "lidoEm", uid)), visto = ms(chave(m, "vistoEm", uid));
        c.ocultaEm = ms(chave(m, "ocultaPara", uid));
        c.minhaLeitura = Math.max(lido, Math.max(visto, c.ocultaEm));
        for (String k : new String[]{"lidoEm", "vistoEm", "ocultaPara"}) {
            Object t = chave(m, k, uid);
            if (t instanceof Timestamp && (c.leituraTs == null || ((Timestamp) t).compareTo(c.leituraTs) > 0)) c.leituraTs = (Timestamp) t;
        }
        c.lidoOutro = ms(chave(m, "lidoEm", c.outro));
        c.entregueOutro = ms(chave(m, "entregueEm", c.outro));
        c.vistoOutro = ms(chave(m, "vistoEm", c.outro));
        c.digitando = ms(chave(m, "digitando", c.outro));
        c.fixada = Boolean.TRUE.equals(chave(m, "fixadaPara", uid));
        c.silenciada = Boolean.TRUE.equals(chave(m, "silenciadaPara", uid));
        c.arquivada = chave(m, "arquivadaPara", uid) != null;
        Object ctx = m.get("contexto");
        if (ctx instanceof Map) { String t = texto(((Map<?, ?>) ctx).get("tipo")); if (NOME_TIPO.containsKey(t)) c.tipo = t; }
        Object ped = m.get("pedido");
        if (ped instanceof Map) {
            Map<?, ?> p = (Map<?, ?>) ped;
            c.pedidoParaMim = "pendente".equals(p.get("status")) && !uid.equals(p.get("de"));
        }
        return c;
    }

    private String modoDe(Conv c) { return !temNegocio || "pessoal".equals(c.tipo) ? "pessoal" : "negocios"; }
    private Perfil perfil(String id) {
        Perfil p = PERFIS.get(id);
        if (p != null) return p;
        p = new Perfil();
        PERFIS.put(id, p);
        final Perfil alvo = p;
        db.collection("perfis_publicos").document(id).get(Source.CACHE)
            .addOnSuccessListener(s -> { lerPerfil(alvo, s); repintarViva(); })
            .addOnCompleteListener(t -> { ConversasActivity a = viva != null ? viva.get() : null; if (a != null && !a.isFinishing()) a.renovarPerfil(id, alvo); });
        return p;
    }
    // Nome e foto de agora: 1 leitura do servidor por pessoa a cada 10 min (como a lista do site, docComValidade).
    private void renovarPerfil(String id, Perfil p) {
        long agora = System.currentTimeMillis();
        if (agora - p.lidoServidorEm < 10 * 60000L) return;
        p.lidoServidorEm = agora;
        db.collection("perfis_publicos").document(id).get(Source.SERVER)
            .addOnSuccessListener(s -> { lerPerfil(p, s); repintarViva(); })
            .addOnFailureListener(e -> p.lidoServidorEm = agora - 9 * 60000L); // sem internet: tenta de novo em 1 min (não a cada linha desenhada)
    }
    private static void lerPerfil(Perfil p, DocumentSnapshot s) {
        if (s == null) return;
        if (!s.exists()) { p.existe = false; return; }
        p.existe = true;
        p.nome = texto(s.get("nome")); p.nick = texto(s.get("nickname")); p.foto = texto(s.get("fotoPerfil"));
        p.verificado = Boolean.TRUE.equals(s.get("verificado"));
    }
    // A resposta pode chegar depois que esta tela fechou e outra abriu: repinta a que está aberta agora.
    private static void repintarViva() {
        ConversasActivity a = viva != null ? viva.get() : null;
        if (a != null && !a.isFinishing() && !a.isDestroyed()) a.pintarDepois();
    }
    private boolean pintarMarcado;
    private void pintarDepois() {
        if (pintarMarcado) return;
        pintarMarcado = true;
        H.postDelayed(() -> { pintarMarcado = false; if (!isFinishing()) pintar(); }, 120);
    }

    // Número de não lidas (contagem no servidor, 1 por conversa nova; lembrado pela hora da última mensagem).
    private void contar(Conv c) {
        long[] k = CONTAGENS.get(c.id);
        if (k != null && k[0] == c.atualizado) return;
        CONTAGENS.put(c.id, new long[]{c.atualizado, 0});
        Query q = db.collection("conversas").document(c.id).collection("mensagens");
        q = c.leituraTs != null ? q.whereGreaterThan("criadoEm", c.leituraTs) : q.whereEqualTo("remetenteId", c.outro);
        q.count().get(AggregateSource.SERVER).addOnSuccessListener(r -> {
            CONTAGENS.put(c.id, new long[]{c.atualizado, r.getCount()});
            repintarViva();
        }).addOnFailureListener(e -> GERAL.postDelayed(() -> { long[] x = CONTAGENS.get(c.id); if (x != null && x[0] == c.atualizado && x[1] == 0) CONTAGENS.remove(c.id); }, 60000));
        // (sem internet: espera 1 min para contar de novo, em vez de uma contagem a cada vez que a lista é desenhada)
    }

    // ---------- tela ----------
    private void cores() {
        cFundo = escuro ? 0xFF000000 : 0xFFFFFFFF;
        cTexto = escuro ? 0xFFE7E9EA : 0xFF0F1419;
        cSub = escuro ? 0xFF8B98A5 : 0xFF536471;
        cLinha = escuro ? 0x29FFFFFF : 0x1F000000;
        cCampo = escuro ? 0xFF16181C : 0xFFEFF3F4;
        cLida = escuro ? 0xFF3EE89E : 0xFF0A9461;
        cRealce = escuro ? 0x1400ADEE : 0x0F00ADEE;
    }
    private int px(float v) { return Math.round(v * dp); }
    private TextView txt(float sp, int cor, boolean negrito) {
        TextView t = new TextView(this);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(cor);
        t.setIncludeFontPadding(false);
        if (negrito) t.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        return t;
    }
    private GradientDrawable redondo(int cor, float raio) { GradientDrawable g = new GradientDrawable(); g.setColor(cor); g.setCornerRadius(raio); return g; }
    private ImageView icone(String tipo, int cor, int lado) {
        ImageView v = new ImageView(this);
        v.setImageDrawable(new IconeDesenhado(tipo, cor));
        v.setLayoutParams(new LinearLayout.LayoutParams(px(lado), px(lado)));
        return v;
    }

    private void montar() {
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE | WindowManager.LayoutParams.SOFT_INPUT_STATE_HIDDEN);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        View decor = getWindow().getDecorView();
        decor.setBackgroundColor(cFundo);
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightStatusBars(!escuro);
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightNavigationBars(!escuro);
        if (Build.VERSION.SDK_INT >= 29) { getWindow().setNavigationBarContrastEnforced(false); getWindow().setStatusBarContrastEnforced(false); }

        FrameLayout raiz = new FrameLayout(this);
        raiz.setBackgroundColor(cFundo);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        raiz.addView(col, new FrameLayout.LayoutParams(-1, -1));

        topo = new LinearLayout(this);
        topo.setOrientation(LinearLayout.VERTICAL);
        LinearLayout l1 = new LinearLayout(this);
        l1.setGravity(Gravity.CENTER_VERTICAL);
        l1.setPadding(px(4), px(6), px(14), px(6));
        ImageView vol = icone("voltar", cTexto, 44);
        vol.setPadding(px(10), px(10), px(10), px(10));
        vol.setContentDescription("Voltar");
        vol.setBackground(redondo(0, px(22)));
        vol.setOnClickListener(v -> finish());
        l1.addView(vol);
        titulo = txt(22, cTexto, true);
        titulo.setText("Mensagens");
        titulo.setPadding(px(4), 0, px(8), 0);
        l1.addView(titulo);
        contador = txt(12, 0xFFFFFFFF, true);
        contador.setPadding(px(7), px(3), px(7), px(3));
        contador.setBackground(redondo(AZUL, px(10)));
        contador.setVisibility(View.GONE);
        l1.addView(contador);
        topo.addView(l1);

        // Busca
        LinearLayout caixa = new LinearLayout(this);
        caixa.setGravity(Gravity.CENTER_VERTICAL);
        caixa.setBackground(redondo(cCampo, px(20)));
        caixa.setPadding(px(12), 0, px(8), 0);
        caixa.addView(icone("lupa", cSub, 18));
        busca = new EditText(this);
        busca.setHint("Pesquisar");
        busca.setHintTextColor(cSub);
        busca.setTextColor(cTexto);
        busca.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        busca.setBackground(null);
        busca.setSingleLine(true);
        busca.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        busca.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        busca.setPadding(px(8), px(9), px(4), px(9));
        busca.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { termo = semAcento(s.toString().trim().replaceFirst("^@", "")); pintar(); }
        });
        caixa.addView(busca, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout.LayoutParams lpc = new LinearLayout.LayoutParams(-1, px(40));
        lpc.setMargins(px(14), px(2), px(14), px(8));
        topo.addView(caixa, lpc);

        abas = new LinearLayout(this);
        topo.addView(abas, new LinearLayout.LayoutParams(-1, -2));
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        chips = new LinearLayout(this);
        chips.setPadding(px(10), px(2), px(10), px(6));
        hs.addView(chips);
        topo.addView(hs, new LinearLayout.LayoutParams(-1, -2));
        col.addView(topo, new LinearLayout.LayoutParams(-1, -2));

        FrameLayout meio = new FrameLayout(this);
        lista = new ListView(this);
        lista.setDivider(null);
        lista.setSelector(new android.graphics.drawable.ColorDrawable(0));
        lista.setClipToPadding(false);
        lista.setVerticalScrollBarEnabled(false);
        lista.setOverScrollMode(View.OVER_SCROLL_NEVER);
        adaptador = new Adaptador();
        lista.setAdapter(adaptador);
        // A conversa em que o dedo encostou: se chega uma mensagem e a lista muda de ordem antes de soltar, abre a que a
        // pessoa tocou (pela posição, abria outra).
        lista.setOnTouchListener((v, ev) -> {
            if (ev.getActionMasked() == android.view.MotionEvent.ACTION_DOWN) {
                int pos = lista.pointToPosition((int) ev.getX(), (int) ev.getY());
                Object o = pos >= 0 && pos < linhas.size() ? linhas.get(pos) : null;
                tocada = o instanceof Conv ? (Conv) o : null;
            }
            return false;
        });
        lista.setOnScrollListener(new android.widget.AbsListView.OnScrollListener() {
            @Override public void onScrollStateChanged(android.widget.AbsListView v, int s) { if (s != SCROLL_STATE_IDLE) tocada = null; }
            @Override public void onScroll(android.widget.AbsListView v, int a, int b, int c) {}
        });
        lista.setOnItemClickListener((p, v, pos, id) -> { Conv c = aTocada(pos); if (c != null) abrirConversa(c); });
        lista.setOnItemLongClickListener((p, v, pos, id) -> { Conv c = aTocada(pos); if (c == null) return false; opcoes(c); return true; });
        meio.addView(lista, new FrameLayout.LayoutParams(-1, -1));
        vazio = txt(15, cSub, false);
        vazio.setGravity(Gravity.CENTER);
        vazio.setPadding(px(32), px(24), px(32), px(24));
        vazio.setLineSpacing(0, 1.25f);
        meio.addView(vazio, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));
        col.addView(meio, new LinearLayout.LayoutParams(-1, 0, 1));

        // "+" (nova conversa): abre a escolha de pessoas do site.
        ImageView mais = icone("mais", 0xFFFFFFFF, 56);
        mais.setPadding(px(16), px(16), px(16), px(16));
        mais.setBackground(redondo(AZUL, px(18)));
        mais.setElevation(px(6));
        mais.setContentDescription("Nova conversa");
        mais.setOnClickListener(v -> abrirNoSite("{\"acao\":\"nova\"}", "mensagens.html?nova=1"));
        FrameLayout.LayoutParams lpm = new FrameLayout.LayoutParams(px(56), px(56), Gravity.BOTTOM | Gravity.END);
        lpm.setMargins(0, 0, px(18), px(18));
        raiz.addView(mais, lpm);

        raiz.setOnApplyWindowInsetsListener((v, ins) -> {
            int cima, baixo, esq, dir;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = ins.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                android.graphics.Insets t = ins.getInsets(android.view.WindowInsets.Type.ime());
                cima = b.top; baixo = Math.max(b.bottom, t.bottom); esq = b.left; dir = b.right;
            } else { cima = ins.getSystemWindowInsetTop(); baixo = ins.getSystemWindowInsetBottom(); esq = ins.getSystemWindowInsetLeft(); dir = ins.getSystemWindowInsetRight(); }
            col.setPadding(esq, cima, dir, 0);
            lista.setPadding(0, 0, 0, baixo + px(90));
            lpm.bottomMargin = baixo + px(18);
            lpm.rightMargin = dir + px(18);
            mais.setLayoutParams(lpm);
            return ins;
        });
        setContentView(raiz);
        pintar();
    }

    private Conv tocada;
    /** A conversa do toque (ou, sem toque — leitor de tela, teclado —, a da posição), com os dados de agora. */
    private Conv aTocada(int pos) {
        Conv t = tocada; tocada = null;
        if (t != null) { for (Conv c : todas) if (c.id.equals(t.id)) return c; return t; }
        Object o = pos >= 0 && pos < linhas.size() ? linhas.get(pos) : null;
        return o instanceof Conv ? (Conv) o : null;
    }
    private static String semAcento(String s) {
        return Normalizer.normalize(s == null ? "" : s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    // ---------- desenhar a lista ----------
    private void pintar() {
        if (adaptador == null) return;
        List<Conv> itens = new ArrayList<>();
        int solicitacoes = 0, arquivadas = 0, arqNaoLidas = 0, restritas = 0, naoLidasTotal = 0;
        for (Conv c : todas) {
            if (c.oculta()) continue;
            boolean restrito = restritos.contains(c.outro);
            if (c.pedidoParaMim) { solicitacoes++; }
            if (c.arquivada && !c.pedidoParaMim) { arquivadas++; if (c.naoLida()) arqNaoLidas++; }
            if (restrito) restritas++;
            if (c.naoLida() && !c.arquivada && !restrito) naoLidasTotal++;
        }
        for (Conv c : todas) {
            if (c.oculta()) continue;
            if (c.ultima.trim().isEmpty() && !c.pedidoParaMim) continue; // conversa criada e nunca usada
            boolean restrito = restritos.contains(c.outro);
            switch (filtro) {
                case "solicitacoes": if (!c.pedidoParaMim) continue; break;
                case "arquivadas": if (!c.arquivada || c.pedidoParaMim) continue; break;
                case "restritas": if (!restrito || c.pedidoParaMim) continue; break;
                default:
                    if (c.pedidoParaMim || c.arquivada || restrito) continue;
                    if ("naoLidas".equals(filtro) && !c.naoLida()) continue;
                    if (!modoDe(c).equals(modo)) continue;
            }
            if (!termo.isEmpty()) {
                Perfil p = perfil(c.outro);
                if (!semAcento(p.nome).contains(termo) && !semAcento(p.nick).contains(termo)) continue;
            }
            itens.add(c);
        }
        linhas.clear();
        boolean temFixada = !"arquivadas".equals(filtro);
        boolean algumaFixada = false;
        for (Conv c : itens) if (c.fixada) { algumaFixada = true; break; }
        Conv anterior = null;
        for (Conv c : itens) {
            if (temFixada && algumaFixada && anterior == null && c.fixada) linhas.add("Fixadas");
            if (temFixada && algumaFixada && !c.fixada && (anterior == null || anterior.fixada)) linhas.add("Conversas");
            linhas.add(c);
            anterior = c;
            if (c.naoLida()) contar(c);
        }
        // topo
        if (naoLidasTotal > 0) { contador.setText(naoLidasTotal > 99 ? "99+" : String.valueOf(naoLidasTotal)); contador.setVisibility(View.VISIBLE); }
        else contador.setVisibility(View.GONE);
        pintarAbas();
        pintarChips(solicitacoes, arquivadas, arqNaoLidas, restritas);
        // vazio / carregando / erro
        if (!itens.isEmpty()) vazio.setVisibility(View.GONE);
        else {
            vazio.setVisibility(View.VISIBLE);
            if (deuErro && todas.isEmpty()) vazio.setText("Não deu para carregar as conversas agora.\nConfira a internet ou toque no voltar para abrir pelo site.");
            else if (!carregou && demorou) vazio.setText("Sem conexão no momento.\nSuas conversas aparecem assim que a internet voltar.");
            else if (!carregou) vazio.setText("Carregando suas conversas…");
            else if (!termo.isEmpty()) vazio.setText("Nenhuma conversa encontrada.\nTente outro nome.");
            else if ("solicitacoes".equals(filtro)) vazio.setText("Nenhuma solicitação.\nMensagens de quem você não segue chegam aqui.");
            else if ("arquivadas".equals(filtro)) vazio.setText("Nenhuma conversa arquivada.\nSegure uma conversa e toque em Arquivar.");
            else if ("restritas".equals(filtro)) vazio.setText("Nenhuma conversa restrita.");
            else if ("naoLidas".equals(filtro)) vazio.setText("Tudo em dia.\nNenhuma mensagem sem ler.");
            else if ("negocios".equals(modo)) vazio.setText("Nenhuma conversa de negócio ainda.");
            else vazio.setText("Nenhuma conversa ainda.\nToque no + para começar uma.");
        }
        adaptador.notifyDataSetChanged();
    }

    // Abas e filtros só são refeitos quando mudam: a lista se redesenha várias vezes ao abrir (nomes e fotos chegando) e,
    // refeitos com o dedo em cima, o toque se perdia.
    private String abasFeitas = "", chipsFeitos = "";
    private void pintarAbas() {
        String como = temNegocio + "|" + modo;
        if (como.equals(abasFeitas)) return;
        abasFeitas = como;
        abas.removeAllViews();
        if (!temNegocio) { abas.setVisibility(View.GONE); return; }
        abas.setVisibility(View.VISIBLE);
        for (String[] a : new String[][]{{"pessoal", "Pessoal"}, {"negocios", "Negócios"}}) {
            LinearLayout b = new LinearLayout(this);
            b.setOrientation(LinearLayout.VERTICAL);
            b.setGravity(Gravity.CENTER_HORIZONTAL);
            boolean on = a[0].equals(modo);
            TextView t = txt(15, on ? cTexto : cSub, on);
            t.setText(a[1]);
            t.setPadding(0, px(10), 0, px(9));
            b.addView(t);
            View sub = new View(this);
            sub.setBackground(redondo(on ? AZUL : 0, px(2)));
            b.addView(sub, new LinearLayout.LayoutParams(px(48), px(3)));
            b.setOnClickListener(v -> {
                modo = a[0]; filtro = "todas";
                getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("modo", modo).apply();
                pintar(); lista.setSelection(0);
            });
            abas.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        }
    }

    private void pintarChips(int sol, int arq, int arqNl, int res) {
        String como = filtro + "|" + sol + "|" + (arq > 0) + "|" + arqNl + "|" + (res > 0);
        if (como.equals(chipsFeitos)) return;
        chipsFeitos = como;
        chips.removeAllViews();
        chip("naoLidas", "Não lidas", 0);
        if (sol > 0 || "solicitacoes".equals(filtro)) chip("solicitacoes", "Solicitações", sol);
        if (arq > 0 || "arquivadas".equals(filtro)) chip("arquivadas", "Arquivadas", arqNl);
        if (res > 0 || "restritas".equals(filtro)) chip("restritas", "Restritas", 0);
    }
    private void chip(String id, String nome, int n) {
        boolean on = id.equals(filtro);
        TextView t = txt(13, on ? (escuro ? 0xFF000000 : 0xFFFFFFFF) : cTexto, true);
        t.setText(n > 0 ? nome + "  " + (n > 99 ? "99+" : n) : nome);
        t.setPadding(px(14), px(8), px(14), px(8));
        GradientDrawable g = redondo(on ? cTexto : 0, px(18));
        if (!on) g.setStroke(px(1), cLinha);
        t.setBackground(g);
        t.setOnClickListener(v -> { filtro = on ? "todas" : id; pintar(); lista.setSelection(0); });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMargins(px(4), 0, px(4), 0);
        chips.addView(t, lp);
    }

    private static String nomeCurto(String nome) {
        String[] p = (nome == null ? "" : nome.trim()).split("\\s+");
        List<String> v = new ArrayList<>();
        for (String x : p) if (!x.isEmpty()) v.add(x);
        if (v.isEmpty()) return "Usuário";
        if (v.size() <= 2) return TextUtils.join(" ", v);
        String ult = v.get(v.size() - 1);
        if (ult.toLowerCase(Locale.ROOT).matches("d[aeo]s?|e|del|van|von|di")) ult = v.get(v.size() - 2);
        if (ult.equals(ult.toLowerCase(Locale.ROOT))) ult = ult.substring(0, 1).toUpperCase(Locale.ROOT) + ult.substring(1);
        return v.get(0) + " " + ult;
    }
    private static String quando(long t) {
        if (t <= 0) return "";
        Calendar c = Calendar.getInstance(), h = Calendar.getInstance();
        c.setTimeInMillis(t);
        boolean mesmoDia = c.get(Calendar.YEAR) == h.get(Calendar.YEAR) && c.get(Calendar.DAY_OF_YEAR) == h.get(Calendar.DAY_OF_YEAR);
        if (mesmoDia) return String.format(Locale.ROOT, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE));
        h.add(Calendar.DAY_OF_YEAR, -1);
        if (c.get(Calendar.YEAR) == h.get(Calendar.YEAR) && c.get(Calendar.DAY_OF_YEAR) == h.get(Calendar.DAY_OF_YEAR)) return "Ontem";
        if (System.currentTimeMillis() - t < 6L * 86400000L) {
            String[] d = {"dom", "seg", "ter", "qua", "qui", "sex", "sáb"};
            return d[c.get(Calendar.DAY_OF_WEEK) - 1];
        }
        return String.format(Locale.ROOT, "%02d/%02d/%02d", c.get(Calendar.DAY_OF_MONTH), c.get(Calendar.MONTH) + 1, c.get(Calendar.YEAR) % 100);
    }
    // Prévia: as mesmas marcas do site (📍 local, 🎥 vídeo, 📞 ligação...) saem do começo do texto.
    private static String previa(String t) {
        String s = (t == null ? "" : t).replaceAll("[\\u200B-\\u200F\\u202A-\\u202E\\u2066-\\u2069]", "").replaceAll("\\s+", " ").trim();
        if (s.isEmpty()) return "Nova conversa";
        s = s.replaceFirst("^(📍|🏠|🎥|📞|⚡|💬|📷|🎤)\\s*", "");
        return s.length() > 160 ? s.substring(0, 160) : s;
    }

    private final class Adaptador extends BaseAdapter {
        @Override public int getCount() { return linhas.size(); }
        @Override public Object getItem(int i) { return linhas.get(i); }
        @Override public long getItemId(int i) { return i; }
        @Override public int getViewTypeCount() { return 2; }
        @Override public int getItemViewType(int i) { return linhas.get(i) instanceof String ? 1 : 0; }
        @Override public boolean isEnabled(int i) { return linhas.get(i) instanceof Conv; }

        @Override
        public View getView(int i, View v, ViewGroup pai) {
            Object o = linhas.get(i);
            if (o instanceof String) {
                TextView t = v instanceof TextView ? (TextView) v : txt(13, cSub, true);
                t.setText((String) o);
                t.setPadding(px(18), px(14), px(18), px(6));
                return t;
            }
            Linha l = v != null && v.getTag() instanceof Linha ? (Linha) v.getTag() : new Linha();
            l.mostrar((Conv) o);
            return l.raiz;
        }
    }

    private final class Linha {
        final LinearLayout raiz = new LinearLayout(ConversasActivity.this);
        final ImageView foto = new ImageView(ConversasActivity.this);
        final TextView nome = txt(16, cTexto, false), tipo = txt(13, cSub, false), hora = txt(12, cSub, false),
            prev = txt(14, cSub, false), badge = txt(12, 0xFFFFFFFF, true);
        final ImageView selo, pin, mudo, check;
        Linha() {
            raiz.setTag(this);
            raiz.setGravity(Gravity.CENTER_VERTICAL);
            raiz.setPadding(px(14), px(9), px(14), px(9));
            raiz.setMinimumHeight(px(72));
            raiz.addView(foto, new LinearLayout.LayoutParams(px(52), px(52)));
            LinearLayout meio = new LinearLayout(ConversasActivity.this);
            meio.setOrientation(LinearLayout.VERTICAL);
            meio.setPadding(px(12), 0, 0, 0);
            // Linha 1: a hora é medida primeiro (fica sempre à vista); o nome encolhe com "…" antes dos ícones e do tipo.
            android.widget.RelativeLayout l1 = new android.widget.RelativeLayout(ConversasActivity.this);
            hora.setPadding(px(8), 0, 0, 0);
            hora.setId(View.generateViewId());
            android.widget.RelativeLayout.LayoutParams lh = new android.widget.RelativeLayout.LayoutParams(-2, -2);
            lh.addRule(android.widget.RelativeLayout.ALIGN_PARENT_END); lh.addRule(android.widget.RelativeLayout.CENTER_VERTICAL);
            l1.addView(hora, lh);
            LinearLayout grupo = new LinearLayout(ConversasActivity.this);
            grupo.setGravity(Gravity.CENTER_VERTICAL);
            nome.setSingleLine(true); nome.setEllipsize(TextUtils.TruncateAt.END);
            grupo.addView(nome, new LinearLayout.LayoutParams(-2, -2, 1));
            selo = icone("selo", AZUL, 16); ((LinearLayout.LayoutParams) selo.getLayoutParams()).leftMargin = px(3);
            pin = icone("pin", cSub, 14); ((LinearLayout.LayoutParams) pin.getLayoutParams()).leftMargin = px(4);
            mudo = icone("mudo", cSub, 14); ((LinearLayout.LayoutParams) mudo.getLayoutParams()).leftMargin = px(4);
            grupo.addView(selo); grupo.addView(pin); grupo.addView(mudo);
            tipo.setSingleLine(true); tipo.setPadding(px(5), 0, 0, 0);
            grupo.addView(tipo, new LinearLayout.LayoutParams(-2, -2, 0));
            android.widget.RelativeLayout.LayoutParams lg = new android.widget.RelativeLayout.LayoutParams(-2, -2);
            lg.addRule(android.widget.RelativeLayout.START_OF, hora.getId()); lg.addRule(android.widget.RelativeLayout.ALIGN_PARENT_START);
            lg.addRule(android.widget.RelativeLayout.CENTER_VERTICAL);
            l1.addView(grupo, lg);
            LinearLayout l2 = new LinearLayout(ConversasActivity.this);
            l2.setGravity(Gravity.CENTER_VERTICAL);
            l2.setPadding(0, px(5), 0, 0);
            check = icone("check2", cSub, 16); ((LinearLayout.LayoutParams) check.getLayoutParams()).rightMargin = px(3);
            l2.addView(check);
            prev.setSingleLine(true); prev.setEllipsize(TextUtils.TruncateAt.END);
            l2.addView(prev, new LinearLayout.LayoutParams(0, -2, 1));
            badge.setGravity(Gravity.CENTER);
            badge.setMinWidth(px(20));
            badge.setPadding(px(6), px(2), px(6), px(2));
            badge.setBackground(redondo(AZUL, px(10)));
            LinearLayout.LayoutParams lb = new LinearLayout.LayoutParams(-2, px(20)); lb.leftMargin = px(8);
            l2.addView(badge, lb);
            meio.addView(l1, new LinearLayout.LayoutParams(-1, -2));
            meio.addView(l2, new LinearLayout.LayoutParams(-1, -2));
            raiz.addView(meio, new LinearLayout.LayoutParams(0, -2, 1));
            // Toque com o realce do Android (ripple), como nas listas do sistema.
            TypedValue tv = new TypedValue();
            if (getTheme().resolveAttribute(android.R.attr.selectableItemBackground, tv, true)) raiz.setForeground(getDrawable(tv.resourceId));
        }

        void mostrar(Conv c) {
            Perfil p = perfil(c.outro);
            if (System.currentTimeMillis() - p.lidoServidorEm > 10 * 60000L && PERFIS.get(c.outro) == p) renovarPerfil(c.outro, p);
            String nm = p.nome.isEmpty() ? (p.existe ? " " : "Conta excluída") : nomeCurto(p.nome);
            nome.setText(nm);
            raiz.setContentDescription(nm + (c.naoLida() ? ", não lida" : ""));
            FotosLista.pintar(ConversasActivity.this, foto, p.foto, p.nome);
            boolean nl = c.naoLida();
            nome.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            selo.setVisibility(p.verificado ? View.VISIBLE : View.GONE);
            pin.setVisibility(c.fixada ? View.VISIBLE : View.GONE);
            mudo.setVisibility(c.silenciada ? View.VISIBLE : View.GONE);
            if (!"pessoal".equals(c.tipo)) { tipo.setText("· " + NOME_TIPO.get(c.tipo)); tipo.setTextColor(COR_TIPO.get(c.tipo)); }
            else tipo.setText("");
            hora.setText(quando(c.atualizado));
            hora.setTextColor(nl ? AZUL : cSub);
            raiz.setBackgroundColor(nl ? cRealce : 0);
            // Prévia: digitando, ✓/✓✓ da minha última e o texto.
            boolean digita = c.digitando > 0 && Math.abs(System.currentTimeMillis() - c.digitando) < 6000;
            if (digita) H.postDelayed(ConversasActivity.this::pintarDepois, 6200);
            boolean minha = uid.equals(c.remetente) && !c.ultima.isEmpty() && !digita;
            if (minha) {
                boolean lida = confirmacaoLeitura && c.lidoOutro >= c.atualizado;
                boolean entregue = lida || c.entregueOutro >= c.atualizado || c.vistoOutro >= c.atualizado;
                check.setImageDrawable(new IconeDesenhado(c.saindo ? "relogio" : entregue ? "check2" : "check", lida ? cLida : cSub));
                check.setContentDescription(c.saindo ? "Enviando" : lida ? "Lida" : entregue ? "Entregue" : "Enviada");
                check.setVisibility(View.VISIBLE);
            } else check.setVisibility(View.GONE);
            String pv = digita ? "digitando…" : c.pedidoParaMim ? "Quer conversar com você" : previa(c.ultima);
            prev.setText(pv);
            prev.setTextColor(digita ? AZUL : perdida(pv) ? 0xFFF4212E : nl ? cTexto : cSub);
            prev.setTypeface(null, "Nova conversa".equals(pv) || "Mensagem apagada".equals(pv) ? Typeface.ITALIC : Typeface.NORMAL);
            if (nl) {
                long[] k = CONTAGENS.get(c.id);
                long n = k != null && k[0] == c.atualizado ? k[1] : 0;
                badge.setText(n > 0 ? (n > 99 ? "99+" : String.valueOf(n)) : "");
                badge.setMinWidth(px(n > 0 ? 20 : 12));
                badge.getLayoutParams().height = px(n > 0 ? 20 : 12);
                badge.setVisibility(View.VISIBLE);
            } else badge.setVisibility(View.GONE);
        }
    }
    private static boolean perdida(String s) { return s.matches("(?i).*(perdida|não atendeu).*"); }

    // ---------- ações ----------
    private void abrirConversa(Conv c) {
        if (c == null || !c.id.matches("[A-Za-z0-9_-]{1,160}")) return;
        abrirNoSite("{\"conversa\":\"" + c.id + "\"}", "mensagens.html?conversa=" + c.id + "&nativa=1");
    }
    /** Leva para o site (a conversa, a nova conversa...) e sai da lista. */
    private void abrirNoSite(String json, String reserva) {
        fechouPorConversa = true;
        MainActivity.abrirNoMensagens(this, json, reserva);
        finish();
    }

    private void opcoes(Conv c) {
        List<String> nomes = new ArrayList<>();
        List<Runnable> acoes = new ArrayList<>();
        if (!c.arquivada) { nomes.add(c.fixada ? "Desafixar" : "Fixar no topo"); acoes.add(() -> marcar(c, "fixadaPara", c.fixada ? null : Boolean.TRUE, c.fixada ? "Conversa desafixada" : "Conversa fixada no topo")); }
        nomes.add(c.silenciada ? "Reativar avisos" : "Silenciar avisos");
        acoes.add(() -> marcar(c, "silenciadaPara", c.silenciada ? null : Boolean.TRUE, c.silenciada ? "Avisos reativados" : "Avisos silenciados para esta conversa"));
        if (!c.pedidoParaMim) {
            nomes.add(c.arquivada ? "Desarquivar" : "Arquivar");
            acoes.add(() -> marcar(c, "arquivadaPara", c.arquivada ? null : FieldValue.serverTimestamp(), c.arquivada ? "Conversa desarquivada" : "Conversa arquivada"));
        }
        nomes.add("Apagar conversa (só para mim)");
        acoes.add(() -> confirmarApagar(c));
        String nm = nomeCurto(perfil(c.outro).nome);
        new AlertDialog.Builder(this, escuro ? android.R.style.Theme_DeviceDefault_Dialog_Alert : android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
            .setTitle(nm)
            .setItems(nomes.toArray(new String[0]), (d, i) -> acoes.get(i).run())
            .show();
    }
    private void confirmarApagar(Conv c) {
        new AlertDialog.Builder(this, escuro ? android.R.style.Theme_DeviceDefault_Dialog_Alert : android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
            .setTitle("Apagar esta conversa?")
            .setMessage("Ela some só para você. Se chegar mensagem nova, a conversa volta.")
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Apagar", (d, i) -> {
                Map<String, Object> m = new HashMap<>();
                m.put("ocultaPara", Collections.singletonMap(uid, FieldValue.serverTimestamp()));
                m.put("arquivadaPara", Collections.singletonMap(uid, null));
                gravar(c, m, "Conversa apagada");
            }).show();
    }
    private void marcar(Conv c, String campo, Object valor, String ok) {
        Map<String, Object> m = new HashMap<>();
        m.put(campo, Collections.singletonMap(uid, valor));
        gravar(c, m, ok);
    }
    // As mesmas gravações do site (setDoc com merge). Sem internet a gravação fica na fila do Firestore e a lista já muda.
    private void gravar(Conv c, Map<String, Object> m, String ok) {
        db.collection("conversas").document(c.id).set(m, SetOptions.merge())
            .addOnFailureListener(e -> aviso("Não foi possível alterar agora."));
        aviso(ok);
    }
    private void aviso(String t) { android.widget.Toast.makeText(this, t, android.widget.Toast.LENGTH_SHORT).show(); }
}
