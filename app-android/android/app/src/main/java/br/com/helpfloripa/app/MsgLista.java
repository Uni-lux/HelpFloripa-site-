package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Context;
import android.graphics.drawable.GradientDrawable;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.VelocityTracker;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.AbsListView;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.core.view.ViewCompat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Aba Mensagens desenhada pelo app (23/12/2026, pedido do dono): conversas (Pessoal | Negócios) e Chamadas. Fica DENTRO da
 * tela do app, por cima da página e acima da barra de baixo (que continua a mesma): tocar na aba, deslizar e voltar mostram
 * sempre esta, sem uma segunda lista do site por trás. Mesmo desenho e mesmas regras do mensagens-app.js (renderizarLista).
 */
final class MsgLista extends FrameLayout {
    interface Acoes {
        void conversa(String id);
        void nova();
        void configuracoes();
        void suporte();
        void notas();
        void tirarNotas();
        void ligar(String conv, String outro, String nome, String foto, boolean video);
    }
    private static final String LINHA_NOTAS = "\u0001notas", LINHA_PEDIDOS = "\u0001pedidos", CAB_CHAMADAS = "\u0001chamadas";
    private final Activity a;
    private final MsgVisual v;
    private final MsgDados dados;
    private final Acoes acoes;

    private String modo = "pessoal", filtro = "todas", termo = "";
    private boolean soPerdidas;
    private long vistoVisita = -1;
    private final Set<String> marcadas = new LinkedHashSet<>();
    private final List<Object> linhas = new ArrayList<>();
    private List<MsgDados.Conv> aMostra = new ArrayList<>(), pedidos = new ArrayList<>();

    private final LinearLayout topo, abas, chips, selecao, vazio;
    private final HorizontalScrollView chipsRolam;
    private final TextView contador, suporteN;
    private final EditText busca;
    private final ListView lista;
    private final ImageView mais;
    private final Adaptador adaptador = new Adaptador();

