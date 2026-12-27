package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.text.Editable;
import android.text.InputFilter;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.LruCache;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.LinearSmoothScroller;
import androidx.recyclerview.widget.RecyclerView;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * A conversa desenhada pelo app (23/12/2026). Quem lê, envia e confere é a página (conversa-nativa.js); aqui fica o que se vê e se toca:
 * rolagem, balões, teclado, resposta, gravação e pesquisa. Abre com a última cópia guardada no celular, sem esperar a página.
 */
final class MsgConversa extends FrameLayout implements MsgLinha.Acoes {
    interface Saida { boolean ligar(String conv, boolean video); void seguro(boolean sim); void pagina(JSONObject o); void voltar(); void aviso(String t); void abrir(String url); void baixar(String url); }
    private static final class Item { String id, tipo, txt; JSONObject o; Item(String id, String tipo, JSONObject o) { this.id = id; this.tipo = tipo; this.o = o; } String txt() { if (txt == null) txt = o == null ? "" : o.toString(); return txt; } }

    private final Activity a; private final MsgVisual v; private final Saida s;
    private String conv = ""; private JSONObject topo = new JSONObject(); private boolean veio, topoVeio;
    private final Map<String, JSONObject> dados = new HashMap<>(); private List<String> ordem = new ArrayList<>(); private List<Item> itens = new ArrayList<>(); private final List<JSONObject> minhas = new ArrayList<>(); // saindo: ainda não voltaram da página
    private final Map<String, Float> proporcoes = new HashMap<>(); private final LruCache<String, String> arquivos = new LruCache<String, String>(8 << 20) { @Override protected int sizeOf(String k, String d) { return d.length() * 2; } }; private final Map<String, List<MsgAudio.Dado>> pedidos = new HashMap<>();

    private final ImageView foto, bVideo, bLigar, descer; private final TextView nome, status, tipoN, atendT, fixT, diaSolto, novasN; private final ImageView selo; private final LinearLayout cab, atend, fix, rodape; private final RecyclerView lista; private final LinearLayoutManager lm; private final Adaptador ad = new Adaptador(); private final Papel papel; private final TextView vazio;
    // campo
    final EditText campo; private final LinearLayout extras, compor, caixa; private final ImageView enviar, bEmoji; final MsgEmojis painel; private final MsgGravacao grava; private boolean mudando; private String naPagina = ""; private final Runnable mandaTexto = this::mandarTexto;
    // pesquisa
    private final LinearLayout busca; private final EditText buscaT; private final TextView buscaN; private final List<String> achados = new ArrayList<>(); private int achado = -1, procurando; private String termo = "";
    private final java.util.Set<String> medidos = new java.util.HashSet<>();
    private boolean grudado = true, pedindoAntigas; private int novas; private String rolarAte = "", chaveRodape = "";

