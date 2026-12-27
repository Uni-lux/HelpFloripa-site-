package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.text.Editable;
import android.text.InputFilter;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.Base64;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * O editor do Flash desenhado pelo app (26/12/2026). Mostra o que a página manda (flash-nativo.js) e devolve o que a pessoa fez; quem decide (limites, menções,
 * rascunho, publicar) é a página, e os painéis dela (figurinhas, quem vê...) abrem por cima, com esta tela parada atrás.
 */
final class EditorFlash extends FrameLayout implements EditorPalco.Ao {
    interface Acoes { void manda(JSONObject o, boolean comToque); }
    static final int LETRAS = 6;
    private static final String FIGURINHA = "M14.5,20 H7 A3,3 0 0,1 4,17 V7 A3,3 0 0,1 7,4 H17 A3,3 0 0,1 20,7 V14.5 Z M14.5,20 V17.5 A3,3 0 0,1 17.5,14.5 H20 M8.8,9.5 V10.2 M15.2,9.5 V10.2 M8.7,13.6 A4,4 0 0,0 14,14.6", LAPIS = "M4,20 L5,15.8 L15.6,5.2 A2,2 0 0,1 18.4,5.2 L18.8,5.6 A2,2 0 0,1 18.8,8.4 L8.2,19 Z M14,6.8 L17.2,10",
        LIXO = "M5,7 H19 M9.5,7 V4.5 H14.5 V7 M7,7 L8,20 H16 L17,7 M10.5,10.5 V16.5 M13.5,10.5 V16.5", DESFAZER = "M9,14 L4,9 L9,4 M4,9 H14.5 A5.5,5.5 0 0,1 14.5,20 H11", REFAZER = "M15,14 L20,9 L15,4 M20,9 H9.5 A5.5,5.5 0 0,0 9.5,20 H13", RASCUNHO = "M6,3.5 H14 L18.5,8 V20.5 H6 Z M14,3.5 V8 H18.5 M9,13 H15.5 M9,16.5 H13",
        GENTE = "M9,11.2 A3.3,3.3 0 1,0 9,4.6 A3.3,3.3 0 1,0 9,11.2 M2.8,19.5 C2.8,16 5.6,14.2 9,14.2 C12.4,14.2 15.2,16 15.2,19.5 M16,11 A3,3 0 1,0 15.4,5.2 M17.6,14.4 C19.8,14.9 21.2,16.6 21.2,19.2", ESTRELA = "M12,3.800 L14.5,9 L20.2,9.8 L16.1,13.8 L17.1,19.4 L12,16.7 L6.9,19.4 L7.9,13.8 L3.800,9.8 L9.5,9 Z", ALVO = "M12,4 A8,8 0 1,0 12,20 A8,8 0 1,0 12,4 M12,8.500 A3.5,3.5 0 1,0 12,15.5 A3.5,3.5 0 1,0 12,8.500",
        ESQ = "M4,6 H20 M4,12 H14 M4,18 H18", MEIO = "M4,6 H20 M7,12 H17 M5,18 H19", DIR = "M4,6 H20 M10,12 H20 M6,18 H20", MARCADOR = "M6,15 L13,8 L17,12 L10,19 H6 Z M13,8 L15.5,5.5 L19.5,9.5 L17,12 M4,21.5 H13", NEON = "M5,19 C9,18 10,13 13,10 C16,7 19,7 19,7 M19,5.4 A1.6,1.6 0 1,0 19,8.6 A1.6,1.6 0 1,0 19,5.4", BORRACHA = "M8,20 H19 M5.5,15.5 L13.5,7.5 L18.5,12.5 L12,19 H9 Z", TESOURA = "M6,8.5 A2.5,2.5 0 1,0 6,3.500 A2.5,2.5 0 1,0 6,8.5 M6,20.5 A2.5,2.5 0 1,0 6,15.5 A2.5,2.5 0 1,0 6,20.5 M8,7.6 L20,18 M8,16.4 L20,6";
    private static final ExecutorService FUNDO = Executors.newSingleThreadExecutor();
    private final Activity a; private final Acoes ao; private final float dp; private final int[] cores; private final JSONArray nomesLetras;
    private final EditorPalco palco; private final Paint preto = new Paint();
    private final LinearLayout alto, coluna, barra, tira, filtros, sug, vazio; private final HorizontalScrollView rolaTira, rolaFiltros, rolaSug, rolaChips; private final LinearLayout chips;
    private final ImageButton fechar, salvar, desfaz, refaz, lixo; private final TextView selo, rasc, quem, publicar, nomeFiltro, aviso, mFoto, mTexto; private final Campo legenda, area;
    private JSONObject e = new JSONObject(); private String pecas = "", tiraFoi = "", eraDesf = ""; private boolean solto, parada, movendo, comecou; private int hMax, wFoi; private boolean teclado;
    private int[] r = {0, 0, 1, 1}; private String medidas = "";