    MsgLista(Activity a, MsgVisual v, MsgDados dados, Acoes acoes) {
        super(a);
        this.a = a; this.v = v; this.dados = dados; this.acoes = acoes;
        if ("negocios".equals(dados.prefs().getString("modo", "")) && dados.temNegocio()) modo = "negocios";
        setBackgroundColor(v.fundo); setClickable(true);
        LinearLayout col = v.coluna();
        addView(col, new LayoutParams(-1, -1));

        // topo: título · Suporte · Configurações
        FrameLayout alto = new FrameLayout(a);
        topo = v.fila(Gravity.CENTER_VERTICAL);
        topo.setPadding(v.px(18), v.px(7), v.px(8), v.px(7));
        TextView tit = v.txt(22, v.texto, true); tit.setText("Mensagens"); ViewCompat.setAccessibilityHeading(tit, true);
        topo.addView(tit);
        contador = v.numero(22); topo.addView(contador, v.lpm(-2, v.px(22), 8, 0, 0, 0));
        topo.addView(new View(a), MsgVisual.lp(0, 1, 1));
        FrameLayout sup = new FrameLayout(a);
        sup.addView(v.botao("suporte", "Ajuda e suporte", v.texto, 42, 22, x -> acoes.suporte()), new LayoutParams(v.px(42), v.px(42)));
        suporteN = v.numero(16); LayoutParams ls = new LayoutParams(-2, v.px(16), Gravity.TOP | Gravity.END); ls.topMargin = v.px(2); sup.addView(suporteN, ls);
        suporteN.setPadding(v.px(4), 0, v.px(4), 0);
        topo.addView(sup, MsgVisual.lp(v.px(42), v.px(42)));
        topo.addView(v.botao("config", "Configurações", v.texto, 42, 22, x -> acoes.configuracoes()));
        alto.addView(topo, new LayoutParams(-1, v.px(56)));
        selecao = v.fila(Gravity.CENTER_VERTICAL); selecao.setBackgroundColor(v.fundo); selecao.setClickable(true); selecao.setPadding(v.px(6), 0, v.px(6), 0); selecao.setVisibility(GONE);
        alto.addView(selecao, new LayoutParams(-1, v.px(56)));
        col.addView(alto, MsgVisual.lp(-1, v.px(56)));

        // busca
        LinearLayout cb = v.fila(Gravity.CENTER_VERTICAL);
        cb.setBackground(v.forma(v.painel, 20)); cb.setPadding(v.px(14), 0, v.px(4), 0);
        cb.addView(v.icone("lupa", v.sub, 18));
        busca = new EditText(a);
        busca.setHint("Pesquisar conversa"); busca.setHintTextColor(v.sub); busca.setTextColor(v.texto);
        busca.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 15); busca.setBackground(null); busca.setSingleLine(true);
        busca.setInputType(InputType.TYPE_CLASS_TEXT); busca.setImeOptions(EditorInfo.IME_ACTION_SEARCH | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        busca.setPadding(v.px(9), 0, v.px(4), 0);
        busca.setOnEditorActionListener((t, id, ev) -> { recolherTeclado(); return true; });
        cb.addView(busca, MsgVisual.lp(0, -1, 1));
        ImageView limpar = v.botao("fechar", "Limpar a busca", v.sub, 36, 16, x -> busca.setText("")); limpar.setVisibility(GONE);
        cb.addView(limpar);
        busca.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int x, int b, int c) {}
            public void onTextChanged(CharSequence s, int x, int b, int c) {}
            public void afterTextChanged(Editable s) {
                String t = MsgTextos.semAcento(s.toString().trim().replaceFirst("^@", ""));
                limpar.setVisibility(s.length() > 0 ? VISIBLE : GONE);
                if (t.equals(termo)) return;
                termo = t; pintar(); lista.setSelection(0);
            }
        });
        col.addView(cb, v.lpm(-1, v.px(40), 14, 0, 14, 4));

        // abas
        FrameLayout ab = new FrameLayout(a);
        View risco = new View(a); risco.setBackgroundColor(v.linha);
        ab.addView(risco, new LayoutParams(-1, Math.max(1, v.px(1)), Gravity.BOTTOM));
        abas = v.fila(Gravity.CENTER_VERTICAL);
        ab.addView(abas, new LayoutParams(-1, v.px(45)));
        col.addView(ab, MsgVisual.lp(-1, v.px(45)));
        chipsRolam = new HorizontalScrollView(a); chipsRolam.setHorizontalScrollBarEnabled(false); chipsRolam.setOverScrollMode(OVER_SCROLL_NEVER);
        chips = v.fila(Gravity.CENTER_VERTICAL); chips.setPadding(v.px(11), v.px(8), v.px(11), v.px(2)); chipsRolam.addView(chips);
        col.addView(chipsRolam, MsgVisual.lp(-1, -2));

        FrameLayout meio = new FrameLayout(a);
        lista = new ListView(a);
        lista.setDivider(null); lista.setSelector(new android.graphics.drawable.ColorDrawable(0)); lista.setClipToPadding(false);
        lista.setVerticalScrollBarEnabled(false); lista.setOverScrollMode(OVER_SCROLL_NEVER); lista.setPadding(0, v.px(6), 0, v.px(86));
        lista.setAdapter(adaptador);
        lista.setOnTouchListener((x, ev) -> {
            // A conversa em que o dedo encostou: se a lista muda de ordem antes de soltar, abre a que a pessoa tocou.
            if (ev.getActionMasked() == MotionEvent.ACTION_DOWN) { int p = lista.pointToPosition((int) ev.getX(), (int) ev.getY()); tocada = p >= 0 && p < linhas.size() ? linhas.get(p) : null; }
            return false;
        });
        lista.setOnScrollListener(new AbsListView.OnScrollListener() {
            @Override public void onScrollStateChanged(AbsListView l, int s) { if (s != SCROLL_STATE_IDLE) { tocada = null; if (busca.hasFocus()) recolherTeclado(); } }
            @Override public void onScroll(AbsListView l, int x, int b, int c) {}
        });
        lista.setOnItemClickListener((p, x, i, id) -> tocou(doToque(i)));
        lista.setOnItemLongClickListener((p, x, i, id) -> segurou(doToque(i)));
        meio.addView(lista, new LayoutParams(-1, -1));
        vazio = v.coluna(); vazio.setGravity(Gravity.CENTER_HORIZONTAL); vazio.setPadding(v.px(32), v.px(56), v.px(32), v.px(24));
        meio.addView(vazio, new LayoutParams(-1, -2));
        col.addView(meio, MsgVisual.lp(-1, 0, 1));

        mais = new ImageView(a);
        GradientDrawable gm = v.forma(v.escuro ? 0xD9000000 : 0xF2F5F7F9, 18); gm.setStroke(v.px(1), v.escuro ? 0x8CFFFFFF : 0xFFE2E8EC);
        mais.setBackground(v.tocavel(gm, 18)); mais.setPadding(v.px(14), v.px(14), v.px(14), v.px(14)); mais.setElevation(v.px(6));
        mais.setOnClickListener(x -> { if ("chamadas".equals(modo)) novaChamada(); else acoes.nova(); });
        LayoutParams lm = new LayoutParams(v.px(54), v.px(54), Gravity.BOTTOM | Gravity.END); lm.setMargins(0, 0, v.px(16), v.px(16));
        addView(mais, lm);
        // Ligação perdida, "digitando" e a hora ("Ontem") mudam sozinhos.
        pintar();
    }

    private Object tocada;
    private Object doToque(int i) {
        Object t = tocada; tocada = null;
        if (t instanceof MsgDados.Conv) { for (MsgDados.Conv c : dados.conversas) if (c.id.equals(((MsgDados.Conv) t).id)) return c; return t; }
        return t != null ? t : i >= 0 && i < linhas.size() ? linhas.get(i) : null;
    }
    private void recolherTeclado() {
        busca.clearFocus();
        InputMethodManager im = (InputMethodManager) a.getSystemService(Context.INPUT_METHOD_SERVICE);
        if (im != null) im.hideSoftInputFromWindow(getWindowToken(), 0);
    }
    private void aviso(String t) { Toast.makeText(a, t, Toast.LENGTH_SHORT).show(); }

    // ---------- de fora ----------
    /** O "voltar" do celular: seleção → busca → filtro → (false) a aba de antes. */
    boolean voltar() {
        if (!marcadas.isEmpty()) { marcadas.clear(); pintar(); return true; }
        if (busca.length() > 0 || busca.hasFocus()) { busca.setText(""); recolherTeclado(); return true; }
        if (soPerdidas) { soPerdidas = false; pintar(); return true; }
        if (!"todas".equals(filtro)) { filtro = "todas"; pintar(); return true; }
        return false;
    }
    /** Tocou de novo na aba Mensagens: sobe para o começo. */
    void aoTopo() { lista.smoothScrollToPositionFromTop(0, 0, 220); }
    /** A aba apareceu. */
    void apareceu() {
        vistoVisita = -1;
        dados.lerOnline(); dados.lerChamadas(); pintar();
    }
    void sumiu() { recolherTeclado(); if (!marcadas.isEmpty()) { marcadas.clear(); pintar(); } }
    void filtrar(String f) { if (Arrays.asList("arquivadas", "restritas", "solicitacoes", "todas").contains(f)) { if ("chamadas".equals(modo)) modo = "pessoal"; filtro = f; pintar(); lista.setSelection(0); } }

    // ---------- desenhar ----------
    void pintar() {
        if (!dados.temNegocio() && "negocios".equals(modo)) modo = "pessoal";
        boolean cham = "chamadas".equals(modo);
        pedidos = new ArrayList<>();
        int total = 0, arq = 0, arqNl = 0, rest = 0; int[] porModo = {0, 0};
        Set<String> tipos = new LinkedHashSet<>();
        for (MsgDados.Conv c : dados.conversas) {
            if (c.oculta()) continue;
            boolean r = dados.restritos.contains(c.outro);
            if (r) rest++;
            if (c.pedidoParaMim) { if (!dados.bloqueado(c.outro)) pedidos.add(c); continue; }
            if (!r && !"pessoal".equals(c.tipo)) tipos.add(c.tipo);
            if (c.arquivada()) { arq++; if (c.naoLida()) arqNl++; continue; }
            if (c.naoLida() && !dados.lendoAgora(c) && !r) { total++; porModo["negocios".equals(dados.modo(c)) ? 1 : 0]++; }
        }
        numero(contador, total);
        JSONObject sup = dados.pagina.optJSONObject("suporte");
        int ns = sup == null ? 0 : sup.optInt("n"); numero(suporteN, ns); if (ns > 9) suporteN.setText("9+");
        abas(porModo[0], porModo[1], dados.perdidasNovas());
        chips(cham, pedidos.size(), arq, arqNl, rest, tipos);
        busca.setHint(cham ? "Pesquisar chamadas" : "Pesquisar conversa");
        mais.setImageDrawable(new IconeMsg(cham ? "telefone-mais" : "mais-novo", v.texto, 2.3f));
        mais.setContentDescription(cham ? "Nova chamada" : "Nova conversa");
        linhas.clear();
        vazio.removeAllViews(); vazio.setVisibility(GONE);
        if (cham) montarChamadas(); else montarConversas(sup, ns);
        selecao();
        mais.setVisibility(marcadas.isEmpty() ? VISIBLE : GONE);
        adaptador.notifyDataSetChanged();
    }
    private static void numero(TextView t, long n) { t.setVisibility(n > 0 ? VISIBLE : GONE); if (n > 0) t.setText(MsgTextos.n(n)); }

    private void montarConversas(JSONObject sup, int ns) {
        List<MsgDados.Conv> l = new ArrayList<>();
        for (MsgDados.Conv c : dados.conversas) {
            if (c.oculta() || (c.ultima.trim().isEmpty() && !c.pedidoParaMim)) continue;
            boolean sol = "solicitacoes".equals(filtro);
            if (sol ? !c.pedidoParaMim || dados.bloqueado(c.outro) : c.pedidoParaMim) continue;
            if ("arquivadas".equals(filtro) != c.arquivada()) continue;
            if ("restritas".equals(filtro) != dados.restritos.contains(c.outro)) continue;
            if (filtro.startsWith("assunto:") && !c.tipo.equals(filtro.substring(8))) continue;
            if (!termo.isEmpty()) {
                MsgDados.Perfil p = dados.perfil(c.outro);
                if (!MsgTextos.semAcento(p.nome).contains(termo) && !MsgTextos.semAcento(p.nick).contains(termo)) continue;
            } else if (!Arrays.asList("arquivadas", "restritas", "solicitacoes").contains(filtro) && !dados.modo(c).equals(modo)) continue;
            l.add(c);
        }
        aMostra = l;
        marcadas.retainAll(ids(l));
        boolean inicio = "todas".equals(filtro);
        if (inicio && ns > 0 && termo.isEmpty()) linhas.add(sup);
        if (inicio && !pedidos.isEmpty() && termo.isEmpty()) linhas.add(LINHA_PEDIDOS);
        if (inicio && "pessoal".equals(modo) && dados.pagina.optBoolean("atalhoNotas", true) && (termo.isEmpty() || "notas anotacoes".contains(termo))) linhas.add(LINHA_NOTAS);
        boolean fixa = false;
        for (MsgDados.Conv c : l) if (c.fixada) { fixa = true; break; }
        fixa &= !"arquivadas".equals(filtro);
        for (int i = 0; i < l.size(); i++) {
            if (fixa && i == 0) linhas.add("Fixadas");
            if (fixa && !l.get(i).fixada && l.get(Math.max(0, i - 1)).fixada) linhas.add("Conversas");
            linhas.add(l.get(i));
        }
        if (!l.isEmpty()) return;
        if (!termo.isEmpty()) vazio("Nenhuma conversa encontrada", "Tente outro nome.", null, null);
        else if (dados.semServidor && dados.conversas.isEmpty()) vazio("Não deu para carregar as conversas", "Confira a internet. Elas aparecem sozinhas quando a conexão voltar.", null, null);
        else if (!dados.carregou) { for (int i = 0; i < 6; i++) linhas.add(i); }
        else if ("solicitacoes".equals(filtro)) vazio("Nenhuma solicitação", "Mensagens de quem você não segue chegam aqui.", null, null);
        else if ("arquivadas".equals(filtro)) vazio("Nenhuma conversa arquivada", "Segure uma conversa e toque em Arquivar.", null, null);
        else if ("restritas".equals(filtro)) vazio("Nenhuma conversa restrita", "", null, null);
        else if ("negocios".equals(modo)) vazio("Nenhuma conversa de negócio", "Quando alguém falar com você por um perfil de negócio ou anúncio, a conversa aparece aqui.", null, null);
        else vazio("Nenhuma conversa ainda", "Converse com clientes e profissionais do Help Floripa.", "Começar uma conversa", acoes::nova);
    }
    private static Set<String> ids(List<MsgDados.Conv> l) { Set<String> r = new LinkedHashSet<>(); for (MsgDados.Conv c : l) r.add(c.id); return r; }
    private void vazio(String tit, String txt, String botao, Runnable f) {
        TextView t = v.txt(17, v.texto, true); t.setText(tit); t.setGravity(Gravity.CENTER); vazio.addView(t);
        if (!txt.isEmpty()) { TextView s = v.txt(14, v.sub, false); s.setText(txt); s.setGravity(Gravity.CENTER); s.setLineSpacing(0, 1.25f); vazio.addView(s, v.lpm(-2, -2, 0, 8, 0, 0)); }
        if (botao != null) { TextView b = v.txt(15, 0xFFFFFFFF, true); b.setText(botao); b.setGravity(Gravity.CENTER); b.setPadding(v.px(20), 0, v.px(20), 0); b.setBackground(v.tocavel(v.forma(0xFF0093CC, 22), 22)); b.setOnClickListener(x -> f.run()); vazio.addView(b, v.lpm(-2, v.px(44), 0, 18, 0, 0)); }
        int cima = 0; for (Object o : linhas) if (o == LINHA_NOTAS || o == LINHA_PEDIDOS || o instanceof JSONObject) cima += 74;
        vazio.setPadding(v.px(32), v.px(cima + 48), v.px(32), v.px(24));
        vazio.setVisibility(VISIBLE);
    }

    // Abas e filtros só são refeitos quando mudam (com o dedo em cima, o toque se perdia).
    private String abasFeitas = "", chipsFeitos = "";
    private void abas(int pes, int neg, int per) {
        boolean tem = dados.temNegocio();
        String como = tem + modo + pes + "," + neg + "," + per;
        if (como.equals(abasFeitas)) return;
        abasFeitas = como; abas.removeAllViews();
        abas.setPadding(tem ? v.px(8) : v.px(14), 0, tem ? v.px(8) : v.px(14), 0);
        aba("pessoal", "Pessoal", "perfil", pes, tem);
        if (tem) aba("negocios", "Negócios", "maleta", neg, true); else abas.addView(new View(a), MsgVisual.lp(0, 1, 1));
        aba("chamadas", "Chamadas", "telefone", per, tem);
    }
    private void aba(String id, String nome, String ic, int n, boolean divide) {
        boolean on = id.equals(modo), cham = "chamadas".equals(id);
        int cor = on ? MsgVisual.AZUL : v.sub;
        FrameLayout f = new FrameLayout(a);
        LinearLayout l = v.fila(Gravity.CENTER); l.setPadding(v.px(6), 0, v.px(6), 0);
        FrameLayout ci = new FrameLayout(a); ci.setClipChildren(false);
        ci.addView(v.icone(ic, cor, 17), new LayoutParams(v.px(17), v.px(17), Gravity.CENTER));
        l.addView(ci, MsgVisual.lp(v.px(24), v.px(30)));
        TextView t = v.txt(14, cor, true); t.setText(nome); l.addView(t, v.lpm(-2, -2, 2, 0, 0, 0));
        if (n > 0 && !on) {
            // Chamadas: o número fica só no canto do telefone (pedido do dono) e some ao entrar na aba.
            TextView b = v.numero(cham ? 16 : 18); b.setText(MsgTextos.n(n)); b.setPadding(v.px(4), 0, v.px(4), 0);
            if (cham) ci.addView(b, new LayoutParams(-2, v.px(16), Gravity.TOP | Gravity.START)); else l.addView(b, v.lpm(-2, v.px(18), 6, 0, 0, 0));
        }
        f.addView(l, new LayoutParams(-2, -1, Gravity.CENTER));
        if (on) { View s = new View(a); s.setBackground(v.forma(MsgVisual.AZUL, 2)); l.measure(0, 0); f.addView(s, new LayoutParams(l.getMeasuredWidth(), v.px(3), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL)); }
        f.setBackground(v.tocavel(null, 10)); f.setSelected(on);
        f.setContentDescription(nome + (n > 0 && !on ? cham ? ", " + n + (n == 1 ? " perdida nova" : " perdidas novas") : ", " + n + " não lidas" : ""));
        f.setOnClickListener(x -> { if (!marcadas.isEmpty()) return; if (on) { aoTopo(); return; } trocar(id); });
        abas.addView(f, divide ? MsgVisual.lp(-2, -1, 1) : MsgVisual.lp(-2, -1));
    }
    private void trocar(String id) {
        modo = id; filtro = "todas"; soPerdidas = false; vistoVisita = -1;
        if (!"chamadas".equals(id)) dados.prefs().edit().putString("modo", id).apply(); else dados.lerChamadas();
        busca.setText(""); pintar(); lista.setSelection(0);
    }
    private void chips(boolean cham, int sol, int arq, int arqNl, int rest, Set<String> tipos) {
        List<String> l = new ArrayList<>();
        if (!cham) {
            if (!"todas".equals(filtro)) l.add("todas|Voltar a todas|0");
            if ("negocios".equals(modo) && !Arrays.asList("arquivadas", "restritas", "solicitacoes").contains(filtro)) for (String[] t : MsgTextos.TIPOS) if (tipos.contains(t[0])) l.add("assunto:" + t[0] + "|" + t[1] + "|0");
            if (sol > 0 || "solicitacoes".equals(filtro)) l.add("solicitacoes|Solicitações|" + sol);
            if (rest > 0 || "restritas".equals(filtro)) l.add("restritas|Restritas|0");
            if (arq > 0 || "arquivadas".equals(filtro)) l.add("arquivadas|Arquivadas|" + arqNl);
        }
        String como = filtro + l;
        if (como.equals(chipsFeitos)) return;
        chipsFeitos = como; chips.removeAllViews(); chipsRolam.setVisibility(l.isEmpty() ? GONE : VISIBLE);
        for (String x : l) {
            String[] p = x.split("\\|"); boolean on = p[0].equals(filtro); int n = Integer.parseInt(p[2]);
            LinearLayout b = v.fila(Gravity.CENTER_VERTICAL); b.setPadding(v.px(13), 0, v.px(13), 0);
            GradientDrawable g = v.forma(on ? 0x2400ADEE : 0, 16); g.setStroke(v.px(1), on ? 0x8C00ADEE : v.linha); b.setBackground(v.tocavel(g, 16));
            String[] tp = p[0].startsWith("assunto:") ? MsgTextos.TIPO.get(p[0].substring(8)) : null;
            if (tp != null) { View bola = new View(a); bola.setBackground(v.forma(android.graphics.Color.parseColor(tp[2]), 4)); b.addView(bola, v.lpm(v.px(8), v.px(8), 0, 0, 7, 0)); }
            TextView t = v.txt(13, on ? MsgVisual.AZUL : v.sub, true); t.setText(p[1]); b.addView(t);
            if (n > 0) { TextView q = v.numero(18); q.setText(MsgTextos.n(n)); q.setPadding(v.px(5), 0, v.px(5), 0); b.addView(q, v.lpm(-2, v.px(18), 6, 0, 0, 0)); }
            b.setSelected(on);
            b.setOnClickListener(k -> { filtro = on ? "todas" : p[0]; pintar(); lista.setSelection(0); });
            chips.addView(b, v.lpm(-2, v.px(32), 3, 0, 3, 0));
        }
    }

    // ---------- toques ----------
    private void tocou(Object o) {
        if (o == null || o instanceof String && !((String) o).startsWith("\u0001")) return;
        if (o == LINHA_NOTAS) { if (marcadas.isEmpty()) acoes.notas(); }
        else if (o == LINHA_PEDIDOS) { filtro = "solicitacoes"; pintar(); lista.setSelection(0); }
        else if (o instanceof JSONObject) acoes.suporte();
        else if (o instanceof Grupo) historico(((Grupo) o).l.get(0));
        else if (o instanceof MsgDados.Conv) {
            MsgDados.Conv c = (MsgDados.Conv) o;
            if (!marcadas.isEmpty()) { if (!marcadas.remove(c.id)) marcadas.add(c.id); pintar(); return; }
            recolherTeclado(); acoes.conversa(c.id);
        }
    }
    private boolean segurou(Object o) {
        if (!(o instanceof MsgDados.Conv)) return false;
        performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        String id = ((MsgDados.Conv) o).id;
        if (!marcadas.remove(id)) marcadas.add(id);
        recolherTeclado(); pintar();
        return true;
    }

    // ---------- seleção ----------
    private void selecao() {
        selecao.removeAllViews(); selecao.setVisibility(marcadas.isEmpty() ? GONE : VISIBLE);
        topo.setImportantForAccessibility(marcadas.isEmpty() ? IMPORTANT_FOR_ACCESSIBILITY_AUTO : IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        if (marcadas.isEmpty()) return;
        List<MsgDados.Conv> l = escolhidas(); boolean fix = true, mudo = true;
        for (MsgDados.Conv c : l) { fix &= c.fixada; mudo &= c.silenciada; }
        final boolean fx = fix, md = mudo, arq = "arquivadas".equals(filtro);
        selecao.addView(v.botao("voltar", "Cancelar seleção", v.texto, 44, 24, x -> { marcadas.clear(); pintar(); }));
        TextView n = v.txt(22, v.texto, true); n.setText(String.valueOf(marcadas.size())); n.setContentDescription(marcadas.size() + (marcadas.size() == 1 ? " selecionada" : " selecionadas"));
        selecao.addView(n, v.lpm(0, -2, 4, 0, 0, 0)); ((LinearLayout.LayoutParams) n.getLayoutParams()).weight = 1;
        // Fixar e silenciar não saem da seleção: dá para fazer as duas de uma vez.
        if (!arq) selecao.addView(v.botao(fx ? "pin-off" : "pin", fx ? "Desafixar" : "Fixar", v.texto, 44, 22, x -> { for (MsgDados.Conv c : l) c.fixada = !fx; dados.marcar(l, "fixadaPara", !fx, fim(q(l, fx ? "desafixada" : "fixada"))); pintar(); }));
        selecao.addView(v.botao(md ? "sino" : "sino-off", md ? "Reativar avisos" : "Silenciar", v.texto, 44, 22, x -> { for (MsgDados.Conv c : l) c.silenciada = !md; dados.marcar(l, "silenciadaPara", !md, fim(q(l, md ? "reativada" : "silenciada"))); pintar(); }));
        if (!"solicitacoes".equals(filtro)) selecao.addView(v.botao("arquivo", arq ? "Desarquivar" : "Arquivar", v.texto, 44, 22, x -> { marcadas.clear(); dados.arquivar(l, !arq, fim(q(l, arq ? "desarquivada" : "arquivada"))); }));
        selecao.addView(v.botao("lixo", "Apagar", v.perigo, 44, 22, x -> MsgGaveta.perguntar(a, v, l.size() == 1 ? "Apagar esta conversa?" : "Apagar " + l.size() + " conversas?", "Some só para você. A outra pessoa continua vendo.", "Apagar", true, () -> { marcadas.clear(); dados.apagar(l, fim(q(l, "apagada"))); })));
        selecao.addView(v.botao("mais", "Mais opções", v.texto, 44, 22, x -> maisDaSelecao(l)));
    }
    private List<MsgDados.Conv> escolhidas() { List<MsgDados.Conv> r = new ArrayList<>(); for (MsgDados.Conv c : dados.conversas) if (marcadas.contains(c.id)) r.add(c); return r; }
    private static String q(List<MsgDados.Conv> l, String acao) { return l.size() == 1 ? "Conversa " + acao : l.size() + " conversas " + acao + "s"; }
    private MsgDados.Fim fim(String ok) { return certo -> aviso(certo ? ok : "Não foi possível alterar agora."); }
    private void maisDaSelecao(List<MsgDados.Conv> l) {
        MsgGaveta g = new MsgGaveta(a, v, null);
        boolean todas = marcadas.containsAll(ids(aMostra));
        g.linha("selecionar", todas ? "Desmarcar todas" : "Selecionar todas", null, 0, false, () -> { if (todas) marcadas.clear(); else marcadas.addAll(ids(aMostra)); pintar(); });
        if (l.size() == 1) g.linha("etiqueta", "Classificar", null, 0, false, () -> { marcadas.clear(); pintar(); classificar(l.get(0)); });
        g.abrir();
    }
    private void classificar(MsgDados.Conv c) {
        MsgGaveta g = new MsgGaveta(a, v, "Esta conversa é");
        g.nota("Só muda para você. A outra pessoa não é avisada.");
        g.linha("pessoa", "Pessoal", "pessoal".equals(c.tipo), v.sub, false, () -> { dados.classificar(c, "pessoal"); pintar(); });
        for (String[] t : MsgTextos.TIPOS) if (!"publicacao".equals(t[0]) || t[0].equals(c.tipo)) g.linha(t[3], t[1], t[0].equals(c.tipo), android.graphics.Color.parseColor(t[2]), false, () -> { dados.classificar(c, t[0]); pintar(); });
        g.abrir();
    }

    // ---------- chamadas ----------
    private static final class Grupo { final List<MsgDados.Chamada> l = new ArrayList<>(); }
    private void montarChamadas() {
        aMostra = Collections.emptyList(); marcadas.clear();
        if (dados.chamadas == null) { if (dados.chamadasIncertas) semChamadas(); else for (int i = 0; i < 6; i++) linhas.add(i); return; }
        if (vistoVisita < 0) vistoVisita = dados.vistoChamadas();
        if (isShown()) dados.viuChamadas();
        List<MsgDados.Chamada> todas = dados.chamadasVisiveis();
        if (todas.isEmpty()) { if (dados.chamadasIncertas) semChamadas(); else vazio("Nenhuma chamada ainda", "Ligações de voz e vídeo com quem você conversa aparecem aqui.", "Fazer uma chamada", this::novaChamada); return; }
        linhas.add(CAB_CHAMADAS);
        Map<String, Grupo> gs = new LinkedHashMap<>(); long agora = System.currentTimeMillis(); String dia = "";
        for (MsgDados.Chamada c : todas) {
            if (soPerdidas && !c.sit().perdida) continue;
            if (!termo.isEmpty() && !MsgTextos.semAcento(dados.perfil(c.outro).nome).contains(termo)) continue;
            String d = MsgTextos.diaDaChamada(c.em, agora);
            Grupo g = gs.get(d + "|" + c.outro);
            if (g == null) {
                if (!d.equals(dia)) { linhas.add(d.substring(0, 1).toUpperCase() + d.substring(1)); dia = d; }
                gs.put(d + "|" + c.outro, g = new Grupo()); linhas.add(g);
            }
            g.l.add(c);
        }
        if (gs.isEmpty()) vazio(termo.isEmpty() ? "Nenhuma chamada perdida" : "Ninguém com esse nome", "", null, null);
    }
    private void semChamadas() { vazio("Não deu para carregar as chamadas", "Confira sua internet.", "Tentar de novo", dados::lerChamadas); }
    private void opcoesChamadas() {
        MsgGaveta g = new MsgGaveta(a, v, "Chamadas");
        g.linha("telefone", soPerdidas ? "Ver todas as chamadas" : "Ver só as perdidas", null, 0, false, () -> { soPerdidas = !soPerdidas; pintar(); });
        g.linha("lixo", "Limpar o registro", null, 0, true, () -> MsgGaveta.perguntar(a, v, "Limpar o registro de chamadas?", "As ligações somem desta lista só neste celular. Os cartões nas conversas continuam.", "Limpar", true, dados::limparChamadas));
        g.abrir();
    }
    private void ligar(String conv, String outro, boolean video) {
        MsgDados.Conv c = dados.conversaDe(outro, conv);
        String id = c != null ? c.id : conv;
        if (id == null || id.isEmpty()) { aviso("Converse com a pessoa antes de ligar."); return; }
        if (dados.bloqueado(outro)) { aviso("Não é possível ligar para esta pessoa."); return; }
        MsgDados.Perfil p = dados.perfil(outro);
        acoes.ligar(id, outro, p.nome, p.foto, video);
    }
    private void novaChamada() {
        MsgGaveta g = new MsgGaveta(a, v, "Nova chamada");
        List<MsgDados.Conv> l = new ArrayList<>(dados.conversas);
        Collections.sort(l, (x, y) -> Long.compare(y.atualizado, x.atualizado));
        int n = 0;
        for (MsgDados.Conv c : l) {
            if (c.outro.equals(dados.uid) || c.pedidoParaMim || c.oculta() || dados.bloqueado(c.outro) || n++ >= 60) continue;
            LinearLayout f = v.fila(Gravity.CENTER_VERTICAL); f.setPadding(v.px(18), v.px(6), v.px(10), v.px(6));
            ImageView foto = new ImageView(a); f.addView(foto, MsgVisual.lp(v.px(44), v.px(44)));
            MsgDados.Perfil p = dados.perfil(c.outro); FotosLista.pintar(a, foto, p.foto, p.nome);
            TextView t = v.umaLinha(v.txt(16, v.texto, true)); t.setText(dados.nome(c.outro)); t.setPadding(v.px(12), 0, v.px(8), 0); f.addView(t, MsgVisual.lp(0, -2, 1));
            f.addView(v.botao("telefone", "Chamada de voz para " + t.getText(), MsgVisual.AZUL, 46, 22, x -> { g.fechar(); ligar(c.id, c.outro, false); }));
            f.addView(v.botao("videochamada", "Chamada de vídeo para " + t.getText(), MsgVisual.AZUL, 46, 22, x -> { g.fechar(); ligar(c.id, c.outro, true); }));
            g.corpo.addView(f, MsgVisual.lp(-1, -2));
        }
        if (n == 0) g.nota("Você ainda não tem conversas. Mande uma mensagem para alguém e depois ligue.");
        g.abrir();
    }
    private void historico(MsgDados.Chamada da) {
        String outro = da.outro; long agora = System.currentTimeMillis();
        MsgGaveta g = new MsgGaveta(a, v, null);
        List<MsgDados.Chamada> l = new ArrayList<>(); int seg = 0;
        for (MsgDados.Chamada c : dados.chamadasVisiveis()) if (c.outro.equals(outro)) { l.add(c); seg += c.sit().seg; }
        MsgDados.Perfil p = dados.perfil(outro);
        ImageView foto = new ImageView(a); FotosLista.pintar(a, foto, p.foto, p.nome);
        LinearLayout.LayoutParams lf = v.lpm(v.px(78), v.px(78), 0, 6, 0, 8); lf.gravity = Gravity.CENTER_HORIZONTAL; g.corpo.addView(foto, lf);
        TextView nm = v.txt(20, v.texto, true); nm.setText(dados.nome(outro)); nm.setGravity(Gravity.CENTER); g.corpo.addView(nm, MsgVisual.lp(-1, -2));
        TextView r = v.txt(13.5f, v.sub, false); r.setGravity(Gravity.CENTER);
        r.setText(quantas(l.size()) + (seg >= 60 ? " · " + MsgTextos.duracaoCurta(seg) + " de conversa" : ""));
        g.corpo.addView(r, v.lpm(-1, -2, 16, 6, 16, 14));
        LinearLayout ac = v.fila(Gravity.CENTER); ac.setPadding(v.px(14), 0, v.px(14), v.px(6));
        MsgDados.Conv conv = dados.conversaDe(outro, da.conv); String idc = conv != null ? conv.id : da.conv;
        String[][] bs = {{"chat", "Mensagem"}, {"telefone", "Voz"}, {"videochamada", "Vídeo"}};
        for (int i = 0; i < 3; i++) {
            final int k = i;
            LinearLayout b = v.coluna(); b.setGravity(Gravity.CENTER); b.setBackground(v.tocavel(v.forma(v.escuro ? 0xFF202326 : 0xFFF0F3F5, 16), 16)); b.setPadding(0, v.px(11), 0, v.px(10));
            b.addView(v.icone(bs[i][0], MsgVisual.AZUL, 23)); TextView t = v.txt(13, v.texto, true); t.setText(bs[i][1]); b.addView(t, v.lpm(-2, -2, 0, 5, 0, 0));
            b.setOnClickListener(x -> { g.fechar(); if (k == 0) { if (!idc.isEmpty()) acoes.conversa(idc); } else ligar(idc, outro, k == 2); });
            LinearLayout.LayoutParams lb = MsgVisual.lp(0, -2, 1); lb.setMargins(v.px(4), 0, v.px(4), 0); ac.addView(b, lb);
        }
        g.corpo.addView(ac);
        // Um bloco por dia, com o resumo; o dia tocado já vem aberto. Tentativas iguais seguidas = uma linha (o mesmo do site).
        java.util.Map<String, List<MsgDados.Chamada>> dias = new java.util.LinkedHashMap<>();
        for (MsgDados.Chamada c : l) dias.computeIfAbsent(MsgTextos.diaDaChamada(c.em, agora), k -> new ArrayList<>()).add(c);
        String tocado = MsgTextos.diaDaChamada(da.em, agora);
        for (java.util.Map.Entry<String, List<MsgDados.Chamada>> d : dias.entrySet()) g.corpo.addView(blocoDoDia(d.getKey(), d.getValue(), d.getKey().equals(tocado)), v.lpm(-1, -2, 16, 8, 16, 0));
        g.linha("lixo", "Tirar do registro", null, 0, true, () -> dados.tirarChamadasDe(outro));
        g.abrir();
    }

    private static String quantas(int n) { return n + (n == 1 ? " chamada" : " chamadas"); }
    private View blocoDoDia(String dia, List<MsgDados.Chamada> l, boolean aberto) {
        LinearLayout bloco = v.coluna(); android.graphics.drawable.GradientDrawable fd = v.forma(0, 16); fd.setStroke(v.px(1), v.linha); bloco.setBackground(fd); int seg = 0, perd = 0; for (MsgDados.Chamada c : l) { MsgTextos.Situacao s = c.sit(); seg += s.seg; if (s.perdida) perd++; }
        LinearLayout top = v.fila(Gravity.CENTER_VERTICAL); top.setPadding(v.px(14), v.px(10), v.px(12), v.px(10)); top.setBackground(v.tocavel(null, 16)); LinearLayout tx = v.coluna(); TextView t1 = v.txt(15, v.texto, true); t1.setText(dia.substring(0, 1).toUpperCase() + dia.substring(1)); TextView t2 = v.txt(13, v.sub, false); t2.setText(quantas(l.size()) + (seg > 0 ? " · " + MsgTextos.duracao(seg) : "") + (perd > 0 ? " · " + perd + (perd == 1 ? " perdida" : " perdidas") : "")); tx.addView(t1); tx.addView(t2, v.lpm(-2, -2, 0, 2, 0, 0)); top.addView(tx, MsgVisual.lp(0, -2, 1)); ImageView st = v.icone("seta-baixo", v.sub, 20); top.addView(st); bloco.addView(top);
        LinearLayout corpo = v.coluna(); bloco.addView(corpo); corpo.setVisibility(aberto ? VISIBLE : GONE); st.setRotation(aberto ? 180 : 0); top.setContentDescription(t1.getText() + ", " + t2.getText());
        top.setOnClickListener(x -> { boolean a1 = corpo.getVisibility() != VISIBLE; corpo.setVisibility(a1 ? VISIBLE : GONE); st.animate().rotation(a1 ? 180 : 0).setDuration(160); });
        for (int i = 0; i < l.size(); ) {
            MsgDados.Chamada c = l.get(i), pri = c; MsgTextos.Situacao s = c.sit(); int n = 1;
            while (!s.falou && i + n < l.size()) { MsgDados.Chamada q = l.get(i + n); MsgTextos.Situacao z = q.sit(); if (z.falou || q.video != c.video || z.saiu != s.saiu || !z.estado.equals(s.estado)) break; pri = q; n++; }
            i += n;
            View fio = new View(a); fio.setBackgroundColor(v.linha); corpo.addView(fio, MsgVisual.lp(-1, Math.max(1, v.px(1) / 2)));
            LinearLayout f = v.fila(Gravity.CENTER_VERTICAL); f.setPadding(v.px(14), v.px(9), v.px(14), v.px(9)); f.addView(v.icone(c.video ? "videochamada" : "telefone", s.perdida ? v.perigo : v.texto, 20));
            LinearLayout q = v.coluna(); TextView nt = v.txt(15, s.perdida ? v.perigo : v.texto, true); nt.setText((c.video ? "Vídeo" : "Voz") + (n > 1 ? " (" + n + ")" : "")); q.addView(nt); LinearLayout l2 = v.fila(Gravity.CENTER_VERTICAL); l2.addView(v.icone(s.saiu ? "seta-saiu" : "seta-entrou", s.perdida ? v.perigo : MsgVisual.VERDE, 13)); TextView es = v.txt(13, v.sub, false); es.setText(s.perdida ? "Perdida" : (s.saiu ? "Feita · " : "Recebida · ") + s.estado); l2.addView(es, v.lpm(-2, -2, 4, 0, 0, 0)); q.addView(l2, v.lpm(-2, -2, 0, 2, 0, 0)); LinearLayout.LayoutParams lq = v.lpm(0, -2, 13, 0, 8, 0); lq.weight = 1; f.addView(q, lq);
            String h1 = MsgTextos.hora(pri.em), h2 = MsgTextos.hora(c.em); TextView hr = v.txt(13, v.sub, false); hr.setText(h1.equals(h2) ? h2 : h1 + " – " + h2); f.addView(hr); corpo.addView(f);
        }
        return bloco;
    }

    // ---------- linhas ----------
    private final class Adaptador extends BaseAdapter {
        @Override public int getCount() { return linhas.size(); }
        @Override public Object getItem(int i) { return linhas.get(i); }
        @Override public long getItemId(int i) { return i; }
        @Override public int getViewTypeCount() { return 8; }
        @Override public int getItemViewType(int i) {
            Object o = linhas.get(i);
            return o instanceof MsgDados.Conv ? 0 : o instanceof Grupo ? 1 : o instanceof Integer ? 2 : o instanceof JSONObject ? 3 : o == LINHA_NOTAS ? 4 : o == LINHA_PEDIDOS ? 5 : o == CAB_CHAMADAS ? 6 : 7;
        }
        @Override public boolean areAllItemsEnabled() { return false; }
        @Override public boolean isEnabled(int i) { int t = getItemViewType(i); return t != 2 && t != 6 && t != 7; }
        @Override public View getView(int i, View x, ViewGroup pai) {
            Object o = linhas.get(i);
            switch (getItemViewType(i)) {
                case 0: { Linha l = x != null ? (Linha) x.getTag() : new Linha(); l.conversa((MsgDados.Conv) o); return l.raiz; }
                case 1: { Linha l = x != null ? (Linha) x.getTag() : new Linha(); l.chamada((Grupo) o); return l.raiz; }
                case 2: return esqueleto(x);
                case 3: return faixa(null, "Suporte Help Floripa", ((JSONObject) o).optString("texto"), ((JSONObject) o).optInt("n"));
                case 4: { Linha l = x != null ? (Linha) x.getTag() : new Linha(); l.notas(); return l.raiz; }
                case 5: {
                    String p = dados.nome(pedidos.get(0).outro);
                    return faixa(pedidos, "Solicitações de mensagem", pedidos.size() == 1 ? p + " quer conversar com você" : p + " e mais " + (pedidos.size() - 1) + " querem conversar", pedidos.size());
                }
                case 6: return cabChamadas();
                default: {
                    TextView t = x instanceof TextView ? (TextView) x : v.txt(12, v.sub, true);
                    t.setText((String) o); t.setPadding(v.px(20), v.px(12), v.px(18), v.px(5));
                    return t;
                }
            }
        }
    }
    private View esqueleto(View x) {
        if (x != null) return x;
        LinearLayout l = v.fila(Gravity.CENTER_VERTICAL); l.setPadding(v.px(14), v.px(10), v.px(14), v.px(10));
        int c = v.escuro ? 0xFF16181A : 0xFFEEF2F5;
        View f = new View(a); f.setBackground(v.forma(c, 26)); l.addView(f, MsgVisual.lp(v.px(52), v.px(52)));
        LinearLayout m = v.coluna();
        View b1 = new View(a), b2 = new View(a); b1.setBackground(v.forma(c, 6)); b2.setBackground(v.forma(c, 6));
        m.addView(b1, MsgVisual.lp(v.px(130), v.px(13))); m.addView(b2, v.lpm(v.px(210), v.px(11), 0, 10, 0, 0));
        l.addView(m, v.lpm(0, -2, 13, 0, 0, 0)); ((LinearLayout.LayoutParams) m.getLayoutParams()).weight = 1;
        l.setContentDescription("Carregando");
        return l;
    }
    private View faixa(List<MsgDados.Conv> rostos, String tit, String txt, int n) {
        FrameLayout fora = new FrameLayout(a);
        LinearLayout l = v.fila(Gravity.CENTER_VERTICAL); l.setPadding(v.px(12), v.px(10), v.px(12), v.px(10));
        GradientDrawable g = v.forma(v.escuro ? 0xFF0B1418 : 0xFFF0FAFE, 16); g.setStroke(v.px(1), v.linha); l.setBackground(g);
        FrameLayout fs = new FrameLayout(a);
        int k = rostos == null ? 1 : Math.min(3, rostos.size());
        for (int i = 0; i < k; i++) {
            ImageView f = new ImageView(a);
            if (rostos == null) f.setImageResource(R.mipmap.ic_launcher_round); else { MsgDados.Perfil p = dados.perfil(rostos.get(i).outro); FotosLista.pintar(a, f, p.foto, p.nome); }
            LayoutParams lf = new LayoutParams(v.px(36), v.px(36)); lf.leftMargin = v.px(22 * i); fs.addView(f, lf);
        }
        l.addView(fs, MsgVisual.lp(-2, -2));
        LinearLayout t = v.coluna();
        TextView t1 = v.umaLinha(v.txt(14.5f, v.texto, true)), t2 = v.umaLinha(v.txt(12.5f, v.sub, false)); t1.setText(tit); t2.setText(txt);
        t.addView(t1); t.addView(t2, v.lpm(-1, -2, 0, 4, 0, 0)); l.addView(t, v.lpm(0, -2, 12, 0, 8, 0)); ((LinearLayout.LayoutParams) t.getLayoutParams()).weight = 1;
        TextView q = v.numero(20); q.setText(MsgTextos.n(n)); l.addView(q, MsgVisual.lp(-2, v.px(20)));
        LayoutParams lf = new LayoutParams(-1, -2); lf.setMargins(v.px(10), v.px(2), v.px(10), v.px(6)); fora.addView(l, lf);
        return fora;
    }
    private View cabChamadas() {
        LinearLayout l = v.fila(Gravity.CENTER_VERTICAL); l.setPadding(v.px(18), v.px(8), v.px(8), 0);
        LinearLayout t = v.coluna();
        TextView t1 = v.txt(18, v.texto, true); t1.setText(soPerdidas ? "Perdidas" : "Recentes"); ViewCompat.setAccessibilityHeading(t1, true); t.addView(t1);
        int n = 0, seg = 0; long de = System.currentTimeMillis() - 7 * 86400000L;
        for (MsgDados.Chamada c : dados.chamadasVisiveis()) if (c.em > de) { n++; seg += c.sit().seg; }
        TextView t2 = v.txt(13, soPerdidas ? MsgVisual.AZUL : v.sub, soPerdidas);
        t2.setText(soPerdidas ? "Ver todas as chamadas" : n == 0 ? "" : "Nesta semana: " + n + (n == 1 ? " chamada" : " chamadas") + (seg >= 60 ? " · " + MsgTextos.duracaoCurta(seg) + " de conversa" : ""));
        if (soPerdidas) t2.setOnClickListener(x -> { soPerdidas = false; pintar(); });
        if (t2.length() > 0) t.addView(t2, v.lpm(-2, -2, 0, 4, 0, 0));
        l.addView(t, MsgVisual.lp(0, -2, 1));
        l.addView(v.botao("mais", "Opções das chamadas", v.texto, 44, 22, x -> opcoesChamadas()));
        return l;
    }

    private final class Linha {
        final LinearLayout raiz = v.fila(Gravity.CENTER_VERTICAL), meta = v.fila(Gravity.CENTER_VERTICAL);
        final ImageView foto = new ImageView(a), selo, pin, mudo, pv, pv2, tipoIc, marca;
        final ImageView acao;
        final View bola = new View(a);
        final TextView nome = v.umaLinha(v.txt(15.5f, v.texto, true)), tipo = v.umaLinha(v.txt(12, v.sub, true)), hora = v.txt(11.5f, v.sub, true),
            antes = v.umaLinha(v.txt(13.5f, v.sub, true)), previa = v.umaLinha(v.txt(13.5f, v.sub, false)), badge = v.numero(22);
        Linha() {
            raiz.setTag(this); raiz.setPadding(v.px(14), v.px(9), v.px(14), v.px(9)); raiz.setMinimumHeight(v.px(72));
            FrameLayout f = new FrameLayout(a);
            f.addView(foto, new LayoutParams(v.px(52), v.px(52)));
            GradientDrawable gb = v.forma(MsgVisual.VERDE, 9); gb.setStroke(v.px(3), v.fundo); bola.setBackground(gb);
            f.addView(bola, new LayoutParams(v.px(18), v.px(18), Gravity.BOTTOM | Gravity.END));
            tipoIc = new ImageView(a); tipoIc.setPadding(v.px(5), v.px(5), v.px(5), v.px(5)); f.addView(tipoIc, new LayoutParams(v.px(22), v.px(22), Gravity.BOTTOM | Gravity.END));
            marca = new ImageView(a); marca.setPadding(v.px(4), v.px(4), v.px(4), v.px(4)); f.addView(marca, new LayoutParams(v.px(22), v.px(22), Gravity.BOTTOM | Gravity.END));
            raiz.addView(f, MsgVisual.lp(v.px(54), v.px(54)));
            LinearLayout m = v.coluna(), l2 = v.fila(Gravity.CENTER_VERTICAL), g = v.fila(Gravity.CENTER_VERTICAL);
            // O nome encolhe com "…"; selo, alfinete, sino e hora ficam sempre inteiros.
            g.addView(nome, MsgVisual.lp(-2, -2, 1));
            selo = v.icone("selo", MsgVisual.AZUL, 16); pin = v.icone("pin", v.sub, 14); mudo = v.icone("sino-off", v.sub, 14);
            for (ImageView i : new ImageView[]{selo, pin, mudo}) { ((LinearLayout.LayoutParams) i.getLayoutParams()).leftMargin = v.px(4); g.addView(i); }
            g.addView(tipo, v.lpm(-2, -2, 6, 0, 0, 0));
            android.widget.RelativeLayout l1 = new android.widget.RelativeLayout(a);
            hora.setId(View.generateViewId()); hora.setPadding(v.px(8), 0, 0, 0);
            android.widget.RelativeLayout.LayoutParams lh = new android.widget.RelativeLayout.LayoutParams(-2, -2), lg = new android.widget.RelativeLayout.LayoutParams(-2, -2);
            lh.addRule(android.widget.RelativeLayout.ALIGN_PARENT_END); lh.addRule(android.widget.RelativeLayout.CENTER_VERTICAL); l1.addView(hora, lh);
            lg.addRule(android.widget.RelativeLayout.START_OF, hora.getId()); lg.addRule(android.widget.RelativeLayout.ALIGN_PARENT_START); lg.addRule(android.widget.RelativeLayout.CENTER_VERTICAL);
            // Dentro da caixa que ocupa o que sobra, o grupo fica do tamanho dele (selo e alfinete colados no nome).
            FrameLayout cg = new FrameLayout(a); cg.addView(g, new LayoutParams(-2, -2, Gravity.START | Gravity.CENTER_VERTICAL)); l1.addView(cg, lg);
            for (ImageView i : new ImageView[]{pv = v.icone("check", v.sub, 16), pv2 = v.icone("check", v.sub, 16)}) ((LinearLayout.LayoutParams) i.getLayoutParams()).rightMargin = v.px(4);
            l2.addView(pv); l2.addView(antes); l2.addView(pv2); l2.addView(previa, MsgVisual.lp(0, -2, 1)); l2.addView(badge, v.lpm(-2, v.px(22), 8, 0, 0, 0));
            l2.setMinimumHeight(v.px(22));
            m.addView(l1); m.addView(l2, v.lpm(-1, -2, 0, 3, 0, 0)); m.addView(meta, v.lpm(-1, -2, 0, 4, 0, 0));
            raiz.addView(m, v.lpm(0, -2, 12, 0, 0, 0)); ((LinearLayout.LayoutParams) m.getLayoutParams()).weight = 1;
            acao = v.botao("telefone", "", MsgVisual.AZUL, 46, 22, null); acao.setFocusable(false); raiz.addView(acao);
        }
        private void limpar() {
            for (View x : new View[]{bola, tipoIc, marca, selo, pin, mudo, tipo, pv, pv2, antes, badge, meta, acao}) x.setVisibility(GONE);
            nome.setTextColor(v.texto); hora.setTextColor(v.sub); previa.setTextColor(v.sub); previa.setTypeface(null, 0); foto.setScaleX(1); foto.setScaleY(1); antes.setTypeface(null, android.graphics.Typeface.BOLD);
            fundo(0);
        }
        private void fundo(int cor) { GradientDrawable g = v.forma(cor, 16); raiz.setBackground(v.tocavel(g, 16)); }
        private void mostra(View x, boolean sim) { x.setVisibility(sim ? VISIBLE : GONE); }

        void conversa(MsgDados.Conv c) {
            limpar();
            MsgDados.Perfil p = dados.perfil(c.outro);
            boolean nl = c.naoLida() && !dados.lendoAgora(c), sel = !marcadas.isEmpty(), on = marcadas.contains(c.id);
            nome.setText(dados.nome(c.outro)); FotosLista.pintar(a, foto, p.foto, p.nome);
            mostra(selo, p.verificado); mostra(pin, c.fixada); mostra(mudo, c.silenciada);
            String[] t = MsgTextos.TIPO.get(c.tipo);
            if (t != null) {
                int cor = android.graphics.Color.parseColor(t[2]);
                mostra(tipo, true); tipo.setText("· " + t[1]); tipo.setTextColor(cor);
                if (!sel) { mostra(tipoIc, true); GradientDrawable g = v.forma(cor, 11); g.setStroke(v.px(2), v.fundo); tipoIc.setBackground(g); tipoIc.setImageDrawable(new IconeMsg(t[3], 0xFFFFFFFF, 2.4f)); }
            }
            mostra(bola, !sel && t == null && dados.mostrarOnline && dados.online.contains(c.outro) && !dados.bloqueado(c.outro));
            if (sel) {
                mostra(marca, true); GradientDrawable g = v.forma(on ? MsgVisual.AZUL : v.fundo, 11); g.setStroke(v.px(2), on ? v.fundo : v.sub); marca.setBackground(g);
                marca.setImageDrawable(on ? new IconeMsg("check", 0xFFFFFFFF, 3f) : null);
                if (on) { foto.setScaleX(.92f); foto.setScaleY(.92f); }
            }
            fundo(on ? v.marcada : nl ? v.naoLida : 0);
            hora.setText(MsgTextos.quando(c.atualizado, System.currentTimeMillis())); if (nl) hora.setTextColor(MsgVisual.AZUL);
            String rasc = dados.daPagina("rascunhos", c.id), estado = "";
            if (dados.estaDigitando(c)) { previa.setText("digitando…"); previa.setTextColor(MsgVisual.AZUL); }
            else if (!rasc.isEmpty()) { mostra(antes, true); antes.setText("Rascunho: "); antes.setTextColor(MsgVisual.AZUL); previa.setText(rasc); }
            else if (c.pedidoParaMim) previa.setText("Quer conversar com você");
            else {
                boolean sumiu = c.atualizado > 0 && String.valueOf(c.atualizado).equals(dados.daPagina("previasOcultas", c.id));
                MsgTextos.Previa r = MsgTextos.previa(c.ultima);
                if (sumiu) { r = new MsgTextos.Previa(); r.texto = "Você apagou a última mensagem"; }
                String ic = r.icone, tx = r.texto; int cor = "perdida".equals(r.tom) ? v.perigo : nl ? v.texto : v.sub;
                if (c.minhaUltima && !c.ultima.isEmpty() && !MsgTextos.ehLigacao(c.ultima)) {
                    boolean lida = dados.leitura && c.lidoOutro >= c.atualizado; // só o que importa: saindo (relógio) ou já vista (olho)
                    estado = c.saindo ? "Enviando" : lida ? "Vista" : "";
                    if (!estado.isEmpty()) { mostra(pv, true); pv.setImageDrawable(new IconeMsg(c.saindo ? "relogio" : "olho-visto", v.sub, 2.1f)); }
                    if (!sumiu) { // quem mandou fui eu: "Você: " antes (e o ícone do tipo depois dele)
                        String[] m = MsgTextos.minha(tx); tx = m[1];
                        if (!m[0].isEmpty()) { mostra(antes, true); antes.setText(m[0]); antes.setTextColor(v.sub); antes.setTypeface(null, android.graphics.Typeface.NORMAL); estado = estado.isEmpty() ? "Você" : "Você, " + estado; }
                    }
                    if (!ic.isEmpty()) { mostra(pv2, true); pv2.setImageDrawable(new IconeMsg(ic, cor)); }
                } else if (!ic.isEmpty()) { mostra(pv, true); pv.setImageDrawable(new IconeMsg(ic, cor)); }
                previa.setText(tx); previa.setTextColor(cor);
                if ("nova".equals(r.tom) || "apagada".equals(r.tom)) previa.setTypeface(null, android.graphics.Typeface.ITALIC); else if (nl) previa.setTypeface(null, android.graphics.Typeface.BOLD);
            }
            if (nl) {
                long n = dados.naoLidas(c); mostra(badge, true);
                badge.setText(n > 0 ? MsgTextos.n(n) : ""); badge.setMinWidth(v.px(n > 0 ? 22 : 12)); badge.getLayoutParams().height = v.px(n > 0 ? 22 : 12); badge.setPadding(n > 0 ? v.px(6) : 0, 0, n > 0 ? v.px(6) : 0, 0);
            }
            JSONObject et = dados.pagina.optJSONObject("etiquetas"); JSONArray es = et != null && "negocios".equals(dados.modo(c)) ? et.optJSONArray(c.outro) : null;
            if (es != null && es.length() > 0) {
                meta.removeAllViews(); mostra(meta, true);
                for (int i = 0; i < Math.min(3, es.length()); i++) { TextView e = v.umaLinha(v.txt(11, v.texto, false)); e.setText(es.optString(i)); e.setPadding(v.px(7), v.px(2), v.px(7), v.px(2)); GradientDrawable g = v.forma(v.painel, 9); g.setStroke(1, v.linha); e.setBackground(g); meta.addView(e, v.lpm(-2, -2, 0, 0, 6, 0)); }
            }
            raiz.setContentDescription(nome.getText() + (t != null ? ", " + t[1] : "") + (nl ? ", não lida" : "") + (on ? ", selecionada" : "") + ". " + (estado.isEmpty() ? "" : estado + ": ") + previa.getText() + ". " + hora.getText());
        }
        void notas() {
            limpar();
            JSONObject n = dados.pagina.optJSONObject("notas"); if (n == null) n = new JSONObject();
            nome.setText("Notas"); foto.setImageBitmap(FotosLista.redondaDoApp(a, R.drawable.notas_avatar));
            mostra(tipo, true); tipo.setText("Só você"); tipo.setTextColor(MsgVisual.AZUL);
            hora.setText(MsgTextos.quando(n.optLong("em"), System.currentTimeMillis()));
            int atr = n.optInt("atrasadas"), tar = n.optInt("tarefas"); String l = n.optString("linha");
            if (atr > 0) { mostra(antes, true); antes.setText(atr + (atr == 1 ? " atrasada · " : " atrasadas · ")); antes.setTextColor(v.perigo); }
            previa.setText(l.isEmpty() ? "Anotações, listas e ideias" : l);
            mostra(acao, true); acao.setImageDrawable(new IconeMsg("pin", v.sub)); acao.setContentDescription("Tirar as Notas da lista");
            acao.setOnClickListener(x -> MsgGaveta.perguntar(a, v, "Tirar as Notas da lista?", "Suas notas continuam guardadas. Para pôr de volta: Configurações → Atalho para as Notas.", "Tirar da lista", false, acoes::tirarNotas));
            raiz.setContentDescription("Notas, só você vê" + (tar > 0 ? ", " + tar + (tar == 1 ? " tarefa aberta" : " tarefas abertas") : ""));
        }
        void chamada(Grupo g) {
            limpar();
            MsgDados.Chamada c = g.l.get(0); MsgTextos.Situacao s = c.sit(); MsgDados.Perfil p = dados.perfil(c.outro);
            int perd = 0; boolean nova = false;
            for (MsgDados.Chamada x : g.l) if (x.sit().perdida) { perd++; nova |= x.em > vistoVisita; }
            nome.setText(dados.nome(c.outro)); if (s.perdida) nome.setTextColor(v.perigo);
            FotosLista.pintar(a, foto, p.foto, p.nome); hora.setText("");
            mostra(pv, true); pv.setImageDrawable(new IconeMsg(s.saiu ? "seta-saiu" : "seta-entrou", s.perdida ? v.perigo : MsgVisual.VERDE, 2.3f));
            String est = s.falou ? s.estado : s.perdida ? "Perdida" : s.estado; int n = g.l.size();
            previa.setText(MsgTextos.hora(c.em) + " · " + (n == 1 ? est : n + " chamadas" + (perd > 0 ? " · " + perd + (perd == 1 ? " perdida" : " perdidas") : "")));
            if (nova) fundo(v.naoLida);
            mostra(acao, true); acao.setImageDrawable(new IconeMsg(c.video ? "videochamada" : "telefone", MsgVisual.AZUL));
            acao.setContentDescription((c.video ? "Chamada de vídeo para " : "Chamada de voz para ") + nome.getText());
            acao.setOnClickListener(x -> ligar(c.conv, c.outro, c.video));
            raiz.setContentDescription(nome.getText() + ", " + g.l.size() + (g.l.size() == 1 ? " chamada" : " chamadas") + ", a última " + (c.video ? "de vídeo" : "de voz") + ": " + previa.getText() + ". Ver histórico");
        }
    }

    // ---------- dedo para o lado = as abas de cima: Pessoal | Negócios | Chamadas (26/12/2026; a barra de baixo troca só no toque) ----------
    private String vizinha(int lado) { List<String> l = dados.temNegocio() ? Arrays.asList("pessoal", "negocios", "chamadas") : Arrays.asList("pessoal", "chamadas"); int i = l.indexOf(modo) - lado; return i >= 0 && i < l.size() ? l.get(i) : null; }
    private void andar(float dx) { lista.setTranslationX(dx); lista.setAlpha(1 - .45f * Math.min(1, Math.abs(dx) / Math.max(1, getWidth()))); }
    /** Pelo relógio: vale com as animações do celular desligadas. */
    private void levar(float de, float ate, int ms, Runnable fim) { final long t0 = android.os.SystemClock.uptimeMillis(); post(new Runnable() { @Override public void run() { float t = Math.min(1, (android.os.SystemClock.uptimeMillis() - t0) / (float) ms); andar(de + (ate - de) * (1 - (1 - t) * (1 - t))); if (t < 1) postOnAnimation(this); else if (fim != null) fim.run(); } }); }
    private float x0, y0; private int lado; private boolean solto; private VelocityTracker vel;
    @Override public boolean onInterceptTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                x0 = e.getRawX(); y0 = e.getRawY(); lado = 0;
                // A beirada é do "voltar" do celular; a fileira de filtros rola para o lado.
                int[] p = new int[2]; chipsRolam.getLocationOnScreen(p);
                boolean nosChips = chipsRolam.getVisibility() == VISIBLE && y0 >= p[1] && y0 < p[1] + chipsRolam.getHeight();
                solto = !marcadas.isEmpty() || nosChips || x0 < v.px(24) || x0 > getResources().getDisplayMetrics().widthPixels - v.px(24);
                if (vel != null) vel.recycle();
                vel = VelocityTracker.obtain();
                break;
            case MotionEvent.ACTION_POINTER_DOWN: solto = true; break;
            case MotionEvent.ACTION_MOVE:
                if (solto || lado != 0) break;
                float dx = e.getRawX() - x0, dy = e.getRawY() - y0;
                if (Math.abs(dy) > v.px(10) && Math.abs(dy) >= Math.abs(dx)) { solto = true; break; }
                if (Math.abs(dx) > v.px(12) && Math.abs(dx) > Math.abs(dy) * 1.4f) {
                    lado = dx > 0 ? 1 : -1;
                    if (vizinha(lado) == null) { lado = 0; solto = true; break; }
                    x0 = e.getRawX(); recolherTeclado();
                    return true;
                }
        }
        return false;
    }
    @Override public boolean onTouchEvent(MotionEvent e) {
        if (lado == 0) return super.onTouchEvent(e);
        MotionEvent t = MotionEvent.obtain(e); t.setLocation(e.getRawX(), e.getRawY()); vel.addMovement(t); t.recycle(); // a tela anda junto: conta pelo vidro
        float dx = e.getRawX() - x0; dx = lado > 0 ? Math.max(0, dx) : Math.min(0, dx);
        int q = e.getActionMasked();
        if (q == MotionEvent.ACTION_MOVE) andar(dx);
        else if (q == MotionEvent.ACTION_UP || q == MotionEvent.ACTION_CANCEL) {
            vel.computeCurrentVelocity(1); float vx = vel.getXVelocity();
            boolean vai = q == MotionEvent.ACTION_UP && (Math.abs(dx) > getWidth() / 3f && vx * lado > -.2f || vx * lado > .45f * v.dp && Math.abs(dx) > v.px(30));
            String id = vizinha(lado); int s = lado; lado = 0;
            if (vai && id != null) levar(dx, s * getWidth(), 150, () -> { trocar(id); levar(-s * getWidth() * .35f, 0, 200, null); }); else levar(dx, 0, 200, null);
        }
        return true;
    }
}