    MsgConversa(Activity a, MsgVisual v, Saida s) {
        super(a); this.a = a; this.v = v; this.s = s; setClickable(true); papel = new Papel(); setBackground(papel);
        LinearLayout col = v.coluna(); addView(col, new LayoutParams(-1, -1));
        // cabeçalho
        FrameLayout alto = new FrameLayout(a); alto.setBackgroundColor(v.escuro ? 0xFF000000 : 0xFFFFFFFF);
        cab = v.fila(Gravity.CENTER_VERTICAL); cab.setPadding(v.px(2), 0, v.px(4), 0);
        cab.addView(v.botao("voltar", "Voltar para conversas", v.texto, 44, 24, x -> s.voltar()));
        LinearLayout quem = v.fila(Gravity.CENTER_VERTICAL); quem.setBackground(v.tocavel(null, 10)); quem.setPadding(v.px(2), v.px(4), v.px(4), v.px(4));
        foto = new ImageView(a); quem.addView(foto, MsgVisual.lp(v.px(40), v.px(40)));
        LinearLayout tx = v.coluna(); LinearLayout l1 = v.fila(Gravity.CENTER_VERTICAL); nome = v.umaLinha(v.txt(16.5f, v.texto, true)); selo = v.icone("selo", MsgVisual.AZUL, 16); l1.addView(nome, MsgVisual.lp(-2, -2, 0)); LinearLayout.LayoutParams ls = MsgVisual.lp(v.px(16), v.px(16)); ls.leftMargin = v.px(5); l1.addView(selo, ls);
        LinearLayout l2 = v.fila(Gravity.CENTER_VERTICAL); tipoN = v.umaLinha(v.txt(12, v.sub, true)); status = v.umaLinha(v.txt(12.5f, v.sub, false)); l2.addView(tipoN); l2.addView(status, MsgVisual.lp(0, -2, 1)); tx.addView(l1); tx.addView(l2, v.lpm(-1, -2, 0, 2, 0, 0)); quem.addView(tx, v.lpm(-1, -2, 10, 0, 0, 0));
        nome.setMaxWidth(a.getResources().getDisplayMetrics().widthPixels - v.px(44 + 40 + 40 * 2 + 36 + 43));
        quem.setContentDescription("Ver perfil"); quem.setOnClickListener(x -> manda("perfil")); quem.setOnLongClickListener(x -> { manda("previa"); return true; });
        cab.addView(quem, MsgVisual.lp(0, -1, 1));
        bVideo = v.botao("videochamada", "Chamada de vídeo", v.texto, 40, 23, x -> ligar(true)); bLigar = v.botao("telefone", "Ligar", v.texto, 40, 22, x -> ligar(false)); cab.addView(bVideo); cab.addView(bLigar);
        cab.addView(v.botao("mais", "Mais opções", v.texto, 36, 22, x -> manda("opcoes")));
        alto.addView(cab, new LayoutParams(-1, v.px(58)));
        busca = v.fila(Gravity.CENTER_VERTICAL); busca.setPadding(v.px(2), 0, v.px(4), 0); busca.setBackgroundColor(v.escuro ? 0xFF000000 : 0xFFFFFFFF); busca.setClickable(true); busca.setVisibility(GONE);
        busca.addView(v.botao("voltar", "Fechar pesquisa", v.texto, 44, 24, x -> fecharBusca())); buscaT = new EditText(a); vestir(buscaT, "Pesquisar mensagens", 16); buscaT.setSingleLine(true); buscaT.setImeOptions(EditorInfo.IME_ACTION_SEARCH | EditorInfo.IME_FLAG_NO_EXTRACT_UI); buscaT.setOnEditorActionListener((x, i, e) -> { passo(-1); return true; });
        busca.addView(buscaT, MsgVisual.lp(0, -1, 1)); buscaN = v.txt(12.5f, v.sub, true); busca.addView(buscaN); busca.addView(v.botao("seta-cima", "Anterior", v.texto, 42, 22, x -> passo(-1))); busca.addView(v.botao("seta-baixo", "Próxima", v.texto, 42, 22, x -> passo(1)));
        buscaT.addTextChangedListener(new Mudou() { @Override public void afterTextChanged(Editable e) { termo = MsgTextos.semAcento(e.toString().trim()); procurar(true); } });
        alto.addView(busca, new LayoutParams(-1, v.px(58))); View fio = new View(a); fio.setBackgroundColor(v.linha); alto.addView(fio, new LayoutParams(-1, Math.max(1, v.px(1) / 2), Gravity.BOTTOM));
        col.addView(alto, MsgVisual.lp(-1, v.px(58)));
        // fixada
        fix = v.fila(Gravity.CENTER_VERTICAL); fix.setBackground(v.tocavel(new android.graphics.drawable.ColorDrawable(v.escuro ? 0xFF0E0F10 : 0xFFFFFFFF), 0)); fix.setPadding(v.px(14), v.px(6), v.px(4), v.px(6)); fix.addView(v.icone("pin", v.sub, 18));
        LinearLayout fx = v.coluna(); TextView f1 = v.txt(11.5f, v.sub, false); f1.setText("Mensagem fixada"); fx.addView(f1); fixT = v.umaLinha(v.txt(13.5f, v.texto, false)); fx.addView(fixT); fix.addView(fx, v.lpm(0, -2, 10, 0, 6, 0)); ((LinearLayout.LayoutParams) fx.getLayoutParams()).weight = 1; fix.addView(v.botao("fechar", "Desafixar", v.sub, 38, 17, x -> manda("desafixar"))); fix.setOnClickListener(x -> manda("fixada")); col.addView(fix, MsgVisual.lp(-1, -2));
        // mensagens
        FrameLayout meio = new FrameLayout(a); lista = new RecyclerView(a); lm = new LinearLayoutManager(a); lm.setStackFromEnd(true); lista.setLayoutManager(lm); lista.setAdapter(ad); lista.setItemAnimator(null); lista.setClipToPadding(false); lista.setPadding(0, v.px(8), 0, v.px(8)); lista.setOverScrollMode(OVER_SCROLL_NEVER); lista.setVerticalScrollBarEnabled(false); lista.setItemViewCacheSize(8);
        meio.addView(lista, new LayoutParams(-1, -1));
        vazio = v.txt(14, v.sub, false); vazio.setGravity(Gravity.CENTER); vazio.setPadding(v.px(30), 0, v.px(30), 0); meio.addView(vazio, new LayoutParams(-1, -2, Gravity.CENTER));
        atend = v.fila(Gravity.CENTER_VERTICAL); atend.setGravity(Gravity.CENTER); /* encostada no topo, não solta em cima da conversa (26/12/2026) */ android.graphics.drawable.LayerDrawable ga = new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{new android.graphics.drawable.ColorDrawable(v.escuro ? 0xFF000000 : 0xFFFFFFFF), new android.graphics.drawable.ColorDrawable(v.linha)}); ga.setLayerGravity(1, Gravity.BOTTOM); ga.setLayerHeight(1, Math.max(1, v.px(1) / 2)); atend.setBackground(v.tocavel(ga, 0)); atend.setPadding(v.px(14), v.px(6), v.px(14), v.px(8)); atendT = v.umaLinha(v.txt(12.5f, v.sub, false)); atend.addView(new View(a), MsgVisual.lp(v.px(8), v.px(8))); atend.addView(atendT, v.lpm(-2, -2, 7, 0, 0, 0)); atend.setOnClickListener(x -> manda("atendimento")); col.addView(atend, col.indexOfChild(fix), MsgVisual.lp(-1, -2));
        diaSolto = v.txt(12.5f, v.sub, true); diaSolto.setPadding(v.px(14), v.px(5), v.px(14), v.px(5)); diaSolto.setBackground(MsgLinha.chip(v)); diaSolto.setAlpha(0); diaSolto.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); meio.addView(diaSolto, new LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL));
        FrameLayout df = new FrameLayout(a); descer = v.botao("seta-baixo", "Ir para a última mensagem", v.texto, 42, 22, x -> { irFim(true); }); GradientDrawable gd = v.forma(v.escuro ? 0xFF16181A : 0xFFFFFFFF, 21); gd.setStroke(v.px(1), v.linha); descer.setBackground(v.tocavel(gd, 21)); LayoutParams ld = new LayoutParams(v.px(42), v.px(42), Gravity.BOTTOM); df.addView(descer, ld); novasN = v.numero(20); df.addView(novasN, new LayoutParams(-2, v.px(20), Gravity.TOP | Gravity.CENTER_HORIZONTAL)); LayoutParams lf = new LayoutParams(v.px(42), v.px(52), Gravity.BOTTOM | Gravity.END); lf.setMargins(0, 0, v.px(12), v.px(12)); meio.addView(df, lf); df.setVisibility(GONE); descer.setTag(df);
        col.addView(meio, MsgVisual.lp(-1, 0, 1));
        // rodapé
        rodape = v.coluna(); rodape.setBackgroundColor(v.escuro ? 0xFF000000 : 0xFFFFFFFF); rodape.setPadding(v.px(8), v.px(7), v.px(8), v.px(7)); extras = v.coluna(); rodape.addView(extras, MsgVisual.lp(-1, -2));
        compor = v.fila(Gravity.BOTTOM); compor.setClipChildren(false); rodape.setClipChildren(false); rodape.setClipToPadding(false); col.setClipChildren(false);
        caixa = v.fila(Gravity.BOTTOM); GradientDrawable gc = v.forma(v.escuro ? 0xFF16181A : 0xFFFFFFFF, 23); gc.setStroke(v.px(1), v.linha); caixa.setBackground(gc); caixa.setPadding(v.px(3), 0, v.px(4), 0);
        caixa.addView(bEmoji = v.botao("emoji", "Emojis e figurinhas", v.sub, 44, 23, x -> emojis()));
        campo = new EditText(a); vestir(campo, "Mensagem", 16); campo.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_AUTO_CORRECT); campo.setMaxLines(6); campo.setMinHeight(v.px(46)); campo.setPadding(v.px(2), v.px(11), v.px(2), v.px(11)); campo.setFilters(new InputFilter[]{new InputFilter.LengthFilter(4000)}); campo.setContentDescription(null);
        campo.addTextChangedListener(new Mudou() { @Override public void afterTextChanged(Editable e) { pintarEnviar(); if (mudando) return; if (!veio) escreveu = true; removeCallbacks(mandaTexto); postDelayed(mandaTexto, 180); } });
        campo.setOnKeyListener((x, k, e) -> { if (k == KeyEvent.KEYCODE_ENTER && e.getAction() == KeyEvent.ACTION_DOWN && !e.isShiftPressed() && topo.optInt("enter") == 1 && (e.getFlags() & KeyEvent.FLAG_SOFT_KEYBOARD) == 0) { enviar(); return true; } return false; });
        caixa.addView(campo, MsgVisual.lp(0, -2, 1)); caixa.addView(v.botao("clipe", "Anexar", v.sub, 44, 23, x -> { recolher(); mandarTexto(); manda("anexar"); }));
        compor.addView(caixa, MsgVisual.lp(0, -2, 1)); enviar = new ImageView(a); enviar.setPadding(v.px(12), v.px(12), v.px(12), v.px(12)); LinearLayout.LayoutParams le = MsgVisual.lp(v.px(46), v.px(46)); le.leftMargin = v.px(6); compor.addView(enviar, le);
        rodape.addView(compor, MsgVisual.lp(-1, -2)); col.addView(rodape, MsgVisual.lp(-1, -2));
        painel = new MsgEmojis(a, v, campo, this::recolher, new MsgEmojis.Saida() {
            @Override public void manda(String acao, Object... kv) { MsgConversa.this.manda(acao, kv); }
            @Override public void mudou(boolean aberto) { bEmoji.setImageDrawable(aberto ? androidx.core.content.ContextCompat.getDrawable(a, R.drawable.ic_teclado).mutate() : new IconeMsg("emoji", v.sub)); if (aberto) bEmoji.getDrawable().setTint(v.sub); bEmoji.setContentDescription(aberto ? "Teclado" : "Emojis e figurinhas"); if (grudado) lista.post(() -> irFim(false)); }
        }); col.addView(painel, MsgVisual.lp(-1, 0));
        campo.setOnClickListener(x -> painel.fechar()); campo.setOnFocusChangeListener((x, tem) -> { if (tem) painel.fechar(); });
        grava = new MsgGravacao(this, v, compor, caixa, enviar, p -> manda("gravar", "v", p), this::podeGravar, this::enviar);
        pintarEnviar();
        lista.addOnScrollListener(new RecyclerView.OnScrollListener() {
            @Override public void onScrollStateChanged(RecyclerView r, int st) { if (st == RecyclerView.SCROLL_STATE_DRAGGING) mexeu = true; if (st == RecyclerView.SCROLL_STATE_IDLE) { removeCallbacks(someDia); postDelayed(someDia, 1100); mexeu = false; } }
            @Override public void onScrolled(RecyclerView r, int x, int y) { rolou(y); }
        });
        lista.addOnLayoutChangeListener((x, l, t, r, b, ol, ot, or, ob) -> { if (b - t != ob - ot && grudado) lista.post(() -> irFim(false)); if (r - l != or - ol && or - ol > 0) lista.setAdapter(ad); });
    }
    private boolean mexeu; private final Runnable someDia = () -> diaSoltoSai();
    private void diaSoltoSai() { diaSolto.animate().alpha(0).setDuration(160); }
    private abstract static class Mudou implements TextWatcher { public void beforeTextChanged(CharSequence s, int x, int b, int c) {} public void onTextChanged(CharSequence s, int x, int b, int c) {} }
    private void vestir(EditText e, String dica, float sp) { e.setHint(dica); e.setHintTextColor(v.sub); e.setTextColor(v.texto); e.setTextSize(TypedValue.COMPLEX_UNIT_DIP, sp); e.setBackground(null); e.setPadding(v.px(6), 0, v.px(4), 0); e.setIncludeFontPadding(false); e.setGravity(Gravity.CENTER_VERTICAL); }

    // O painel de emojis fica do tamanho do teclado, que encolhe a tela quando abre.
    @Override protected void onSizeChanged(int w, int h0, int ow, int oh) { super.onSizeChanged(w, h0, ow, oh); if (w == ow && oh - h0 > v.px(140)) { painel.teclado(oh - h0); if (campo.hasFocus()) post(painel::fechar); } }
    private void emojis() { if (painel.aberto()) { painel.fechar(); campo.requestFocus(); teclado(campo); } else painel.abrir(); }
    private void ligar(boolean video) { recolher(); if (!s.ligar(conv, video)) manda("ligar", "modo", video ? "video" : "audio"); }

    // ---------- de/para a página ----------
    private void manda(String acao, Object... kv) { JSONObject o = new JSONObject(); try { o.put("acao", acao).put("conv", conv); for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception ignored) {} s.pagina(o); }
    String conversa() { return conv; }
    /** Abre na hora com a cópia do celular; a página completa em seguida. */
    void abrir(String id, String n, String f, boolean verificado) {
        if (id.equals(conv)) return;
        semPagina(); guardar(); fecharBusca(); painel.fechar(); progresso.clear(); MsgAudio.Toca.parar(a); grava.sumir(); conv = id; veio = topoVeio = false; dados.clear(); medidos.clear(); ordem = new ArrayList<>(); minhas.clear(); pedidos.clear(); novas = 0; grudado = true; rolarAte = ""; pedindoAntigas = false; naPagina = ""; chaveRodape = "";
        escreveu = false; JSONObject t = new JSONObject(); Copia g = COPIAS.get(id); if (g == null) g = ler(a, id);
        if (g != null) { for (JSONObject o : g.itens) { String k = o.optString("id"); dados.put(k, o); ordem.add(k); } try { t = new JSONObject(g.topo); } catch (Exception ignored) {} }
        try { if (n != null && !n.isEmpty()) { t.put("nome", n).put("foto", f == null ? "" : f).put("selo", verificado ? 1 : 0); } t.put("st", "").put("sc", "").put("mais", 0).put("aviso", ""); if (!t.has("rod")) t.put("rod", new JSONObject().put("campo", 1)); else { JSONObject r = t.getJSONObject("rod"); for (String k : new String[]{"resp", "cartao", "anexo", "cor"}) r.remove(k); } } catch (Exception ignored) {}
        topo = t; String q = volta.remove(id); por(q == null ? "" : q); escreveu = q != null; recolher(); refazer(); pintarTopo(); lista.scrollToPosition(Math.max(0, itens.size() - 1)); lista.post(() -> irFim(false));
    }
    // As últimas conversas ficam prontas na memória: ler e abrir o arquivo no toque segurava a tela na hora de entrar (25/12/2026).
    private static final class Copia { String topo = "{}"; final List<JSONObject> itens = new ArrayList<>(); }
    private static final LruCache<String, Copia> COPIAS = new LruCache<>(24); private static volatile int geracao; private static final java.util.Set<String> TENTADAS = java.util.Collections.synchronizedSet(new java.util.HashSet<>());
    private static final java.util.concurrent.ExecutorService DISCO = java.util.concurrent.Executors.newSingleThreadExecutor();
    private static File arquivo(Context c, String id) { return new File(new File(c.getCacheDir(), "msgs-conversas"), FotosLista.chave(id)); }
    private static Copia ler(Context c, String id) {
        try {
            JSONObject g = new JSONObject(new String(Files.readAllBytes(arquivo(c, id).toPath()), StandardCharsets.UTF_8)); JSONArray l = g.optJSONArray("itens"); Copia r = new Copia();
            for (int i = 0; l != null && i < l.length(); i++) r.itens.add(limpo(l.getJSONObject(i)));
            JSONObject t = g.optJSONObject("topo"); if (t != null) r.topo = t.toString(); return r;
        } catch (Exception e) { return null; }
    }
    private static JSONObject limpo(JSONObject o) { o.remove("st"); o.remove("vi"); return o; }
    /** Com a lista à mostra: as primeiras conversas já ficam prontas para o toque. */
    static void adiantar(Context c0, List<String> ids) {
        Context c = c0.getApplicationContext(); int g = geracao;
        for (String id : ids) if (COPIAS.get(id) == null && TENTADAS.add(id)) DISCO.execute(() -> { if (g != geracao || COPIAS.get(id) != null) return; Copia r = ler(c, id); if (r != null && g == geracao) COPIAS.put(id, r); });
    }
    static void esquecer() { geracao++; TENTADAS.clear(); COPIAS.evictAll(); }
    private int guardou; private final List<String> esperando = new ArrayList<>(); private final Map<String, String> volta = new HashMap<>(); private boolean escreveu; // enviadas (ou escritas) antes de a página abrir esta conversa
    private final Runnable guarda = this::guardar;
    void guardar() {
        removeCallbacks(guarda); if (conv.isEmpty() || !veio) return;
        // Os textos saem aqui (os objetos continuam em uso na tela); o resto vai por fora. Nada mudou desde a última vez = nada a fazer.
        List<String> tx = new ArrayList<>(); int n = itens.size(); for (int i = Math.max(0, n - 60); i < n; i++) { Item x = itens.get(i); if (x.o != null && x.o.optInt("pe") == 0) tx.add(x.o.toString()); }
        String tt = topo.toString(), id = conv; int marca = (tx.hashCode() * 31 + tt.hashCode()) * 31 + id.hashCode(); if (marca == guardou) return; guardou = marca; int g = geracao; Context c = a.getApplicationContext();
        DISCO.execute(() -> { try {
            Copia r = new Copia(); r.topo = tt; for (String x : tx) r.itens.add(limpo(new JSONObject(x))); if (g != geracao) return; COPIAS.put(id, r);
            byte[] b = ("{\"topo\":" + tt + ",\"itens\":[" + String.join(",", tx) + "]}").getBytes(StandardCharsets.UTF_8); File f = arquivo(c, id);
            f.getParentFile().mkdirs(); File t = new File(f.getPath() + ".tmp"); try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); } t.renameTo(f);
            File[] fs = f.getParentFile().listFiles(); if (fs != null && fs.length > 40) { File velho = fs[0]; for (File x : fs) if (x.lastModified() < velho.lastModified()) velho = x; velho.delete(); }
            if (g != geracao) f.delete(); // saiu da conta no meio
        } catch (Exception ignored) {} });
    }
    void receberEmojis(JSONObject o) { painel.receber(o); }
    /** O que a página mandou. */
    void receber(JSONObject o) {
        if (o.has("id") && (o.has("topo") || o.has("ordem") || o.has("itens"))) { if (!conv.equals(o.optString("id"))) return; retrato(o); return; }
        if (o.has("prog")) { progresso.put(o.optString("prog"), o.optInt("p") / 100f); for (int i = 0; i < lista.getChildCount(); i++) if (lista.getChildAt(i) instanceof MsgLinha) ((MsgLinha) lista.getChildAt(i)).progresso(); return; }
        if (o.has("grav")) { grava.por(o.optJSONObject("grav")); return; }
        if (o.has("rolar")) { irPara(o.optString("rolar")); return; }
        if (o.has("focar")) { campo.requestFocus(); teclado(campo); return; }
        if (o.has("buscar")) { abrirBusca(); return; }
        if (o.has("foto")) { JSONObject m = dados.get(o.optString("foto")); if (m != null) midia(m); return; }
        if (o.has("papel")) { papel.foto(o.optString("papel"), (float) o.optDouble("veu", .55)); return; }
        if (o.has("arq")) { String id = o.optString("arq"), d = o.optString("d"); if (!d.isEmpty()) arquivos.put(id, d); List<MsgAudio.Dado> l = pedidos.remove(id); if (l != null) for (MsgAudio.Dado x : l) x.ok(d); }
    }
    private void retrato(JSONObject o) {
        JSONArray l = o.optJSONArray("itens"); boolean chegou = false, mudou = false; int quantas = 0; String ultima = ordem.isEmpty() ? "" : ordem.get(ordem.size() - 1);
        for (int i = 0; l != null && i < l.length(); i++) {
            JSONObject m = l.optJSONObject(i); if (m == null) continue; String id = m.optString("id"); JSONObject tem = dados.get(id); boolean nova = tem == null;
            if (nova) dados.put(id, m); else if (!tem.toString().equals(m.toString())) { dados.put(id, m); mudou = true; }
            if (nova && m.optInt("eu") == 1) for (int j = 0; j < minhas.size(); j++) if (minhas.get(j).optString("t").equals(m.optString("t"))) { minhas.remove(j); chegou = true; break; }
            if (nova && veio && m.optInt("eu") == 0) quantas++;
        }
        JSONArray od = o.optJSONArray("ordem");
        if (od != null) { List<String> n = new ArrayList<>(); for (int i = 0; i < od.length(); i++) n.add(od.optString(i)); if (pedindoAntigas) quantas = 0; else if (n.indexOf(ultima) == n.size() - 1) quantas = 0; ordem = n; pedindoAntigas = false; }
        JSONObject t = o.optJSONObject("topo"); String fixos = topo.optString("cripto") + topo.optInt("mais") + topo.optString("aviso") + topoVeio;
        if (t != null && !veio && escreveu) t.remove("texto"); // já estava escrevendo: vale o que está aqui
        if (t != null) { boolean mudouFonte = t.optDouble("fonte") != topo.optDouble("fonte"); topo = t; topoVeio = true; if (t.has("texto")) { por(t.optString("texto")); t.remove("texto"); if (campo.length() > 0) minhas.clear(); } pintarTopo(); if (mudouFonte) lista.setAdapter(ad); }
        boolean falta = false; for (String id : ordem) if (!dados.containsKey(id)) { falta = true; break; }
        if (falta) { manda("tudo"); return; }
        boolean primeira = !veio; veio = true;
        if (primeira || od != null || mudou || chegou || !fixos.equals(topo.optString("cripto") + topo.optInt("mais") + topo.optString("aviso") + topoVeio)) refazer(); // só o topo mudou (visto, digitando): a lista fica quieta
        if (primeira) { for (String x : esperando) manda("enviar", "t", x); esperando.clear(); if (escreveu) { naPagina = null; mandarTexto(); } escreveu = false; }
        if (grudado || primeira && rolarAte.isEmpty() || chegou) irFim(false); else if (quantas > 0) { novas += quantas; pintarDescer(); }
        if (!rolarAte.isEmpty() && dados.containsKey(rolarAte)) { String r = rolarAte; rolarAte = ""; lista.post(() -> irPara(r)); }
        if (busca.getVisibility() == VISIBLE && od != null) { procurar(false); continuarBusca(); }
        removeCallbacks(guarda); postDelayed(guarda, 1500);
    }
    private void refazer() {
        List<Item> n = new ArrayList<>();
        if (!topo.optString("cripto").isEmpty() && topo.optInt("mais") == 0) n.add(new Item("\u0001cripto", "cripto", null));
        if (topo.optInt("mais") == 1) n.add(new Item("\u0001mais", "mais", null));
        for (String id : ordem) { JSONObject o = dados.get(id); if (o != null) n.add(new Item(id, o.optString("k", "texto"), o)); }
        for (JSONObject o : minhas) n.add(new Item(o.optString("id"), "texto", o));
        final List<Item> v0 = itens; itens = n;
        DiffUtil.calculateDiff(new DiffUtil.Callback() {
            @Override public int getOldListSize() { return v0.size(); } @Override public int getNewListSize() { return n.size(); }
            @Override public boolean areItemsTheSame(int x, int y) { return v0.get(x).id.equals(n.get(y).id); }
            @Override public boolean areContentsTheSame(int x, int y) { Item p = v0.get(x), q = n.get(y); return p.o == q.o && p.tipo.equals(q.tipo) || p.tipo.equals(q.tipo) && p.txt().equals(q.txt()); }
        }, false).dispatchUpdatesTo(ad);
        String av = topo.optString("aviso"); vazio.setText(!av.isEmpty() ? av : ordem.isEmpty() && minhas.isEmpty() ? (topoVeio ? "Nenhuma mensagem ainda. Diga olá!" : "Carregando mensagens…") : ""); vazio.setVisibility(vazio.length() > 0 && ordem.isEmpty() && minhas.isEmpty() ? VISIBLE : GONE);
    }

    private void pintarTopo() {
        if (getVisibility() == VISIBLE) s.seguro(topo.optInt("prot") == 1);
        String n = topo.optString("nome"); nome.setText(n); FotosLista.pintar(a, foto, topo.optString("foto"), n); selo.setVisibility(topo.optInt("selo") == 1 ? VISIBLE : GONE);
        String tp = topo.optString("tp"), st = topo.optString("st"); tipoN.setText(tp.isEmpty() ? "" : st.isEmpty() ? tp : tp + "  ·  "); tipoN.setVisibility(tp.isEmpty() ? GONE : VISIBLE); if (topo.optInt("tc") != 0) tipoN.setTextColor(topo.optInt("tc"));
        String c = topo.optString("sc"); status.setText(st); status.setTextColor(c.contains("online") || c.contains("digitando") ? MsgVisual.VERDE : v.sub); ((View) status.getParent()).setVisibility(st.isEmpty() && tp.isEmpty() ? GONE : VISIBLE);
        int li = topo.optInt("liga") == 1 ? VISIBLE : GONE; bVideo.setVisibility(li); bLigar.setVisibility(li);
        JSONObject at = topo.optJSONObject("at"); atend.setVisibility(at == null ? GONE : VISIBLE); if (at != null) { atendT.setText(at.optString("t")); atend.getChildAt(0).setBackground(v.forma(at.optInt("c") == 0 ? v.sub : at.optInt("c"), 4)); }
        String fx = topo.optString("fix"); fix.setVisibility(fx.isEmpty() ? GONE : VISIBLE); fixT.setText(fx);
        papel.por(topo.optInt("fc", v.escuro ? 0xFF0B1216 : 0xFFE9EEF1), topo.optJSONArray("fg"), topo.optString("fundo")); pintarRodape();
    }
    private boolean podeEscrever() { JSONObject r = topo.optJSONObject("rod"); return r != null && r.optInt("campo") == 1; }
    private void pintarRodape() {
        JSONObject r = topo.optJSONObject("rod"); if (r == null) r = new JSONObject(); String k = r.toString(); compor.setVisibility(podeEscrever() ? VISIBLE : GONE); if (k.equals(chaveRodape)) { pintarEnviar(); return; } chaveRodape = k; extras.removeAllViews();
        JSONObject b = r.optJSONObject("bloq"), p = r.optJSONObject("ped");
        if (b != null) { TextView t = v.txt(14, v.sub, false); t.setText(b.optString("t")); t.setGravity(Gravity.CENTER); t.setPadding(v.px(16), v.px(12), v.px(16), v.px(12)); extras.addView(t, MsgVisual.lp(-1, -2)); if (b.optInt("b") == 1) extras.addView(botao("Desbloquear", 1, x -> manda("desbloquear")), v.lpm(-1, v.px(44), 8, 0, 8, 6)); }
        if (p != null) {
            TextView t = v.txt(15.5f, v.texto, true); t.setText(p.optString("t")); extras.addView(t, v.lpm(-1, -2, 8, 6, 8, 4)); TextView q = v.txt(13, v.sub, false); q.setText(p.optString("s")); q.setLineSpacing(0, 1.15f); extras.addView(q, v.lpm(-1, -2, 8, 0, 8, 10));
            LinearLayout f = v.fila(Gravity.CENTER); f.addView(botao("Bloquear", 2, x -> manda("pedido", "v", "bloquear")), MsgVisual.lp(0, v.px(44), 1)); if (p.optInt("r") == 1) f.addView(botao("Recusar", 0, x -> manda("pedido", "v", "recusar")), v.lpm(0, v.px(44), 8, 0, 0, 0)); f.addView(botao("Aceitar", 1, x -> manda("pedido", "v", "aceitar")), v.lpm(0, v.px(44), 8, 0, 0, 0));
            for (int i = 1; i < f.getChildCount(); i++) ((LinearLayout.LayoutParams) f.getChildAt(i).getLayoutParams()).weight = 1; extras.addView(f, v.lpm(-1, -2, 4, 0, 4, 6));
        }
        if (!r.optString("aviso").isEmpty()) { TextView t = v.txt(12.5f, v.sub, false); t.setText(r.optString("aviso")); t.setLineSpacing(0, 1.12f); extras.addView(t, v.lpm(-1, -2, 8, 0, 8, 7)); }
        JSONObject x = r.optJSONObject("resp"); if (x != null) extras.addView(barra(x, "semResposta", "Cancelar resposta", ""), v.lpm(-1, -2, 0, 0, 0, 7));
        x = r.optJSONObject("cartao"); if (x != null) extras.addView(barra(x, "semCartao", "Não enviar o cartão", "cartao-neg"), v.lpm(-1, -2, 0, 0, 0, 7));
        x = r.optJSONObject("anexo"); if (x != null) extras.addView(barra(x, "semAnexo", "Remover anexo", "clipe"), v.lpm(-1, -2, 0, 0, 0, 7));
        if (r.optInt("cor") > 0) { LinearLayout c = v.fila(Gravity.CENTER_VERTICAL); GradientDrawable g = v.forma(v.painel, 17); g.setStroke(v.px(1), v.linha); c.setBackground(v.tocavel(g, 17)); c.setPadding(v.px(12), 0, v.px(2), 0); c.addView(v.icone("varinha", MsgVisual.AZUL, 17)); TextView t = v.txt(13, v.texto, true); t.setText("Corrigir · " + r.optInt("cor")); c.addView(t, v.lpm(-2, -2, 7, 0, 0, 0)); c.addView(v.botao("fechar", "Dispensar", v.sub, 34, 14, q -> manda("semCorrigir"))); c.setOnClickListener(q -> { mandarTexto(); manda("corrigir"); }); extras.addView(c, v.lpm(-2, v.px(34), 4, 0, 0, 7)); }
        pintarEnviar(); if (grudado) lista.post(() -> irFim(false));
    }
    private TextView botao(String t, int tom, OnClickListener f) { TextView b = v.txt(14.5f, tom == 1 ? 0xFFFFFFFF : tom == 2 ? v.perigo : v.texto, true); b.setText(t); b.setGravity(Gravity.CENTER); GradientDrawable g = v.forma(tom == 1 ? 0xFF0093CC : v.painel, 12); if (tom != 1) g.setStroke(v.px(1), v.linha); b.setBackground(v.tocavel(g, 12)); b.setOnClickListener(f); return b; }
    private View barra(JSONObject o, String tirar, String rotulo, String icone) {
        LinearLayout l = v.fila(Gravity.CENTER_VERTICAL); l.setBackground(v.forma(v.painel, 12)); l.setPadding(0, v.px(6), v.px(2), v.px(6)); View f = new View(a); boolean neutra = icone.isEmpty(); f.setBackground(v.forma(neutra ? v.sub : MsgVisual.AZUL, 2)); l.addView(f, v.lpm(v.px(3), v.px(34), 8, 0, 0, 0));
        String u = o.optString("f"); if (!icone.isEmpty()) { ImageView i = new ImageView(a); i.setBackground(v.forma(v.toque, 8)); i.setClipToOutline(true); int q = v.px(11); if (u.isEmpty()) { i.setPadding(q, q, q, q); i.setImageDrawable(new IconeMsg(icone, v.sub)); } else { i.setScaleType(ImageView.ScaleType.CENTER_CROP); MsgMidia.Pronto p = b -> { if (b != null) i.setImageBitmap(b); }; Bitmap b = MsgMidia.imagem(a, u, v.px(60), p); if (b != null) p.ok(b); } l.addView(i, v.lpm(v.px(42), v.px(42), 9, 0, 0, 0)); }
        LinearLayout c = v.coluna(); TextView t = v.umaLinha(v.txt(13, neutra ? v.texto : MsgVisual.AZUL, true)); t.setText(o.optString("q")); TextView d = v.umaLinha(v.txt(13.5f, v.sub, false)); d.setText(o.optString("t")); c.addView(t); c.addView(d, v.lpm(-1, -2, 0, 2, 0, 0)); LinearLayout.LayoutParams lc = v.lpm(0, -2, 9, 0, 4, 0); lc.weight = 1; l.addView(c, lc); l.addView(v.botao("fechar", rotulo, v.sub, 40, 17, x -> manda(tirar))); return l;
    }

    // ---------- escrever e enviar ----------
    private void por(String t) { mudando = true; naPagina = t; if (!t.contentEquals(campo.getText())) { campo.setText(t); campo.setSelection(campo.length()); } mudando = false; pintarEnviar(); }
    /** A página não chegou a abrir esta conversa: o que foi enviado volta para o campo, em vez de se perder. */
    private void semPagina() {
        if (esperando.isEmpty()) return; String q = String.join("\n", esperando); esperando.clear(); minhas.clear(); if (campo.length() > 0) q += "\n" + campo.getText();
        volta.put(conv, q); por(q); escreveu = true;
    }
    private void mandarTexto() { removeCallbacks(mandaTexto); if (!veio) return; String t = campo.getText().toString(); if (t.equals(naPagina)) return; naPagina = t; manda("texto", "t", t); }
    private boolean temAnexo() { JSONObject r = topo.optJSONObject("rod"); return r != null && (r.has("anexo") || r.has("cartao")); }
    private boolean podeGravar() { return campo.getText().toString().trim().isEmpty() && !temAnexo() && podeEscrever(); }
    private void pintarEnviar() { if (grava != null) grava.pintar(podeGravar()); }
    private long enviouEm;
    private void enviar() {
        String t = campo.getText().toString().trim(); if (t.isEmpty() && !temAnexo()) return; enviouEm = android.os.SystemClock.elapsedRealtime(); removeCallbacks(mandaTexto);
        boolean espera = !veio && !t.isEmpty() && !temAnexo() && !conv.isEmpty();
        if (!t.isEmpty() && !temAnexo()) { // aparece já; troca pela de verdade quando a página devolver
            JSONObject o = new JSONObject(); JSONObject r = topo.optJSONObject("rod"), q = r == null ? null : r.optJSONObject("resp");
            try { o.put("id", "local:" + System.nanoTime()).put("eu", 1).put("p", 1).put("k", "texto").put("t", t).put("h", MsgTextos.hora(System.currentTimeMillis())).put("st", "relogio").put("rot", "Enviando").put("pe", 1).put("dia", "Hoje"); if (q != null) o.put("r", new JSONObject().put("id", "").put("q", q.optString("q").replace("Respondendo", "Você respondeu")).put("t", q.optString("t"))); } catch (Exception ignored) {}
            minhas.add(o); postDelayed(() -> { if (!minhas.contains(o)) return; if (espera && esperando.contains(t)) { semPagina(); s.aviso("Sem conexão: a mensagem não foi enviada."); } else minhas.remove(o); refazer(); }, espera ? 30000 : 12000); refazer(); irFim(false);
        }
        por(""); volta.remove(conv); if (espera) esperando.add(t); else manda("enviar", "t", t);
    }
    boolean recemEnviou() { return android.os.SystemClock.elapsedRealtime() - enviouEm < 500; } // um 2º toque logo depois de enviar não começa a gravar
    private void teclado(View e) { e.post(() -> { InputMethodManager im = (InputMethodManager) a.getSystemService(Context.INPUT_METHOD_SERVICE); if (im != null) im.showSoftInput(e, 0); }); }
    void recolher() { campo.clearFocus(); buscaT.clearFocus(); InputMethodManager im = (InputMethodManager) a.getSystemService(Context.INPUT_METHOD_SERVICE); if (im != null) im.hideSoftInputFromWindow(getWindowToken(), 0); }
    /** "Voltar" do celular: true = foi daqui. */
    boolean voltar() { if (painel.voltar()) return true; if (busca.getVisibility() == VISIBLE) { fecharBusca(); return true; } if (grava.ligada()) { manda("gravar", "v", "voltar"); return true; } return false; }
    void sumiu() { s.seguro(false); painel.fechar(); MsgAudio.Toca.parar(a); mandarTexto(); semPagina(); recolher(); guardar(); veio = false; }
    void apareceu() { if (!veio && !conv.isEmpty()) manda("tudo"); // a página diz de novo que está nesta conversa
        s.seguro(topo.optInt("prot") == 1); if (grudado) irFim(false); }

    // ---------- rolagem ----------
    private boolean noFim() { return !lista.canScrollVertically(1); }
    private void rolou(int dy) {
        boolean f = lista.computeVerticalScrollRange() - lista.computeVerticalScrollOffset() - lista.computeVerticalScrollExtent() < v.px(40);
        if (f) { grudado = true; novas = 0; } else if (dy < 0 && mexeu) grudado = false; pintarDescer();
        int p = lm.findFirstVisibleItemPosition(); if (p < 0 || p >= itens.size() || dy == 0) return;
        Item it = itens.get(p); if (it.o != null && mexeu | lista.getScrollState() != RecyclerView.SCROLL_STATE_IDLE) { diaSolto.setText(it.o.optString("dia")); ((LayoutParams) diaSolto.getLayoutParams()).topMargin = v.px(8); diaSolto.requestLayout(); diaSolto.animate().cancel(); diaSolto.setAlpha(1); removeCallbacks(someDia); postDelayed(someDia, 1100); }
        if (p <= 6 && dy < 0 && topo.optInt("mais") == 1) antigas();
    }
    private void antigas() { if (pedindoAntigas || !veio) return; pedindoAntigas = true; grudado = false; manda("anteriores"); postDelayed(() -> pedindoAntigas = false, 12000); }
    private void irFim(boolean suave) { grudado = true; novas = 0; int n = itens.size(); if (n == 0) return; if (suave && n - lm.findLastVisibleItemPosition() < 30) lista.smoothScrollToPosition(n - 1); else { lista.scrollToPosition(n - 1); lista.post(() -> { if (grudado) lista.scrollBy(0, 1 << 20); }); } pintarDescer(); }
    private void pintarDescer() { View f = (View) descer.getTag(); boolean m = !grudado && !noFim(); f.setVisibility(m ? VISIBLE : GONE); novasN.setVisibility(novas > 0 ? VISIBLE : GONE); novasN.setText(MsgTextos.n(novas)); }
    void irPara(String id) {
        for (int i = 0; i < itens.size(); i++) if (itens.get(i).id.equals(id)) {
            final int p = i; grudado = false; LinearSmoothScroller sc = new LinearSmoothScroller(a) { @Override public int calculateDtToFit(int vi, int vf, int bi, int bf, int pr) { return bi + (bf - bi) / 2 - (vi + (vf - vi) / 2); } };
            if (Math.abs(p - lm.findFirstVisibleItemPosition()) > 25) lm.scrollToPositionWithOffset(p, lista.getHeight() / 3); else { sc.setTargetPosition(p); lm.startSmoothScroll(sc); }
            lista.postDelayed(() -> { RecyclerView.ViewHolder h = lista.findViewHolderForAdapterPosition(p); if (h != null && h.itemView instanceof MsgLinha) ((MsgLinha) h.itemView).piscar(); pintarDescer(); }, 420); return;
        }
        rolarAte = id;
    }

    // ---------- pesquisa ----------
    private void abrirBusca() { busca.setVisibility(VISIBLE); buscaT.requestFocus(); teclado(buscaT); }
    private void fecharBusca() { if (busca.getVisibility() != VISIBLE) return; busca.setVisibility(GONE); buscaT.setText(""); termo = ""; achados.clear(); achado = -1; procurando = 0; recolher(); ad.notifyDataSetChanged(); }
    private void procurar(boolean novo) {
        String antes = achado >= 0 && achado < achados.size() ? achados.get(achado) : ""; achados.clear();
        if (!termo.isEmpty()) for (String id : ordem) { JSONObject o = dados.get(id); if (o != null && !"cartao".equals(o.optString("k")) && MsgTextos.semAcento(o.optString("t")).contains(termo)) achados.add(id); }
        achado = novo ? achados.size() - 1 : achados.indexOf(antes); if (achado < 0) achado = achados.size() - 1; mostrarAchado(novo);
    }
    private void mostrarAchado(boolean rolar) { buscaN.setText(termo.isEmpty() ? "" : procurando > 0 ? "Procurando…" : achados.isEmpty() ? "0 de 0" : achado + 1 + " de " + achados.size()); ad.notifyDataSetChanged(); if (rolar && achado >= 0) { String id = achados.get(achado); grudado = false; lista.stopScroll(); lista.post(() -> irPara(id)); } }
    private void passo(int d) {
        if (termo.isEmpty()) return;
        if (topo.optInt("mais") == 1 && (achados.isEmpty() || d < 0 && achado == 0)) { if (procurando == 0) { procurando = 5; quantosAntes = achados.size(); mostrarAchado(false); antigas(); } return; } // chegou na mais antiga: segue nas anteriores
        if (achados.isEmpty()) return; achado = (achado + d + achados.size()) % achados.size(); mostrarAchado(true);
    }
    private int quantosAntes;
    private void continuarBusca() {
        if (procurando == 0) return; if (achados.size() > quantosAntes) { procurando = 0; achado = achados.size() - quantosAntes - 1; mostrarAchado(true); return; }
        if (topo.optInt("mais") == 0 || --procurando == 0) { procurando = 0; mostrarAchado(false); s.aviso(topo.optInt("mais") == 1 ? "Nada nas mensagens que carreguei. Toque de novo para procurar mais atrás." : "Nada nas mensagens anteriores."); return; } antigas();
    }

    // ---------- toques numa mensagem ----------
    private boolean local(JSONObject m) { return m.optString("id").startsWith("local:"); }
    @Override public void segurou(JSONObject m) { if (!local(m)) manda("segurar", "m", m.optString("id")); }
    private final Map<String, Float> progresso = new HashMap<>();
    @Override public void segurouPeca(String id) { manda("segurar", "m", id); }
    @Override public void envio(String id) { manda("envio", "m", id); }
    @Override public void visto(String id) { if (!id.startsWith("local:")) manda("visto", "m", id); }
    @Override public float progresso(String id) { Float f = progresso.get(id); return f == null ? 0 : f; }
    @Override public void album(JSONObject m, int i) { JSONArray g = m.optJSONArray("g"); List<JSONObject> l = new ArrayList<>(); int p = 0; for (int j = 0; g != null && j < g.length(); j++) { if (g.optJSONObject(j).optInt("ev") > 0) continue; if (j <= i) p = l.size(); l.add(g.optJSONObject(j)); } if (!l.isEmpty() && g.optJSONObject(i).optInt("ev") == 0) verMidia(m, l, p); }
    private void verMidia(JSONObject m, List<JSONObject> l, int i) {
        MsgAudio.Toca.parar(a); MsgFoto.abrir(a, v, l, i, m.optInt("eu") == 1 ? "Você" : topo.optString("nome"), m.optString("dia"), (o, d) -> { String u = o.optString("u"); if ("#".equals(u) || u.isEmpty()) pedirArquivo(o.optString("id"), d); else d.ok(u); }, s::baixar);
    }
    @Override public void duplo(JSONObject m) { if (!local(m) && m.optInt("pe") == 0) manda("reagir", "m", m.optString("id")); }
    @Override public void responder(JSONObject m) { if (podeEscrever()) manda("responder", "m", m.optString("id")); }
    @Override public void citacao(String id) { if (id.isEmpty()) return; if (dados.containsKey(id)) irPara(id); else { rolarAte = id; manda("irPara", "alvo", id); } }
    @Override public void reacoes(JSONObject m) { manda("reacoes", "m", m.optString("id")); }
    @Override public void editada(JSONObject m) { manda("editada", "m", m.optString("id")); }
    @Override public void cartao(JSONObject m, int n) { manda("cartao", "m", m.optString("id"), "n", n); }
    @Override public void link(String u) { if (u.startsWith("https://helpfloripa.com.br/")) manda("link", "u", u); else s.abrir(u); }
    @Override public float fonte() { return (float) topo.optDouble("fonte", 15); }
    @Override public void proporcao(String id, float ar) { JSONObject o = dados.get(id); if (o != null) try { o.put("ar", ar); } catch (Exception ignored) {} if (grudado) lista.post(() -> irFim(false)); }
    @Override public String[] pessoa(boolean eu) { return eu ? new String[]{topo.optString("minha"), topo.optString("meu")} : new String[]{topo.optString("foto"), topo.optString("nome")}; }
    @Override public void pedirArquivo(String id, MsgAudio.Dado d) { String q = arquivos.get(id); if (q != null) { d.ok(q); return; } List<MsgAudio.Dado> l = pedidos.get(id); if (l != null) { l.add(d); return; } l = new ArrayList<>(); l.add(d); pedidos.put(id, l); manda("arquivo", "m", id); }
    @Override public void midia(JSONObject m) {
        String k = m.optString("k"), u = m.optString("u"); if (local(m)) return; if ("fig".equals(k)) { manda("figurinha", "m", m.optString("id")); return; }
        if (m.optInt("ev") == 0) verMidia(m, java.util.Collections.singletonList(m), 0);
    }
    private final MsgAudio.Pedido audio = new MsgAudio.Pedido() {
        @Override public void url(JSONObject i, MsgAudio.Dado d) { if ("#".equals(i.optString("u"))) pedirArquivo(i.optString("id"), d); else d.ok(i.optString("u")); }
        @Override public void medir(JSONObject i) { if (veio && medidos.add(i.optString("id"))) manda("medir", "m", i.optString("id")); }
        @Override public void tocou(JSONObject i) { manda("ouviu", "m", i.optString("id")); }
        @Override public void erro() { s.aviso("Não foi possível tocar o áudio."); }
    };
    @Override public MsgAudio.Pedido audio() { return audio; }

    private final class Adaptador extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        private final List<String> tipos = new ArrayList<>();
        Adaptador() { setStateRestorationPolicy(StateRestorationPolicy.PREVENT_WHEN_EMPTY); }
        @Override public int getItemCount() { return itens.size(); }
        @Override public int getItemViewType(int p) { String t = itens.get(p).tipo; int i = tipos.indexOf(t); if (i < 0) { tipos.add(t); i = tipos.size() - 1; lista.getRecycledViewPool().setMaxRecycledViews(i, "texto".equals(t) ? 24 : 8); } return i; } // trocar de conversa reaproveita as linhas
        @Override public RecyclerView.ViewHolder onCreateViewHolder(ViewGroup pai, int t) {
            String k = tipos.get(t); View x;
            if ("cripto".equals(k) || "mais".equals(k)) { TextView q = v.txt(12.5f, "mais".equals(k) ? v.sub : v.texto, false); q.setGravity(Gravity.CENTER); q.setLineSpacing(0, 1.2f); q.setPadding(v.px(12), v.px(8), v.px(12), v.px(8)); q.setBackground(v.forma("mais".equals(k) ? 0 : v.escuro ? 0xFF332C14 : 0xFFFDF3D6, 8)); RecyclerView.LayoutParams l = new RecyclerView.LayoutParams(-1, -2); l.setMargins(v.px(22), v.px(6), v.px(22), v.px(8)); q.setLayoutParams(l); x = q; }
            else x = new MsgLinha(v, MsgConversa.this, k, Math.max(v.px(280), pai.getWidth()));
            return new RecyclerView.ViewHolder(x) {};
        }
        @Override public void onBindViewHolder(RecyclerView.ViewHolder h, int p) {
            Item i = itens.get(p);
            if (i.o == null) { ((TextView) h.itemView).setText("mais".equals(i.tipo) ? "Carregando mensagens anteriores…" : topo.optString("cripto")); return; }
            boolean ac = !termo.isEmpty() && achados.contains(i.id); ((MsgLinha) h.itemView).por(i.o, ac, ac && achado >= 0 && achado < achados.size() && achados.get(achado).equals(i.id));
        }
    }

    /** Papel de parede: cor, degradê, pontilhado ou a foto da pessoa. */
    private final class Papel extends Drawable {
        private int cor = v.escuro ? 0xFF0B1216 : 0xFFE9EEF1; private JSONArray g; private String tipo = "padrao"; private Bitmap foto; private float veu = .55f; private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        private String chave = "";
        void por(int c, JSONArray dg, String t) { String k = c + "|" + dg + "|" + t; if (k.equals(chave)) return; chave = k; cor = c == 0 ? (v.escuro ? 0xFF0B1216 : 0xFFE9EEF1) : c; g = dg; tipo = t; if (!"foto".equals(t)) foto = null; invalidateSelf(); }
        void foto(String u, float f) { veu = f; MsgMidia.Pronto q = b -> { foto = b; invalidateSelf(); }; Bitmap b = MsgMidia.imagem(a, u, 1600, q); if (b != null) q.ok(b); }
        @Override public void draw(Canvas c) {
            RectF r = new RectF(getBounds()); p.setShader(null); p.setColor(cor); c.drawRect(r, p); if (g != null && g.length() > 2) { p.setColor(0xFFFFFFFF); p.setShader(MsgCartao.degrade(r, g)); c.drawRect(r, p); p.setShader(null); }
            if ("foto".equals(tipo)) { if (foto != null) { float k = Math.max(r.width() / foto.getWidth(), r.height() / foto.getHeight()), w = foto.getWidth() * k, h = foto.getHeight() * k; p.setColor(0xFFFFFFFF); c.drawBitmap(foto, (Rect) null, new RectF(r.centerX() - w / 2, r.centerY() - h / 2, r.centerX() + w / 2, r.centerY() + h / 2), p); } p.setColor(Math.round(255 * veu) << 24 | (v.escuro ? 0x060B0F : 0xEEF3F6)); c.drawRect(r, p); return; }
            if ("liso".equals(tipo)) return; p.setColor(v.escuro ? 0x09FFFFFF : 0x0D003C5A); float q = 22 * v.dp; // um quadradinho só, repetido: eram mais de 600 círculos a cada quadro desenhado
            if (pontos == null) { int k = Math.max(4, Math.round(q)); Bitmap b = Bitmap.createBitmap(k, k, Bitmap.Config.ARGB_8888); new Canvas(b).drawCircle(k / 2f, k / 2f, 1.25f * v.dp, p); pontos = new Paint(); pontos.setShader(new android.graphics.BitmapShader(b, android.graphics.Shader.TileMode.REPEAT, android.graphics.Shader.TileMode.REPEAT)); }
            c.drawRect(r, pontos);
        }
        private Paint pontos;
        @Override public void setAlpha(int x) {} @Override public void setColorFilter(android.graphics.ColorFilter f) {} @Override public int getOpacity() { return android.graphics.PixelFormat.OPAQUE; }
    }
}