    EditorFlash(Activity a, Acoes ao, JSONArray cores, JSONArray letras) {
        super(a); this.a = a; this.ao = ao; dp = a.getResources().getDisplayMetrics().density; nomesLetras = letras; this.cores = new int[cores.length()]; for (int i = 0; i < this.cores.length; i++) this.cores[i] = cor(cores.optString(i), Color.WHITE);
        setWillNotDraw(false); setClickable(true); if (Build.VERSION.SDK_INT >= 26) setDefaultFocusHighlightEnabled(false); /* com teclado de verdade o Android escurecia a tela toda */ preto.setColor(0xFF000000); setLayerType(LAYER_TYPE_HARDWARE, null);
        palco = new EditorPalco(a, this); addView(palco);
        area = new Campo(220, "Escreva algo..."); area.setGravity(Gravity.CENTER); area.setMinLines(1); palco.addView(area, new LayoutParams(-1, -2, Gravity.CENTER)); palco.area = area; area.setVisibility(GONE); area.mudou = () -> { ajustarArea(); envia("escreveu", "t", area.getText().toString()); };
        coluna = linha(LinearLayout.VERTICAL); addView(coluna, new LayoutParams(-2, -2));
        alto = linha(LinearLayout.HORIZONTAL); fechar = bot(TelaMidia.FECHAR, "Fechar", v -> envia("botao", "b", "x")); salvar = bot(RASCUNHO, "Salvar como rascunho", v -> envia("botao", "b", "salvar")); alto.addView(fechar, lado(44, 44, 0)); alto.addView(salvar, lado(44, 44, 6)); addView(alto, new LayoutParams(-2, -2));
        LinearLayout h = linha(LinearLayout.HORIZONTAL); h.setTag("hist"); desfaz = bot(DESFAZER, "Desfazer", v -> { eraDesf = hist("d"); envia("desfazer"); if (!eraDesf.isEmpty()) aviso("Desfeito: " + eraDesf); }); refaz = bot(REFAZER, "Refazer", v -> { String x = hist("r"); envia("refazer"); if (!x.isEmpty()) aviso("Refeito: " + x); }); h.addView(desfaz, lado(44, 44, 0)); h.addView(refaz, lado(44, 44, 6)); alto.addView(h, lado(-2, 44, 6));
        selo = pilula("", null); rasc = pilula("", v -> envia("botao", "b", "rasc")); addView(selo, new LayoutParams(-2, px(34))); addView(rasc, new LayoutParams(-2, px(40)));
        legenda = new Campo(150, "Adicionar legenda..."); legenda.setSingleLine(true); legenda.setImeOptions(EditorInfo.IME_ACTION_DONE); legenda.setTextSize(15); legenda.setPadding(px(14), 0, px(14), 0); legenda.setBackground(TelaMidia.forma(0x5C000000, px(14))); legenda.mudou = () -> envia("legenda", "t", legenda.getText().toString()); addView(legenda, new LayoutParams(-1, px(44)));
        vazio = linha(LinearLayout.HORIZONTAL); TextView cm = TelaMidia.botaoTexto(a, "Câmera", true, v -> toque("camera")); cm.setTextColor(0xFF0B0D0F); cm.setBackground(TelaMidia.toque(TelaMidia.forma(Color.WHITE, px(24)), px(24))); vazio.addView(cm); View g = TelaMidia.botaoTexto(a, "Galeria", false, v -> toque("galeria")); vazio.addView(g, lado(-2, -2, 10)); addView(vazio, new LayoutParams(-2, -2));
        filtros = linha(LinearLayout.HORIZONTAL); rolaFiltros = rolo(filtros); rolaFiltros.setVisibility(GONE); rolaFiltros.setPadding(px(10), px(16), px(10), px(6)); rolaFiltros.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0, 0x73000000, 0x73000000})); addView(rolaFiltros, new LayoutParams(-1, -2));
        tira = linha(LinearLayout.HORIZONTAL); rolaTira = rolo(tira); addView(rolaTira, new LayoutParams(-1, px(62))); chips = linha(LinearLayout.HORIZONTAL); rolaChips = rolo(chips); addView(rolaChips, new LayoutParams(-1, px(44)));
        barra = linha(LinearLayout.HORIZONTAL); barra.setGravity(Gravity.CENTER_VERTICAL); barra.setPadding(px(10), 0, px(10), 0);
        mFoto = aba("Foto", "foto"); mTexto = aba("Aa  Texto", "texto"); barra.addView(mFoto, lado(-2, 44, 0)); barra.addView(mTexto, lado(-2, 44, 0));
        quem = TelaMidia.texto(a, "Todos", 14.5f, Color.WHITE, true); quem.setGravity(Gravity.CENTER_VERTICAL); quem.setCompoundDrawablePadding(px(7)); quem.setPadding(px(14), 0, px(16), 0); quem.setBackground(TelaMidia.toque(TelaMidia.forma(0x1FFFFFFF, px(23)), px(23))); quem.setOnClickListener(v -> envia("botao", "b", "quem")); barra.addView(quem, lado(-2, 46, 0));
        View meio = new View(a); LinearLayout.LayoutParams ml = new LinearLayout.LayoutParams(0, 1, 1); ml.leftMargin = px(8); barra.addView(meio, ml); publicar = TelaMidia.texto(a, "Compartilhar", 15, 0xFF0B0D0F, true); publicar.setGravity(Gravity.CENTER); publicar.setPadding(px(20), 0, px(20), 0); publicar.setOnClickListener(v -> envia("botao", "b", "publicar")); barra.addView(publicar, lado(-2, 46, 0)); addView(barra, new LayoutParams(-1, px(64)));
        lixo = bot(LIXO, "Apagar", null); lixo.setClickable(false); lixo.setVisibility(GONE); lixo.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); addView(lixo, new LayoutParams(px(56), px(56)));
        nomeFiltro = TelaMidia.texto(a, "", 26, Color.WHITE, true); nomeFiltro.setShadowLayer(8 * dp, 0, 0, 0x99000000); nomeFiltro.setAlpha(0); nomeFiltro.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); addView(nomeFiltro, new LayoutParams(-2, -2));
        sug = linha(LinearLayout.HORIZONTAL); rolaSug = rolo(sug); rolaSug.setBackgroundColor(0xE6101316); rolaSug.setVisibility(GONE); addView(rolaSug, new LayoutParams(-1, px(56)));
        aviso = TelaMidia.texto(a, "", 14, Color.WHITE, false); aviso.setGravity(Gravity.CENTER); aviso.setPadding(px(18), px(11), px(18), px(11)); GradientDrawable f = TelaMidia.forma(0xF0202427, px(20)); f.setStroke(px(1), 0x26FFFFFF); aviso.setBackground(f); aviso.setVisibility(GONE); aviso.setElevation(px(12)); aviso.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE); addView(aviso, new LayoutParams(-2, -2));
        for (View v : new View[]{selo, rasc, legenda, vazio, rolaTira, rolaChips, salvar}) v.setVisibility(GONE);
        alto.setVisibility(INVISIBLE); barra.setVisibility(INVISIBLE); // vazios até a página mandar o estado (apareciam "Foto · Aa Texto" e desfazer por um instante)
    }

    // ---------- peças ----------
    private int px(float v) { return Math.round(v * dp); }
    private LinearLayout linha(int o) { LinearLayout l = new LinearLayout(a); l.setOrientation(o); return l; }
    private LinearLayout.LayoutParams lado(int w, int h, int esq) { LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(w < 0 ? w : px(w), h < 0 ? h : px(h)); l.leftMargin = px(esq); return l; }
    private HorizontalScrollView rolo(View v) { HorizontalScrollView h = new HorizontalScrollView(a); h.setHorizontalScrollBarEnabled(false); h.setClipToPadding(false); h.setPadding(px(10), 0, px(10), 0); h.addView(v, new FrameLayout.LayoutParams(-2, -1)); return h; }
    private ImageButton bot(String ic, String nome, OnClickListener q) { ImageButton b = TelaMidia.botao(a, ic, nome, q); b.setBackground(TelaMidia.toque(TelaMidia.forma(0x5C000000, px(24)), px(24))); return b; }
    private TextView pilula(String t, OnClickListener q) { TextView v = TelaMidia.texto(a, t, 13, Color.WHITE, true); v.setGravity(Gravity.CENTER); v.setPadding(px(14), 0, px(14), 0); v.setBackground(TelaMidia.toque(TelaMidia.forma(0x8C000000, px(20)), px(20))); if (q != null) v.setOnClickListener(q); return v; }
    private TextView aba(String t, String b) { TextView v = TelaMidia.texto(a, t, 14.5f, Color.WHITE, true); v.setGravity(Gravity.CENTER); v.setPadding(px(14), 0, px(14), 0); v.setOnClickListener(q -> envia("botao", "b", b)); return v; }
    static int cor(String c, int reserva) { try { return Color.parseColor(c); } catch (RuntimeException x) { return reserva; } }
    static String hex(int c) { return String.format(java.util.Locale.ROOT, "#%06x", c & 0xFFFFFF); }
    private static boolean clara(int c) { String h = hex(c); return h.equals("#ffffff") || h.equals("#ffd60a") || h.equals("#38ef7d"); }
    /** As 6 letras do Flash (stories.js, LETRAS), pelo nome que o navegador do Android usa para cada uma. */
    static Typeface letra(int n) {
        switch (n) {
            case 1: return Typeface.create("serif", Typeface.BOLD_ITALIC);
            case 3: return Typeface.create("serif-monospace", Typeface.BOLD);
            case 4: return Build.VERSION.SDK_INT >= 28 ? Typeface.create(Typeface.create("sans-serif-condensed", Typeface.BOLD), 900, false) : Typeface.create("sans-serif-condensed", Typeface.BOLD);
            case 5: return Typeface.create("cursive", Typeface.BOLD);
            default: return Build.VERSION.SDK_INT >= 28 ? Typeface.create(Typeface.SANS_SERIF, 800, false) : Typeface.DEFAULT_BOLD;
        }
    }
    private void envia(String acao, Object... kv) { if (solto) return; JSONObject o = new JSONObject(); try { o.put("acao", acao); for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (JSONException x) { return; } ao.manda(o, false); }
    private void toque(String b) { if (solto) return; try { ao.manda(new JSONObject().put("acao", "botao").put("b", b), true); } catch (JSONException ignored) {} }
    private String hist(String k) { JSONObject h = e.optJSONObject("hist"); return h == null ? "" : h.optString(k); }

    /** Campo de escrever: o voltar com o teclado aberto fecha o teclado (e a janela de texto, se for ela). */
    final class Campo extends EditText {
        Runnable mudou = () -> {}; boolean dePagina;
        Campo(int max, String dica) {
            super(a); setHint(dica); setHintTextColor(0xB3FFFFFF); setTextColor(Color.WHITE); setBackground(null); setFilters(new InputFilter[]{new InputFilter.LengthFilter(max)}); setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_AUTO_CORRECT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            addTextChangedListener(new TextWatcher() { @Override public void beforeTextChanged(CharSequence s, int i, int b, int c) {} @Override public void onTextChanged(CharSequence s, int i, int b, int c) {} @Override public void afterTextChanged(Editable s) { if (dePagina) return; mudou.run(); arroba(Campo.this); } });
            setOnEditorActionListener((v, id, ev) -> { if (id == EditorInfo.IME_ACTION_DONE) { largarTeclado(); return true; } return false; });
        }
        void por(String t) { if (getText().toString().equals(t)) return; dePagina = true; setText(t); setSelection(getText().length()); dePagina = false; }
        @Override protected void onSelectionChanged(int i, int f) { super.onSelectionChanged(i, f); if (mudou != null && !dePagina && hasFocus()) arroba(this); }
        @Override protected void onFocusChanged(boolean tem, int d, android.graphics.Rect q) { super.onFocusChanged(tem, d, q); if (!tem) semSug(); EditorFlash.this.requestLayout(); }
        @Override public boolean onKeyPreIme(int k, KeyEvent ev) { if (k == KeyEvent.KEYCODE_BACK && ev.getAction() == KeyEvent.ACTION_UP) { if (texto != null) concluirTexto(); else largarTeclado(); return true; } return super.onKeyPreIme(k, ev); }
        void abrir() { requestFocus(); post(() -> { InputMethodManager m = (InputMethodManager) a.getSystemService(Context.INPUT_METHOD_SERVICE); if (m != null) m.showSoftInput(this, InputMethodManager.SHOW_IMPLICIT); }); }
    }
    void largarTeclado() { View f = findFocus(); InputMethodManager m = (InputMethodManager) a.getSystemService(Context.INPUT_METHOD_SERVICE); if (m != null) m.hideSoftInputFromWindow(getWindowToken(), 0); if (f != null) f.clearFocus(); semSug(); }

    // ---------- o que vem da página ----------
    void receber(JSONObject m) {
        if (solto) return;
        if (m.has("aviso")) { aviso(m.optString("aviso")); return; }
        JSONObject q = m.optJSONObject("e2"); if (q != null) { pintarPublicar(q.optJSONArray("pub")); return; }
        if ((q = m.optJSONObject("sug")) != null) { sugestoes(q); return; }
        if ((q = m.optJSONObject("usar")) != null) { if (q.optInt("ok") == 1) usarArroba(q.optString("n")); return; }
        if ((q = m.optJSONObject("fp")) != null) { int n = q.optInt("n"); String u = q.optString("u"); FUNDO.execute(() -> { Bitmap b = abrir(u); post(() -> { if (b != null && !solto && n == filtroAgora) palco.foto(b, fw, fh); }); }); return; }
        if (m.has("e")) { e = m.optJSONObject("e"); estado(); if (!comecou) { comecou = true; alto.setVisibility(VISIBLE); barra.setVisibility(VISIBLE); } if ("video".equals(e.optString("com"))) EsperaFlash.pronto(true); }
        JSONObject f = m.optJSONObject("foto"); if (f != null) { String u = f.optString("u"); int vez = ++vezFoto; fw = f.optInt("w", 1); fh = f.optInt("h", 1); FUNDO.execute(() -> { Bitmap b = abrir(u); post(() -> { if (solto || vez != vezFoto || b == null) return; foto = b; prontos.clear(); amostras.clear(); filtroNaTela = -1; palco.foto(b, fw, fh); posicao(); EsperaFlash.pronto(false); filtrar(e.optInt("filtro")); if (rolaFiltros.getVisibility() == VISIBLE) montarFiltros(); }); }); }
        if (m.has("tr")) { List<EditorPalco.Traco> l = new ArrayList<>(); JSONArray t = m.optJSONArray("tr"); for (int i = 0; t != null && i < t.length(); i++) { JSONObject x = t.optJSONObject(i); EditorPalco.Traco y = new EditorPalco.Traco(); y.modo = x.optString("m"); y.cor = cor(x.optString("c"), Color.WHITE); y.larg = (float) x.optDouble("l", .016); JSONArray p = x.optJSONArray("p"); for (int j = 0; p != null && j + 1 < p.length(); j += 2) y.ponto((float) p.optDouble(j), (float) p.optDouble(j + 1)); l.add(y); } palco.tracos(l); }
        JSONArray it = m.optJSONArray("itens"); JSONObject im = m.optJSONObject("im"), ca = m.optJSONObject("ca"); if (it != null) { ultimos = it; palco.itens(it); }
        if (ca != null) for (java.util.Iterator<String> i = ca.keys(); i.hasNext(); ) { String k = i.next(); int v = versao(k); if (v >= 0) palco.imagem(k, v, ca.optJSONObject(k)); }
        if (im != null) for (java.util.Iterator<String> i = im.keys(); i.hasNext(); ) { String k = i.next(), u = im.optString(k); int v = versao(k); if (v >= 0) FUNDO.execute(() -> { Bitmap b = abrir(u); post(() -> { if (!solto && b != null) palco.imagem(k, v, b); }); }); }
    }
    private JSONArray ultimos = new JSONArray();
    private int versao(String id) { for (int i = 0; i < ultimos.length(); i++) if (id.equals(ultimos.optJSONObject(i).optString("i"))) return ultimos.optJSONObject(i).optInt("v"); return -1; }
    private static Bitmap abrir(String u) { int i = u.indexOf(','); if (!u.startsWith("data:image/") || i < 0) return null; try { byte[] b = Base64.decode(u.substring(i + 1), Base64.DEFAULT); return BitmapFactory.decodeByteArray(b, 0, b.length); } catch (IllegalArgumentException | OutOfMemoryError x) { return null; } }

    private boolean modoTexto() { return "texto".equals(e.optString("modo")); }
    private void estado() {
        String com = e.optString("com"); boolean tx = modoTexto(), temFoto = com.equals("foto"), video = com.equals("video"), nada = !tx && com.isEmpty(); JSONArray g = e.optJSONArray("fundo");
        palco.estado(temFoto, video, tx, e.optInt("fixa") == 1, g == null ? 0xFF111111 : cor(g.optString(0), 0xFF111111), g == null ? 0xFF111111 : cor(g.optString(1), 0xFF111111)); posicao(); invalidate();
        // coluna da direita
        String quer = tx ? "letra fundo fig arroba pincel fotos" : temFoto ? "aa fig arroba pincel filtros fotos" : video ? "arroba trocar" : ""; if (!quer.equals(pecas)) { pecas = quer; montarColuna(quer); }
        TextView n = coluna.findViewWithTag("nArroba"); if (n != null) { int k = e.optInt("arr"); n.setText(String.valueOf(k)); n.setVisibility(k > 0 ? VISIBLE : GONE); }
        View l = coluna.findViewWithTag("fundo"); if (l != null && g != null) { GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{cor(g.optString(0), 0), cor(g.optString(1), 0)}); d.setShape(GradientDrawable.OVAL); d.setStroke(px(2), Color.WHITE); l.setBackground(d); }
        // texto do quadro
        area.setVisibility(tx ? VISIBLE : GONE); if (tx) { int c = cor(e.optString("corT"), Color.WHITE); area.setTextColor(c); area.setHintTextColor((c & 0xFFFFFF) | 0x99000000); area.setTypeface(letra(e.optInt("letra"))); if (e.optInt("letra") == 2) area.setShadowLayer(12 * dp, 0, 0, 0xF2FFFFFF); else area.setShadowLayer(0, 0, 0, 0); if (!area.hasFocus() || area.getText().length() == 0) area.por(e.optString("txt")); ajustarArea(); }
        legenda.setVisibility(temFoto || video ? VISIBLE : GONE); if (!legenda.hasFocus()) legenda.por(e.optString("leg")); vazio.setVisibility(nada ? VISIBLE : GONE);
        texto(selo, e.optString("selo")); texto(rasc, e.optString("rasc")); salvar.setVisibility(e.optInt("salvar") == 1 && !video ? VISIBLE : GONE);
        boolean d = !hist("d").isEmpty(), f = !hist("r").isEmpty(); ((View) desfaz.getParent()).setVisibility(d || f ? VISIBLE : GONE); ligado(desfaz, d); ligado(refaz, f);
        // barra de baixo
        boolean abas = tx || nada; mFoto.setVisibility(abas ? VISIBLE : GONE); mTexto.setVisibility(abas ? VISIBLE : GONE); mFoto.setBackground(tx ? null : TelaMidia.forma(0x24FFFFFF, px(22))); mTexto.setBackground(tx ? TelaMidia.forma(0x24FFFFFF, px(22)) : null);
        JSONArray q = e.optJSONArray("quem"); if (q != null) { boolean am = q.optInt(1) == 1; quem.setText(abas ? "" : q.optString(0)); quem.setCompoundDrawablePadding(abas ? 0 : px(7)); quem.setPadding(px(14), 0, px(abas ? 13 : 16), 0); quem.setContentDescription(q.optString(2)); android.graphics.drawable.Drawable i = TelaMidia.icone(am ? ESTRELA : "Público".equals(q.optString(0)) ? ALVO : GENTE, am ? 0xFF35D07F : Color.WHITE, am); i.setBounds(0, 0, px(19), px(19)); quem.setCompoundDrawables(i, null, null, null); }
        pintarPublicar(e.optJSONArray("pub")); pintarTira(e.optJSONObject("tira")); filtrar(e.optInt("filtro")); requestLayout();
    }
    private void posicao() { JSONArray p = e.optJSONArray("pos"); if (p != null) palco.posicao((float) p.optDouble(0, 1), (float) p.optDouble(1), (float) p.optDouble(2)); }
    private static void texto(TextView v, String t) { v.setText(t); v.setVisibility(t.isEmpty() ? GONE : VISIBLE); }
    private static void ligado(View v, boolean s) { v.setEnabled(s); v.setAlpha(s ? 1 : .4f); }
    private void pintarPublicar(JSONArray p) { if (p == null) return; boolean on = p.optInt(1) == 1; publicar.setText(p.optString(0)); publicar.setEnabled(on); publicar.setTextColor(on || p.optInt(2) == 1 ? 0xFF0B0D0F : 0x73FFFFFF); publicar.setBackground(on || p.optInt(2) == 1 ? TelaMidia.toque(TelaMidia.forma(Color.WHITE, px(23)), px(23)) : TelaMidia.forma(0x24FFFFFF, px(23))); }
    private void ajustarArea() { int n = area.getText().length(); float t = n < 40 ? 104 : n < 90 ? 84 : n < 150 ? 68 : 58; area.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, t / 1080 * Math.max(1, r[2])); int m = Math.round(r[2] * 90f / 1080); area.setPadding(m, px(6), m, px(6)); }
    private void montarColuna(String quer) {
        coluna.removeAllViews(); fecharFiltros();
        for (String k : quer.split(" ")) {
            if (k.isEmpty()) continue; View v;
            if (k.equals("aa") || k.equals("letra") || k.equals("arroba")) { TextView t = TelaMidia.texto(a, k.equals("arroba") ? "@" : "Aa", k.equals("arroba") ? 21 : 17, Color.WHITE, true); t.setTypeface(Typeface.DEFAULT_BOLD); t.setGravity(Gravity.CENTER); t.setIncludeFontPadding(false); t.setBackground(TelaMidia.toque(TelaMidia.forma(0x5C000000, px(24)), px(24))); t.setContentDescription(k.equals("aa") ? "Escrever na foto" : k.equals("letra") ? "Trocar a letra" : "Menções"); v = t; }
            else if (k.equals("fundo")) { v = new View(a); v.setTag("fundo"); v.setContentDescription("Trocar o fundo"); }
            else v = bot(k.equals("fig") ? FIGURINHA : k.equals("pincel") ? LAPIS : k.equals("filtros") ? TelaMidia.FILTROS : TelaMidia.GALERIA, k.equals("fig") ? "Figurinhas" : k.equals("pincel") ? "Desenhar" : k.equals("filtros") ? "Filtros" : k.equals("trocar") ? "Trocar o vídeo" : "Fotos", null);
            v.setOnClickListener(q -> ferramenta(k)); FrameLayout c = new FrameLayout(a); c.addView(v, new LayoutParams(px(44), px(44), Gravity.CENTER));
            if (k.equals("arroba")) { TextView n = TelaMidia.texto(a, "", 11, 0xFF0B0D0F, true); n.setTag("nArroba"); n.setGravity(Gravity.CENTER); n.setBackground(TelaMidia.forma(Color.WHITE, px(9))); n.setMinWidth(px(18)); n.setVisibility(GONE); c.addView(n, new LayoutParams(-2, px(18), Gravity.TOP | Gravity.END)); }
            coluna.addView(c, new LinearLayout.LayoutParams(px(48), px(50)));
        }
    }
    private void ferramenta(String k) {
        switch (k) {
            case "aa": abrirTexto("", null); break; case "pincel": abrirPincel(); break;
            case "filtros": if (rolaFiltros.getVisibility() == VISIBLE) fecharFiltros(); else { rolaFiltros.setVisibility(VISIBLE); montarFiltros(); requestLayout(); } break;
            case "trocar": toque("trocar"); break; case "letra": case "fundo": envia("botao", "b", k); break;
            default: largarTeclado(); envia("botao", "b", k);
        }
    }
    void aviso(String t) { aviso.removeCallbacks(some); aviso.setText(t); aviso.setVisibility(t.isEmpty() ? GONE : VISIBLE); aviso.postDelayed(some, Math.max(2600, Math.min(6000, t.length() * 60L))); }
    private final Runnable some = this::semAviso; private void semAviso() { aviso.setVisibility(GONE); }

    // ---------- fileira dos flashes (várias fotos) e partes do vídeo ----------
    private void pintarTira(JSONObject t) {
        String s = String.valueOf(t); if (s.equals(tiraFoi)) return; tiraFoi = s; tira.removeAllViews(); chips.removeAllViews(); boolean tem = t != null; rolaTira.setVisibility(tem ? VISIBLE : GONE); if (!tem) { rolaChips.setVisibility(GONE); return; }
        JSONArray m = t.optJSONArray("m"), c = t.optJSONArray("c"); View on = null;
        for (int i = 0; m != null && i < m.length(); i++) {
            JSONObject x = m.optJSONObject(i); int n = i; FrameLayout f = new FrameLayout(a);
            if (x.optInt("mais") == 1) { ImageButton b = bot("M12,5 V19 M5,12 H19", "Adicionar mais fotos", v -> { try { ao.manda(new JSONObject().put("acao", "mini").put("n", n), true); } catch (JSONException ignored) {} }); b.setBackground(TelaMidia.toque(TelaMidia.forma(0x24FFFFFF, px(10)), px(10))); f.addView(b, new LayoutParams(px(42), px(56))); tira.addView(f, lado(42, 56, 6)); continue; }
            ImageView v = new ImageView(a); v.setScaleType(ImageView.ScaleType.CENTER_CROP); boolean sel = x.optInt("on") == 1; GradientDrawable g = TelaMidia.forma(0xFF23292E, px(10)); v.setBackground(g); v.setClipToOutline(true); v.setAlpha(sel ? 1 : .6f); String u = x.optString("u"); FUNDO.execute(() -> { Bitmap b = abrir(u); if (b != null) post(() -> v.setImageBitmap(b)); });
            if (sel) { GradientDrawable k = TelaMidia.forma(0, px(10)); k.setStroke(px(2), Color.WHITE); v.setForeground(k); on = f; } f.addView(v, new LayoutParams(-1, -1)); f.setContentDescription("Flash " + (i + 1) + (sel ? ", aberto" : "")); f.setOnClickListener(q -> envia("mini", "n", n));
            if (!x.optString("t").isEmpty()) { TextView z = TelaMidia.texto(a, x.optString("t"), 10.5f, Color.WHITE, true); z.setShadowLayer(4 * dp, 0, 0, 0xFF000000); f.addView(z, new LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL)); }
            if (sel && x.optInt("x") == 1) { ImageButton z = TelaMidia.botao(a, TelaMidia.FECHAR, "Tirar esta foto", q -> envia("mini", "n", n, "x", 1)); z.setBackground(TelaMidia.forma(0x99000000, px(11))); z.setPadding(px(5), px(5), px(5), px(5)); f.addView(z, new LayoutParams(px(22), px(22), Gravity.CENTER)); }
            tira.addView(f, lado(42, 56, i == 0 ? 0 : 6));
        }
        for (int i = 0; c != null && i < c.length(); i++) { JSONObject x = c.optJSONObject(i); int n = i; TextView v = TelaMidia.texto(a, x.optString("t"), 13.5f, x.optInt("on") == 1 ? 0xFF0B0D0F : Color.WHITE, true); v.setGravity(Gravity.CENTER); v.setPadding(px(14), 0, px(14), 0); v.setBackground(TelaMidia.toque(TelaMidia.forma(x.optInt("on") == 1 ? Color.WHITE : 0x1FFFFFFF, px(17)), px(17))); v.setOnClickListener(q -> envia("chip", "n", n)); chips.addView(v, lado(-2, 34, i == 0 ? 0 : 6)); }
        rolaChips.setVisibility(chips.getChildCount() > 0 ? VISIBLE : GONE); View alvo = on; if (alvo != null) rolaTira.post(() -> rolaTira.smoothScrollTo(alvo.getLeft() - rolaTira.getWidth() / 2 + alvo.getWidth() / 2, 0));
    }

    // ---------- filtros ----------
    private Bitmap foto; private int fw = 1, fh = 1, vezFoto, filtroAgora, filtroNaTela = -1; private final Map<Integer, Bitmap> prontos = new java.util.LinkedHashMap<>(), amostras = new HashMap<>();
    private void filtrar(int n) {
        filtroAgora = n; if (foto == null || n == filtroNaTela || n < 0 || n >= Filtro.TODOS.length) return; int era = filtroNaTela; filtroNaTela = n; marcarFiltro(); if (era >= 0 && rolaFiltros.getVisibility() == VISIBLE) { nomeFiltro.setText(Filtro.TODOS[n].nome); nomeFiltro.animate().cancel(); nomeFiltro.setAlpha(1); nomeFiltro.animate().alpha(0).setStartDelay(500).setDuration(350).start(); }
        Bitmap f = foto, p = n == 0 ? f : prontos.get(n); if (p != null) { palco.foto(p, fw, fh); return; }
        FUNDO.execute(() -> { Bitmap b = Filtro.aplicar(f, Filtro.TODOS[n]); post(() -> { if (solto || f != foto) return; if (b == null) { if (n == filtroAgora) envia("semFiltro", "n", n); return; } if (prontos.size() >= 4) prontos.remove(prontos.keySet().iterator().next()); prontos.put(n, b); if (n == filtroAgora) palco.foto(b, fw, fh); }); });
    }
    private void montarFiltros() {
        filtros.removeAllViews(); if (foto == null) return; Bitmap f = foto; int l = Math.min(f.getWidth(), f.getHeight()); Bitmap mini = Bitmap.createScaledBitmap(Bitmap.createBitmap(f, (f.getWidth() - l) / 2, (f.getHeight() - l) / 2, l, l), 120, 120, true);
        for (int i = 0; i < Filtro.TODOS.length; i++) {
            int n = i; LinearLayout c = linha(LinearLayout.VERTICAL); c.setGravity(Gravity.CENTER_HORIZONTAL); ImageView v = new ImageView(a); v.setScaleType(ImageView.ScaleType.CENTER_CROP); GradientDrawable o = TelaMidia.forma(0xFF23292E, px(26)); v.setBackground(o); v.setClipToOutline(true); v.setImageBitmap(amostras.containsKey(n) ? amostras.get(n) : mini); c.addView(v, new LinearLayout.LayoutParams(px(52), px(52)));
            TextView t = TelaMidia.texto(a, Filtro.TODOS[i].nome, 11.5f, Color.WHITE, true); t.setGravity(Gravity.CENTER); t.setShadowLayer(4 * dp, 0, 0, 0xAA000000); t.setPadding(0, px(4), 0, 0); c.addView(t); c.setOnClickListener(q -> { performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); filtrar(n); envia("filtro", "n", n); }); c.setContentDescription("Filtro " + Filtro.TODOS[i].nome); filtros.addView(c, lado(66, -2, 0));
            if (i > 0 && !amostras.containsKey(n)) FUNDO.execute(() -> { if (solto) return; Bitmap b = Filtro.aplicar(mini, Filtro.TODOS[n]); if (b != null) post(() -> { if (f != foto) return; amostras.put(n, b); v.setImageBitmap(b); }); });
        }
        marcarFiltro();
    }
    private void marcarFiltro() { for (int i = 0; i < filtros.getChildCount(); i++) { View v = ((ViewGroup) filtros.getChildAt(i)).getChildAt(0); GradientDrawable k = TelaMidia.forma(0, px(26)); if (i == filtroAgora) k.setStroke(px(3), Color.WHITE); v.setForeground(k); } }
    private void fecharFiltros() { if (rolaFiltros.getVisibility() == VISIBLE) { rolaFiltros.setVisibility(GONE); requestLayout(); } }

    // ---------- escrever na foto ----------
    private FrameLayout texto; private Campo campo; private String textoId = ""; private int tLetra, tCor = Color.WHITE, tFundo, tAlinha; private float tTam = .075f; private LinearLayout tLetras, tCores; private ImageButton bAlinha; private TextView bFundo;
    private void abrirTexto(String id, JSONObject t) {
        if (texto != null || solto) return; fecharFiltros(); textoId = id; tLetra = t == null ? 0 : t.optInt("l"); tCor = t == null ? Color.WHITE : cor(t.optString("c"), Color.WHITE); tFundo = t == null ? 0 : t.optInt("f"); tAlinha = t == null ? 0 : "left".equals(t.optString("a")) ? 1 : "right".equals(t.optString("a")) ? 2 : 0; tTam = t == null ? .075f : (float) t.optDouble("s", .075);
        texto = new FrameLayout(a); texto.setBackgroundColor(0x99000000); texto.setOnClickListener(v -> concluirTexto());
        campo = new Campo(120, "Escreva..."); campo.setGravity(Gravity.CENTER); campo.por(t == null ? "" : t.optString("t")); LayoutParams l = new LayoutParams(-2, -2, Gravity.CENTER); l.setMargins(px(52), px(64), px(52), px(112)); texto.addView(campo, l);
        LinearLayout cab = linha(LinearLayout.HORIZONTAL); cab.setGravity(Gravity.CENTER_VERTICAL); cab.setPadding(px(10), px(8), px(10), 0); bAlinha = bot(MEIO, "", v -> { tAlinha = (tAlinha + 1) % 3; pintarTexto(); }); bFundo = TelaMidia.texto(a, "A", 17, Color.WHITE, true); bFundo.setGravity(Gravity.CENTER); bFundo.setOnClickListener(v -> { tFundo = (tFundo + 1) % 3; pintarTexto(); });
        cab.addView(bAlinha, lado(44, 44, 0)); cab.addView(bFundo, lado(44, 44, 8)); cab.addView(new View(a), new LinearLayout.LayoutParams(0, 1, 1)); cab.addView(pronto(v -> concluirTexto()), lado(-2, 40, 0)); texto.addView(cab, new LayoutParams(-1, -2, Gravity.TOP));
        Regua g = new Regua(.04f, .16f, tTam, v -> { tTam = v; pintarTexto(); }); g.setContentDescription("Tamanho do texto"); texto.addView(g, new LayoutParams(px(44), px(230), Gravity.START | Gravity.CENTER_VERTICAL));
        LinearLayout b = linha(LinearLayout.VERTICAL); tLetras = linha(LinearLayout.HORIZONTAL); for (int i = 0; i < LETRAS; i++) { int n = i; TextView v = TelaMidia.texto(a, nomesLetras.optString(i), 15, Color.WHITE, false); v.setTypeface(letra(i)); v.setGravity(Gravity.CENTER); v.setPadding(px(14), 0, px(14), 0); v.setOnClickListener(q -> { tLetra = n; pintarTexto(); }); tLetras.addView(v, lado(-2, 38, i == 0 ? 0 : 6)); } b.addView(rolo(tLetras), new LinearLayout.LayoutParams(-1, px(38)));
        tCores = fileiraDeCores(n -> { tCor = cores[n]; pintarTexto(); }); LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(-1, px(44)); q.topMargin = px(6); b.addView(rolo(tCores), q); b.setPadding(0, 0, 0, px(8)); b.setClickable(true); texto.addView(b, new LayoutParams(-1, -2, Gravity.BOTTOM));
        addView(texto, indexOfChild(rolaSug), new LayoutParams(-1, -1)); chrome(false); teclado = false; palco.editando(id); pintarTexto(); campo.setSelection(campo.getText().length()); campo.abrir();
    }
    private TextView pronto(OnClickListener q) { TextView v = TelaMidia.texto(a, "Pronto", 14.5f, 0xFF0B0D0F, true); v.setGravity(Gravity.CENTER); v.setPadding(px(18), 0, px(18), 0); v.setBackground(TelaMidia.toque(TelaMidia.forma(Color.WHITE, px(20)), px(20))); v.setOnClickListener(q); return v; }
    private interface Numero { void em(int n); }
    private LinearLayout fileiraDeCores(Numero q) { LinearLayout l = linha(LinearLayout.HORIZONTAL); l.setGravity(Gravity.CENTER_VERTICAL); for (int i = 0; i < cores.length; i++) { int n = i; View v = new View(a); v.setContentDescription("Cor " + (i + 1)); v.setOnClickListener(x -> q.em(n)); l.addView(v, lado(40, 44, 0)); } return l; }
    private void marcarCores(LinearLayout l, int agora) { for (int i = 0; i < l.getChildCount(); i++) { boolean on = cores[i] == agora; GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(cores[i]); g.setStroke(px(on ? 3 : 1.5f), on ? Color.WHITE : 0x80FFFFFF); int m = px(on ? 4 : 7); l.getChildAt(i).setBackground(new android.graphics.drawable.InsetDrawable(g, m, m + px(2), m, m + px(2))); } }
    private void pintarTexto() {
        int c = tFundo == 1 ? (clara(tCor) ? 0xFF111111 : Color.WHITE) : tCor; campo.setTextColor(c); campo.setHintTextColor((c & 0xFFFFFF) | 0x80000000); campo.setTypeface(letra(tLetra)); campo.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, tTam * r[2]); campo.setGravity(tAlinha == 1 ? Gravity.START : tAlinha == 2 ? Gravity.END : Gravity.CENTER_HORIZONTAL);
        int m = Math.round(tTam * r[2] * .35f); campo.setPadding(m, m / 4, m, m / 4); campo.setBackground(tFundo == 0 ? null : TelaMidia.forma(tFundo == 1 ? tCor : 0x8C080C10, tTam * r[2] * .25f)); if (tLetra == 2 && tFundo == 0) campo.setShadowLayer(tTam * r[2] * .35f, 0, 0, 0xF2FFFFFF); else campo.setShadowLayer(tFundo == 0 ? 3 * dp : 0, 0, 0, tFundo == 0 ? 0x59000000 : 0);
        bAlinha.setImageDrawable(TelaMidia.icone(tAlinha == 1 ? ESQ : tAlinha == 2 ? DIR : MEIO, Color.WHITE, false)); bAlinha.setContentDescription("Alinhamento: " + (tAlinha == 1 ? "à esquerda" : tAlinha == 2 ? "à direita" : "no meio")); bFundo.setTextColor(tFundo == 1 ? 0xFF0B0D0F : Color.WHITE); GradientDrawable g = TelaMidia.forma(tFundo == 1 ? Color.WHITE : 0x5C000000, px(12)); if (tFundo != 1) g.setStroke(px(2), tFundo == 2 ? 0xB3FFFFFF : 0x40FFFFFF); bFundo.setBackground(g); bFundo.setContentDescription("Fundo atrás do texto: " + (tFundo == 0 ? "sem" : tFundo == 1 ? "cor cheia" : "escuro transparente"));
        for (int i = 0; i < LETRAS; i++) { TextView v = (TextView) tLetras.getChildAt(i); boolean on = i == tLetra; v.setTextColor(on ? 0xFF0B0D0F : Color.WHITE); v.setBackground(TelaMidia.toque(TelaMidia.forma(on ? Color.WHITE : 0x4D000000, px(19)), px(19))); v.setSelected(on); } marcarCores(tCores, tCor);
    }
    private void concluirTexto() {
        if (texto == null) return; String t = campo.getText().toString(); FrameLayout x = texto; texto = null; largarTeclado(); removeView(x); campo = null; chrome(true); palco.editando("");
        envia("texto", "i", textoId, "t", t, "l", tLetra, "c", hex(tCor), "f", tFundo, "a", tAlinha == 1 ? "left" : tAlinha == 2 ? "right" : "center", "s", (double) tTam);
    }

    // ---------- pincel ----------
    private FrameLayout pincel; private final EditorPalco.Traco molde = new EditorPalco.Traco(); private LinearLayout pModos, pCores; private ImageButton pDesf; private static final String[] MODOS = {"caneta", "marcador", "neon", "borracha"};
    private void abrirPincel() {
        if (pincel != null) return; fecharFiltros(); largarTeclado(); molde.modo = "caneta"; molde.larg = .016f; molde.cor = Color.WHITE; pincel = new FrameLayout(a);
        LinearLayout cab = linha(LinearLayout.HORIZONTAL); cab.setGravity(Gravity.CENTER_VERTICAL); cab.setPadding(px(10), px(8), px(10), 0); pDesf = bot(DESFAZER, "Desfazer o último traço", v -> { palco.tirarTraco(); envia("tirarTraco"); pintarPincel(); }); cab.addView(pDesf, lado(44, 44, 0)); cab.addView(new View(a), new LinearLayout.LayoutParams(0, 1, 1)); pModos = linha(LinearLayout.HORIZONTAL); String[] ic = {LAPIS, MARCADOR, NEON, BORRACHA}, nm = {"Caneta", "Marca-texto", "Neon", "Borracha"};
        for (int i = 0; i < 4; i++) { int n = i; pModos.addView(bot(ic[i], nm[i], v -> { molde.modo = MODOS[n]; pintarPincel(); }), lado(44, 44, i == 0 ? 0 : 4)); } cab.addView(pModos); cab.addView(new View(a), new LinearLayout.LayoutParams(0, 1, 1)); cab.addView(pronto(v -> fecharPincel()), lado(-2, 40, 0)); pincel.addView(cab, new LayoutParams(-1, -2, Gravity.TOP));
        Regua g = new Regua(.006f, .06f, molde.larg, v -> molde.larg = v); g.setContentDescription("Espessura"); pincel.addView(g, new LayoutParams(px(44), px(230), Gravity.START | Gravity.CENTER_VERTICAL)); pCores = fileiraDeCores(n -> { molde.cor = cores[n]; if ("borracha".equals(molde.modo)) molde.modo = "caneta"; pintarPincel(); }); pincel.addView(rolo(pCores), new LayoutParams(-1, px(48), Gravity.BOTTOM));
        addView(pincel, indexOfChild(rolaSug), new LayoutParams(-1, -1)); chrome(false); palco.pincel(molde); pintarPincel(); requestLayout();
    }
    private void pintarPincel() { for (int i = 0; i < 4; i++) { ImageButton b = (ImageButton) pModos.getChildAt(i); boolean on = MODOS[i].equals(molde.modo); b.setBackground(TelaMidia.toque(TelaMidia.forma(on ? Color.WHITE : 0x5C000000, px(24)), px(24))); b.setColorFilter(on ? 0xFF0B0D0F : Color.WHITE); b.setSelected(on); } marcarCores(pCores, "borracha".equals(molde.modo) ? 0 : molde.cor); ligado(pDesf, palco.temTraco()); }
    private void fecharPincel() { if (pincel == null) return; removeView(pincel); pincel = null; palco.pincel(null); chrome(true); }

    /** Régua em pé: arrastar muda o valor (fina embaixo, grossa em cima). */
    private interface Valor { void em(float v); }
    private final class Regua extends View {
        final float min, max; float v; final Valor q; final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); final Path c = new Path();
        Regua(float min, float max, float v, Valor q) { super(a); this.min = min; this.max = max; this.v = v; this.q = q; }
        @Override protected void onDraw(Canvas g) { float w = getWidth(), h = getHeight(), m = 14 * dp, x = 20 * dp; c.reset(); c.moveTo(x - 7 * dp, m); c.lineTo(x + 7 * dp, m); c.lineTo(x + dp, h - m); c.lineTo(x - dp, h - m); c.close(); p.setColor(0x80FFFFFF); g.drawPath(c, p); p.setColor(Color.WHITE); p.setShadowLayer(3 * dp, 0, dp, 0x66000000); g.drawCircle(x, h - m - (v - min) / (max - min) * (h - 2 * m), 12 * dp, p); p.clearShadowLayer(); }
        @Override public boolean onTouchEvent(MotionEvent ev) { getParent().requestDisallowInterceptTouchEvent(true); if (ev.getActionMasked() == MotionEvent.ACTION_CANCEL) return true; float m = 14 * dp; v = min + EditorContas.entre((getHeight() - m - ev.getY()) / (getHeight() - 2 * m), 0, 1) * (max - min); q.em(v); invalidate(); return true; }
    }

    // ---------- @ enquanto escreve ----------
    private String qSug; private Campo dono;
    private void arroba(Campo c) { String q = EditorContas.arroba(c.getText().toString(), c.getSelectionStart()); if (q == null || !c.hasFocus()) { if (dono == c || q == null) semSug(); return; } if (q.equals(qSug) && dono == c) return; qSug = q; dono = c; envia("arroba", "q", q); }
    private void semSug() { qSug = null; dono = null; if (rolaSug != null) rolaSug.setVisibility(GONE); }
    private void sugestoes(JSONObject o) {
        if (dono == null || qSug == null || !qSug.equalsIgnoreCase(o.optString("q"))) return; sug.removeAllViews(); JSONArray l = o.optJSONArray("l");
        for (int i = 0; l != null && i < l.length(); i++) { JSONObject p = l.optJSONObject(i); String n = p.optString("n"); LinearLayout c = linha(LinearLayout.HORIZONTAL); c.setGravity(Gravity.CENTER_VERTICAL); ImageView f = new ImageView(a); f.setScaleType(ImageView.ScaleType.CENTER_CROP); f.setBackground(TelaMidia.forma(0xFF2A3338, px(15))); f.setClipToOutline(true); foto(p.optString("f"), f); c.addView(f, new LinearLayout.LayoutParams(px(30), px(30))); TextView t = TelaMidia.texto(a, "@" + n, 14.5f, Color.WHITE, true); t.setPadding(px(8), 0, 0, 0); c.addView(t); c.setPadding(px(10), 0, px(14), 0); c.setBackground(TelaMidia.toque(null, px(20))); c.setOnClickListener(v -> envia("mencionar", "n", n)); sug.addView(c, new LinearLayout.LayoutParams(-2, px(56))); }
        if (sug.getChildCount() == 0) { TextView t = TelaMidia.texto(a, qSug.isEmpty() ? "Siga pessoas para mencioná-las" : "Ninguém com @" + qSug, 14, 0xFFA9B5BC, false); t.setGravity(Gravity.CENTER_VERTICAL); sug.addView(t, new LinearLayout.LayoutParams(-2, px(56))); } rolaSug.scrollTo(0, 0); rolaSug.setVisibility(VISIBLE); requestLayout();
    }
    private void foto(String u, ImageView v) {
        if (u.startsWith("data:")) { FUNDO.execute(() -> { Bitmap b = abrir(u); if (b != null) post(() -> v.setImageBitmap(b)); }); return; }
        if (u.startsWith("https://")) FUNDO.execute(() -> { try { java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(u).openConnection(); c.setConnectTimeout(3000); c.setReadTimeout(3000); try (java.io.InputStream i = c.getInputStream()) { BitmapFactory.Options o = new BitmapFactory.Options(); o.inSampleSize = 4; Bitmap b = c.getContentLength() > 3_000_000 ? null : BitmapFactory.decodeStream(i, null, o); if (b != null) post(() -> v.setImageBitmap(b)); } finally { c.disconnect(); } } catch (Exception | OutOfMemoryError ignored) {} });
    }
    private void usarArroba(String n) { if (dono == null || qSug == null) return; Campo c = dono; Editable t = c.getText(); int f = Math.max(0, c.getSelectionStart()), i = f - qSug.length() - 1; if (i < 0 || t.charAt(i) != '@') return; semSug(); t.replace(i, f, "@" + n + " "); }

    // ---------- o que os dedos fazem no cartão ----------
    @Override public void mexeu(String id, float x, float y, float f, Float g) { JSONObject o = new JSONObject(); try { o.put("acao", "mexeu").put("i", id).put("x", (double) x).put("y", (double) y); if (Math.abs(f - 1) > .004f) o.put("f", (double) f); if (g != null) o.put("r", (double) g); } catch (JSONException x2) { return; } ao.manda(o, false); }
    @Override public void tocar(String id, JSONObject d) { JSONObject t = d == null ? null : d.optJSONObject("tx"); if (t != null) abrirTexto(id, t); else envia("tocar", "i", id); }
    @Override public void apagar(String id) { envia("apagar", "i", id); aviso("Apagado · dá para desfazer"); }
    @Override public void foto(float z, float ox, float oy) { envia("foto", "z", (double) z, "x", (double) ox, "y", (double) oy); }
    @Override public void traco(JSONObject t) { try { t.put("acao", "traco"); } catch (JSONException x) { return; } ao.manda(t, false); pintarPincel(); }
    @Override public void movendo(boolean sim, boolean fig) { movendo = sim; if (pincel != null) { pincel.animate().alpha(sim ? 0 : 1).setDuration(120).start(); return; } for (View v : new View[]{alto, coluna, legenda, selo, rasc, rolaFiltros}) v.animate().alpha(sim ? 0 : 1).setDuration(130).start(); lixo.setVisibility(sim && fig ? VISIBLE : GONE); lixo.setScaleX(1); lixo.setScaleY(1); }
    @Override public void lixo(boolean s) { lixo.animate().scaleX(s ? 1.25f : 1).scaleY(s ? 1.25f : 1).setDuration(110).start(); lixo.setBackground(TelaMidia.forma(s ? 0xFFE5484D : 0x99000000, px(28))); }
    @Override public void vazio() { if (findFocus() != null) largarTeclado(); else if (modoTexto()) area.abrir(); else if (rolaFiltros.getVisibility() == VISIBLE) fecharFiltros(); }
    @Override public float[] lixeira() { return new float[]{lixo.getLeft() + lixo.getWidth() / 2f - r[0], lixo.getTop() + lixo.getHeight() / 2f - r[1], lixo.getWidth()}; }
    /** Soltou na altura da coluna de botões: onde ela começa (senão a figurinha ficaria embaixo deles). */
    @Override public float colunaX(float y) { return coluna.getChildCount() > 0 && y + r[1] < coluna.getBottom() ? coluna.getLeft() - r[0] - 6 * dp : 0; }

    private void chrome(boolean sim) { for (View v : new View[]{alto, coluna, barra, selo, rasc, legenda, rolaTira, rolaChips, vazio}) { v.setAlpha(sim ? 1 : 0); v.setTranslationY(sim ? 0 : -getHeight() * 2f); } }
    /** Um painel da página está por cima. */
    void parada(boolean sim) { parada = sim; setImportantForAccessibility(sim ? IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS : IMPORTANT_FOR_ACCESSIBILITY_AUTO); }
    boolean voltar() { if (texto != null) { concluirTexto(); return true; } if (pincel != null) { fecharPincel(); return true; } if (rolaFiltros.getVisibility() == VISIBLE) { fecharFiltros(); return true; } return false; }
    void soltar() { solto = true; aviso.removeCallbacks(some); }

    // ---------- lugares ----------
    @Override protected void onMeasure(int ws, int hs) {
        int w = MeasureSpec.getSize(ws), h = MeasureSpec.getSize(hs); if (w != wFoi) { wFoi = w; hMax = 0; } hMax = Math.max(hMax, h);
        // Com o teclado aberto a tela encolhe, mas o cartão não: só o que se escreve sobe.
        int baixo = px(64) + (rolaTira.getVisibility() == VISIBLE ? px(68) : 0) + (rolaChips.getVisibility() == VISIBLE ? px(44) : 0); r = EditorContas.cartao(w, hMax, baixo);
        LayoutParams l = (LayoutParams) palco.getLayoutParams(); if (l.width != r[2] || l.height != r[3]) { l.width = r[2]; l.height = r[3]; }
        ((LayoutParams) legenda.getLayoutParams()).width = Math.max(1, r[2] - px(24)); aviso.setMaxWidth(w - px(40)); setMeasuredDimension(w, h); int t = MeasureSpec.makeMeasureSpec(w, MeasureSpec.EXACTLY);
        for (int i = 0; i < getChildCount(); i++) { View v = getChildAt(i); if (v.getVisibility() == GONE) continue; measureChild(v, t, v == palco ? MeasureSpec.makeMeasureSpec(r[3], MeasureSpec.EXACTLY) : v == texto || v == pincel ? MeasureSpec.makeMeasureSpec(v == pincel ? r[3] : Math.min(h, r[3]), MeasureSpec.EXACTLY) : MeasureSpec.makeMeasureSpec(hMax, MeasureSpec.AT_MOST)); }
    }
    @Override protected void onLayout(boolean mudou, int le, int te, int ri, int bo) {
        int w = ri - le, h = bo - te, x = r[0], y = r[1], pw = r[2], ph = r[3], fim = y + ph; boolean tec = h < hMax - px(120);
        em(palco, x, y); em(alto, x + px(10), y + px(8)); em(coluna, x + pw - coluna.getMeasuredWidth() - px(6), y + px(6)); em(selo, x + px(12), y + px(60)); em(rasc, x + (pw - rasc.getMeasuredWidth()) / 2, y + px(60)); em(vazio, x + (pw - vazio.getMeasuredWidth()) / 2, y + (ph - vazio.getMeasuredHeight()) / 2);
        int lg = fim - px(12) - legenda.getMeasuredHeight(); if (legenda.hasFocus() && tec) lg = Math.min(lg, h - legenda.getMeasuredHeight() - px(8)); em(legenda, x + px(12), lg); em(rolaFiltros, 0, fim - px(66) - rolaFiltros.getMeasuredHeight()); em(lixo, x + (pw - lixo.getMeasuredWidth()) / 2, fim - px(20) - lixo.getMeasuredHeight());
        int b = fim; if (rolaTira.getVisibility() == VISIBLE) { em(rolaTira, 0, b + px(6)); b += px(68); } if (rolaChips.getVisibility() == VISIBLE) { em(rolaChips, 0, b); b += px(44); } em(barra, 0, b + Math.max(0, (hMax - b - barra.getMeasuredHeight()) / 2)); em(nomeFiltro, (w - nomeFiltro.getMeasuredWidth()) / 2, y + ph / 2 - nomeFiltro.getMeasuredHeight() / 2);
        if (texto != null) em(texto, 0, 0); if (pincel != null) em(pincel, 0, y); em(rolaSug, 0, h - rolaSug.getMeasuredHeight() - (texto != null ? px(100) : legenda.hasFocus() ? px(60) : 0)); em(aviso, (w - aviso.getMeasuredWidth()) / 2, Math.min(h, fim) - aviso.getMeasuredHeight() - px(tec ? 12 : 70));
        // No modo Texto o quadro continua inteiro e o texto fica no meio da parte que o teclado deixa à vista.
        if (area.getVisibility() == VISIBLE) area.setTranslationY(tec && area.hasFocus() ? -(fim - Math.min(fim, h)) / 2f : 0);
        if (texto != null) { if (tec) teclado = true; else if (teclado) { teclado = false; post(this::concluirTexto); } } // o teclado foi fechado: o texto está pronto
        String m = x + " " + y + " " + pw + " " + ph; if (!m.equals(medidas)) { medidas = m; envia("medidas", "x", (double) x / dp, "y", (double) y / dp, "w", (double) pw / dp, "h", (double) ph / dp); post(() -> { if (!solto) { posicao(); ajustarArea(); } }); }
    }
    private static void em(View v, int x, int y) { if (v.getVisibility() != GONE) v.layout(x, y, x + v.getMeasuredWidth(), y + v.getMeasuredHeight()); }
    /** Tudo preto em volta do cartão; com vídeo, o lugar dele fica aberto (quem toca o vídeo é a página, embaixo). */
    @Override protected void onDraw(Canvas c) { if (!"video".equals(e.optString("com"))) { c.drawColor(0xFF000000); return; } int w = getWidth(), h = getHeight(); c.drawRect(0, 0, w, r[1], preto); c.drawRect(0, r[1], r[0], r[1] + r[3], preto); c.drawRect(r[0] + r[2], r[1], w, r[1] + r[3], preto); c.drawRect(0, r[1] + r[3], w, h, preto); }
}
