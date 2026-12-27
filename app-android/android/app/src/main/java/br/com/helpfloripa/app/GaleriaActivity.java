package br.com.helpfloripa.app;

import android.Manifest;
import android.app.Activity;
import android.app.Dialog;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.LruCache;
import android.util.Size;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.FrameLayout;
import android.widget.GridView;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.VideoView;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Galeria do Help Floripa (23/12/2026, pedido do dono: "como no WhatsApp ou Instagram"): a grade das fotos e vídeos do celular
 * dentro do app, com álbuns, câmera na primeira casa, número da ordem de toque e prévia ao segurar.
 * Só LÊ a lista de fotos; nada sai do celular até a pessoa escolher. Quem não quer liberar as fotos (ou liberou só algumas)
 * continua escolhendo: resultado PELO_SISTEMA abre o seletor do Android.
 */
public class GaleriaActivity extends Activity {
    static final int PELO_SISTEMA = 2, PELA_CAMERA = 3;
    static final String TIPO = "tipo", QUANTAS = "quantas", URIS = "uris";
    private static final int PEDIDO = 71;

    static final class Item { long id, dur; boolean video; String album, nomeAlbum; Uri uri() { return ContentUris.withAppendedId(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id); } }
    static final class Album { String id, nome; Item capa; int n; }

    private String criar; private Criar.Barra barra; // começo de publicação/flash (Criar.java); null = campo de arquivo comum
    private int tipo, quantas;                       // quantas: 1 = toca e pronto; 0 = várias, sem limite do site
    private final List<Item> tudo = new ArrayList<>(), lista = new ArrayList<>();
    private final List<Item> marcados = new ArrayList<>();
    private final List<Album> albuns = new ArrayList<>();
    private String album = null;
    private int filtro = EscolhaMidia.FOTOS_E_VIDEOS;
    private GridView grade; private Grade adaptador; private TextView titulo, usar, aviso, vazio; private LinearLayout faixa; private LinearLayout filtros;
    private final Handler principal = new Handler(Looper.getMainLooper());
    private final ExecutorService fila = Executors.newFixedThreadPool(3), leitura = Executors.newSingleThreadExecutor();
    private final LruCache<String, Bitmap> minis = new LruCache<String, Bitmap>((int) Math.min(48L << 20, Runtime.getRuntime().maxMemory() / 6)) { @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); } };
    private boolean pediu = false, leu = false; private int vez = 0; private Dialog aberto;

    /** O app foi compilado com a galeria? (src/galeria/AndroidManifest.xml; HF_SEM_GALERIA=1 tira a permissão) */
    static boolean existe(Context c) {
        try {
            PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_PERMISSIONS);
            String quer = Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_IMAGES : Manifest.permission.READ_EXTERNAL_STORAGE;
            if (p.requestedPermissions != null) for (String s : p.requestedPermissions) if (quer.equals(s)) return true;
        } catch (Exception ignored) {}
        return false;
    }
    private static boolean tem(Context c, String p) { return c.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    /** 2 = todas as fotos, 1 = só as que a pessoa escolheu (Android 14+), 0 = nenhuma. */
    static int acesso(Context c, int tipo) {
        if (Build.VERSION.SDK_INT < 33) return tem(c, Manifest.permission.READ_EXTERNAL_STORAGE) ? 2 : 0;
        boolean f = tem(c, Manifest.permission.READ_MEDIA_IMAGES), v = tem(c, Manifest.permission.READ_MEDIA_VIDEO);
        if (tipo == EscolhaMidia.FOTOS ? f : tipo == EscolhaMidia.VIDEOS ? v : f || v) return 2;
        return Build.VERSION.SDK_INT >= 34 && tem(c, Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED) ? 1 : 0;
    }
    /** Já disse não duas vezes: vai direto ao seletor do Android, sem insistir. */
    static boolean recusou(Context c) { return c.getSharedPreferences("hf_galeria", MODE_PRIVATE).getInt("nao", 0) >= 2; }

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        tipo = getIntent().getIntExtra(TIPO, EscolhaMidia.FOTOS_E_VIDEOS); quantas = getIntent().getIntExtra(QUANTAS, 1); filtro = tipo;
        criar = getIntent().getStringExtra(Criar.MODO); if (criar != null && salvo != null && salvo.getString("criar") != null) criar = salvo.getString("criar");
        if (criar != null) quantas = Criar.limite(criar);
        desenhar();
        if (salvo != null) pediu = salvo.getBoolean("pediu");
        if (acesso(this, tipo) > 0) ler();
        else if (!pediu) { pediu = true; pedir(); }
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putBoolean("pediu", pediu); b.putString("criar", criar); }
    // Voltou dos ajustes ou de outro app (print, foto nova): relê.
    @Override protected void onRestart() { super.onRestart(); if (acesso(this, tipo) > 0) ler(); }
    @Override protected void onDestroy() { vez++; fila.shutdownNow(); leitura.shutdownNow(); if (aberto != null) aberto.dismiss(); super.onDestroy(); }

    private void pedir() {
        String[] p = Build.VERSION.SDK_INT >= 34 ? new String[] { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO, Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED }
            : Build.VERSION.SDK_INT >= 33 ? new String[] { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO }
            : new String[] { Manifest.permission.READ_EXTERNAL_STORAGE };
        requestPermissions(p, PEDIDO);
    }
    @Override
    public void onRequestPermissionsResult(int cod, String[] p, int[] r) {
        super.onRequestPermissionsResult(cod, p, r);
        if (cod != PEDIDO || isFinishing()) return;
        android.content.SharedPreferences sp = getSharedPreferences("hf_galeria", MODE_PRIVATE);
        if (acesso(this, tipo) > 0) { sp.edit().remove("nao").apply(); ler(); return; }
        if (r.length == 0) { if (!leu) sair(RESULT_CANCELED); return; } // o pedido foi interrompido
        sp.edit().putInt("nao", sp.getInt("nao", 0) + 1).apply();
        sair(PELO_SISTEMA);
    }
    private void sair(int cod) { if (criar != null) setResult(cod, Criar.resposta(criar)); else setResult(cod); finish(); }
    // Barra Publicação · Flash · Texto · Enquete: trocar entre as duas primeiras não perde o que já foi marcado.
    private void trocarModo(String m) {
        if (!Criar.comFoto(m)) { criar = m; sair(Criar.SEM_MIDIA); return; }
        criar = m; quantas = Criar.limite(m); barra.pintar(m);
        if (marcados.size() > quantas) { marcados.subList(quantas, marcados.size()).clear(); Toast.makeText(this, "Ficaram as " + quantas + " primeiras fotos", Toast.LENGTH_SHORT).show(); }
        adaptador.pintarNumeros(); pintarFaixa();
    }

    // ---------- lista de fotos ----------
    private void ler() {
        final int n = ++vez; final ContentResolver cr = getContentResolver();
        leitura.execute(() -> {
            List<Item> novos = new ArrayList<>(); boolean falhou = false;
            String onde = MediaStore.Files.FileColumns.MEDIA_TYPE + (tipo == EscolhaMidia.FOTOS ? "=1" : tipo == EscolhaMidia.VIDEOS ? "=3" : " IN (1,3)");
            String[] cols = { MediaStore.Files.FileColumns._ID, MediaStore.Files.FileColumns.MEDIA_TYPE, "duration", "bucket_id", "bucket_display_name" };
            try (Cursor c = cr.query(MediaStore.Files.getContentUri("external"), cols, onde, null, MediaStore.Files.FileColumns.DATE_ADDED + " DESC, " + MediaStore.Files.FileColumns._ID + " DESC")) {
                while (c != null && c.moveToNext()) { Item i = new Item(); i.id = c.getLong(0); i.video = c.getInt(1) == 3; i.dur = c.isNull(2) ? 0 : c.getLong(2); i.album = c.getString(3); i.nomeAlbum = c.getString(4); novos.add(i); }
            } catch (Exception e) { falhou = true; }
            final boolean erro = falhou;
            principal.post(() -> { if (n == vez && !isDestroyed()) { if (erro) { Toast.makeText(this, "Não deu para abrir as suas fotos aqui.", Toast.LENGTH_SHORT).show(); sair(PELO_SISTEMA); } else chegou(novos); } });
        });
    }
    private void chegou(List<Item> novos) {
        leu = true; tudo.clear(); tudo.addAll(novos);
        // Foto apagada por fora sai da escolha.
        java.util.Set<String> ha = new java.util.HashSet<>(); for (Item i : tudo) ha.add(chave(i));
        for (int k = marcados.size() - 1; k >= 0; k--) if (!ha.contains(chave(marcados.get(k)))) marcados.remove(k);
        Map<String, Album> m = new LinkedHashMap<>();
        for (Item i : tudo) { String k = i.album == null ? "" : i.album; Album a = m.get(k); if (a == null) { a = new Album(); a.id = k; a.nome = nomeAlbum(i.nomeAlbum); a.capa = i; m.put(k, a); } a.n++; }
        albuns.clear(); albuns.addAll(m.values());
        if (album != null && !m.containsKey(album)) album = null;
        aviso.setVisibility(acesso(this, tipo) == 1 ? View.VISIBLE : View.GONE);
        filtrar();
    }
    static String nomeAlbum(String n) {
        if (n == null || n.trim().isEmpty() || n.equals("0")) return "Outras";
        switch (n) { case "Camera": return "Câmera"; case "Screenshots": return "Capturas de tela"; case "Download": case "Downloads": return "Downloads"; case "WhatsApp Images": return "WhatsApp"; case "WhatsApp Video": return "Vídeos do WhatsApp"; case "Movies": return "Vídeos"; case "Pictures": return "Imagens"; default: return n; }
    }
    private static String chave(Item i) { return (i.video ? "v" : "f") + i.id; }
    private void filtrar() {
        lista.clear();
        for (Item i : tudo) if ((album == null || album.equals(i.album == null ? "" : i.album)) && (filtro & (i.video ? EscolhaMidia.VIDEOS : EscolhaMidia.FOTOS)) != 0) lista.add(i);
        String nome = "Recentes"; if (album != null) for (Album a : albuns) if (a.id.equals(album)) nome = a.nome;
        titulo.setText(nome); titulo.setContentDescription("Álbum: " + nome + ". Toque para trocar");
        vazio.setVisibility(leu && lista.isEmpty() ? View.VISIBLE : View.GONE);
        vazio.setText(filtro == EscolhaMidia.VIDEOS ? "Nenhum vídeo aqui" : filtro == EscolhaMidia.FOTOS ? "Nenhuma foto aqui" : "Nenhuma foto ou vídeo aqui");
        adaptador.notifyDataSetChanged(); pintarFaixa();
    }

    // ---------- desenho ----------
    private int dp(float v) { return TelaMidia.dp(this, v); }
    private void desenhar() {
        LinearLayout raiz = new LinearLayout(this); raiz.setOrientation(LinearLayout.VERTICAL);
        LinearLayout topo = new LinearLayout(this); topo.setGravity(Gravity.CENTER_VERTICAL); topo.setPadding(dp(4), dp(4), dp(4), dp(4));
        topo.addView(TelaMidia.botao(this, TelaMidia.FECHAR, "Fechar", v -> sair(RESULT_CANCELED)), new LinearLayout.LayoutParams(dp(48), dp(48)));
        titulo = TelaMidia.texto(this, "Recentes", 18, TelaMidia.TEXTO, true); titulo.setGravity(Gravity.CENTER_VERTICAL); titulo.setSingleLine(); titulo.setEllipsize(android.text.TextUtils.TruncateAt.END);
        android.graphics.drawable.Drawable s = TelaMidia.icone(TelaMidia.SETA, TelaMidia.TEXTO, false); s.setBounds(0, 0, dp(20), dp(20)); titulo.setCompoundDrawables(null, null, s, null); titulo.setCompoundDrawablePadding(dp(4));
        titulo.setPadding(dp(8), 0, dp(10), 0); titulo.setMinHeight(dp(48)); titulo.setBackground(TelaMidia.toque(null, dp(12))); titulo.setOnClickListener(v -> abrirAlbuns());
        LinearLayout meio = new LinearLayout(this); meio.addView(titulo); topo.addView(meio, new LinearLayout.LayoutParams(0, -2, 1));
        filtros = new LinearLayout(this); filtros.setPadding(0, 0, dp(6), 0);
        if (tipo == EscolhaMidia.FOTOS_E_VIDEOS) { filtros.addView(pilula("Tudo", EscolhaMidia.FOTOS_E_VIDEOS)); filtros.addView(pilula("Fotos", EscolhaMidia.FOTOS)); filtros.addView(pilula("Vídeos", EscolhaMidia.VIDEOS)); pintarFiltros(); topo.addView(filtros); }
        raiz.addView(topo);
        aviso = TelaMidia.texto(this, "Você liberou só algumas fotos.  Escolher outras", 14, TelaMidia.TEXTO, false);
        android.text.SpannableString t = new android.text.SpannableString(aviso.getText()); int de = t.toString().indexOf("Escolher"); t.setSpan(new android.text.style.ForegroundColorSpan(TelaMidia.CIANO), de, t.length(), 0); t.setSpan(new android.text.style.StyleSpan(Typeface.BOLD), de, t.length(), 0); aviso.setText(t);
        aviso.setPadding(dp(14), dp(12), dp(14), dp(12)); aviso.setBackgroundColor(TelaMidia.PAINEL); aviso.setOnClickListener(v -> pedir()); aviso.setVisibility(View.GONE); raiz.addView(aviso, new LinearLayout.LayoutParams(-1, -2));
        FrameLayout corpo = new FrameLayout(this);
        grade = new GridView(this); int colunas = getResources().getConfiguration().screenWidthDp >= 600 ? 6 : 3;
        grade.setNumColumns(colunas); grade.setHorizontalSpacing(dp(2)); grade.setVerticalSpacing(dp(2)); grade.setStretchMode(GridView.STRETCH_COLUMN_WIDTH); grade.setSelector(new android.graphics.drawable.ColorDrawable(0)); grade.setClipToPadding(false);
        // Nada de setFastScrollEnabled: a faixa invisível da rolagem rápida do Android fica em cima da última coluna e tocar ali para marcar
        // uma foto fazia a lista pular (23/12/2026).
       
        adaptador = new Grade(); grade.setAdapter(adaptador);
        grade.setOnItemClickListener((a, v, pos, id) -> { if (pos == 0) { v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); sair(PELA_CAMERA); } else if (pos <= lista.size()) tocar(lista.get(pos - 1)); });
        grade.setOnItemLongClickListener((a, v, pos, id) -> { if (pos == 0 || pos > lista.size()) return false; v.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); previa(lista.get(pos - 1)); return true; });
        corpo.addView(grade, new FrameLayout.LayoutParams(-1, -1));
        vazio = TelaMidia.texto(this, "", 15, TelaMidia.FRACO, false); vazio.setVisibility(View.GONE); corpo.addView(vazio, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        raiz.addView(corpo, new LinearLayout.LayoutParams(-1, 0, 1));
        faixa = new LinearLayout(this); faixa.setGravity(Gravity.CENTER_VERTICAL); faixa.setPadding(dp(14), dp(10), dp(14), dp(10)); faixa.setBackgroundColor(TelaMidia.PAINEL); faixa.setVisibility(View.GONE);
        TextView quantos = TelaMidia.texto(this, "", 14.5f, TelaMidia.TEXTO, false); faixa.addView(quantos, new LinearLayout.LayoutParams(0, -2, 1));
        TextView limpar = TelaMidia.texto(this, "Limpar", 14.5f, TelaMidia.FRACO, true); limpar.setPadding(dp(14), dp(12), dp(14), dp(12)); limpar.setOnClickListener(v -> { marcados.clear(); adaptador.notifyDataSetChanged(); pintarFaixa(); }); faixa.addView(limpar);
        usar = TelaMidia.botaoTexto(this, "Usar", true, v -> { v.setEnabled(false); entregar(marcados); }); faixa.addView(usar); raiz.addView(faixa, new LinearLayout.LayoutParams(-1, -2));
        if (criar != null) { barra = new Criar.Barra(this, criar, getIntent().getIntExtra(Criar.RASCUNHOS, 0), this::trocarModo); raiz.addView(barra, new LinearLayout.LayoutParams(-1, -2)); }
        setContentView(raiz); TelaMidia.preparar(this, raiz);
    }
    private TextView pilula(String t, int f) {
        TextView v = TelaMidia.texto(this, t, 13.5f, TelaMidia.TEXTO, true); v.setPadding(dp(11), dp(8), dp(11), dp(8)); v.setTag(f); v.setMinHeight(dp(36)); v.setGravity(Gravity.CENTER);
        v.setOnClickListener(x -> { filtro = f; pintarFiltros(); filtrar(); grade.setSelection(0); }); return v;
    }
    private void pintarFiltros() { for (int i = 0; i < filtros.getChildCount(); i++) { TextView v = (TextView) filtros.getChildAt(i); boolean on = (int) v.getTag() == filtro; v.setSelected(on); v.setTextColor(on ? 0xFF000000 : TelaMidia.FRACO); v.setBackground(on ? TelaMidia.forma(TelaMidia.TEXTO, dp(18)) : TelaMidia.toque(null, dp(18))); } }
    private void pintarFaixa() {
        int n = marcados.size(); faixa.setVisibility(n > 0 ? View.VISIBLE : View.GONE);
        ((TextView) faixa.getChildAt(0)).setText(quantas > 1 ? n + " de " + quantas : n == 1 ? "1 escolhida" : n + " escolhidas");
        if (criar == null) { usar.setText(n > 1 ? "Usar " + n : "Usar"); return; }
        usar.setText("Avançar"); boolean video = n == 1 && marcados.get(0).video;
        ((TextView) faixa.getChildAt(0)).setText(video ? "1 vídeo" : n + " de " + quantas + (Criar.FLASH.equals(criar) && n > 1 ? " · um flash cada" : ""));
    }

    private void tocar(Item i) {
        if (quantas == 1) { List<Item> um = new ArrayList<>(); um.add(i); entregar(um); return; }
        int k = indice(i);
        if (k >= 0) marcados.remove(k);
        else if (criar != null) {
            int v = 0; for (Item m : marcados) if (m.video) v++;
            String nao = Criar.porQueNao(criar, marcados.size() - v, v, i.video);
            if (nao != null) { Toast.makeText(this, nao, Toast.LENGTH_SHORT).show(); return; }
            marcados.add(i);
        }
        else if (quantas > 1 && marcados.size() >= quantas) { Toast.makeText(this, "Dá para escolher até " + quantas, Toast.LENGTH_SHORT).show(); return; }
        else marcados.add(i);
        adaptador.pintarNumeros(); pintarFaixa();
    }
    private int indice(Item i) { for (int k = 0; k < marcados.size(); k++) if (marcados.get(k).id == i.id && marcados.get(k).video == i.video) return k; return -1; }
    private void entregar(List<Item> itens) {
        if (itens.isEmpty()) return;
        ArrayList<Uri> u = new ArrayList<>(); for (Item i : itens) u.add(i.uri());
        setResult(RESULT_OK, (criar != null ? Criar.resposta(criar) : new Intent()).putParcelableArrayListExtra(URIS, u));
        if (!Criar.FLASH.equals(criar)) { finish(); return; }
        // Flash: direto para o editor, com a primeira foto já na tela (EsperaFlash).
        final Item um = itens.get(0); final int n = itens.size();
        leitura.execute(() -> { Bitmap b = EsperaFlash.ler(this, um.uri(), um.video, 1600); runOnUiThread(() -> { if (isFinishing() || isDestroyed()) return; EsperaFlash.guardar(b, um.video, n); finish(); overridePendingTransition(0, 0); }); });
    }

    // ---------- grade ----------
    private final class Casa extends FrameLayout {
        final ImageView foto; final TextView num, dur; final View veu; Item item;
        Casa(Context c) {
            super(c);
            foto = new ImageView(c); foto.setScaleType(ImageView.ScaleType.CENTER_CROP); foto.setBackgroundColor(TelaMidia.PAINEL); addView(foto, new LayoutParams(-1, -1));
            veu = new View(c); veu.setBackgroundColor(0x66000000); addView(veu, new LayoutParams(-1, -1));
            dur = TelaMidia.texto(GaleriaActivity.this, "", 12, TelaMidia.TEXTO, true); dur.setPadding(dp(6), dp(2), dp(6), dp(2)); dur.setBackground(TelaMidia.forma(0x99000000, dp(9))); LayoutParams d = new LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.END); d.setMargins(0, 0, dp(5), dp(5)); addView(dur, d);
            num = TelaMidia.texto(GaleriaActivity.this, "", 13, 0xFF00151E, true); num.setGravity(Gravity.CENTER); LayoutParams n = new LayoutParams(dp(26), dp(26), Gravity.TOP | Gravity.END); n.setMargins(0, dp(6), dp(6), 0); addView(num, n);
        }
        @Override protected void onMeasure(int w, int h) { super.onMeasure(w, MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(w), MeasureSpec.EXACTLY)); }
        void numero() {
            int k = item == null ? -1 : indice(item); boolean on = k >= 0;
            veu.setVisibility(on ? VISIBLE : GONE); num.setVisibility(quantas == 1 || item == null ? GONE : VISIBLE); num.setText(on ? String.valueOf(k + 1) : "");
            android.graphics.drawable.GradientDrawable g = TelaMidia.forma(on ? TelaMidia.CIANO : 0x33000000, dp(13)); g.setStroke(dp(1.5f), 0xFFFFFFFF); num.setBackground(g);
            if (item != null) setContentDescription((item.video ? "Vídeo" : "Foto") + (on ? ", escolha " + (k + 1) : ""));
        }
    }
    private final class Grade extends BaseAdapter {
        @Override public int getCount() { return lista.size() + 1; }
        @Override public Object getItem(int p) { return p; }
        @Override public long getItemId(int p) { return p; }
        @Override public int getViewTypeCount() { return 2; }
        @Override public int getItemViewType(int p) { return p == 0 ? 0 : 1; }
        void pintarNumeros() { for (int i = 0; i < grade.getChildCount(); i++) if (grade.getChildAt(i) instanceof Casa) ((Casa) grade.getChildAt(i)).numero(); }
        @Override public View getView(int p, View v, ViewGroup pai) {
            if (p == 0) return v != null ? v : casaCamera();
            Casa c = v instanceof Casa ? (Casa) v : new Casa(GaleriaActivity.this);
            Item i = lista.get(p - 1);
            if (c.item != i) { c.item = i; mini(i, c.foto, 360, () -> c.item == i); }
            c.dur.setVisibility(i.video ? View.VISIBLE : View.GONE); if (i.video) c.dur.setText(i.dur > 0 ? TelaMidia.duracao(i.dur) : "Vídeo");
            c.numero(); return c;
        }
        private View casaCamera() {
            LinearLayout l = new LinearLayout(GaleriaActivity.this) { @Override protected void onMeasure(int w, int h) { super.onMeasure(w, MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(w), MeasureSpec.EXACTLY)); } };
            l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(TelaMidia.PAINEL);
            ImageView i = new ImageView(GaleriaActivity.this); i.setImageDrawable(TelaMidia.icone(TelaMidia.CAMERA, TelaMidia.TEXTO, false)); l.addView(i, new LinearLayout.LayoutParams(dp(34), dp(34)));
            TextView t = TelaMidia.texto(GaleriaActivity.this, "Câmera", 13.5f, TelaMidia.TEXTO, true); t.setPadding(0, dp(6), 0, 0); t.setGravity(Gravity.CENTER); l.addView(t); l.setContentDescription("Abrir a câmera"); return l;
        }
    }
    private interface Vale { boolean ainda(); }
    /** Miniatura: da memória na hora; senão por trás. Some do caminho se a casa já virou outra foto. */
    private void mini(Item i, ImageView alvo, int lado, Vale vale) {
        final String k = chave(i) + ":" + lado; Bitmap b = minis.get(k); alvo.setImageBitmap(b); if (b != null) return;
        final int n = vez;
        try {
            fila.execute(() -> {
                if (n != vez && isDestroyed()) return;
                if (!vale.ainda()) return;
                Bitmap m = null;
                try {
                    if (Build.VERSION.SDK_INT >= 29) m = getContentResolver().loadThumbnail(i.uri(), new Size(lado, lado), null);
                    else m = i.video ? MediaStore.Video.Thumbnails.getThumbnail(getContentResolver(), i.id, MediaStore.Video.Thumbnails.MINI_KIND, null) : MediaStore.Images.Thumbnails.getThumbnail(getContentResolver(), i.id, MediaStore.Images.Thumbnails.MINI_KIND, null);
                } catch (Exception | OutOfMemoryError ignored) {}
                if (m == null) return;
                minis.put(k, m); final Bitmap pronta = m;
                principal.post(() -> { if (vale.ainda()) alvo.setImageBitmap(pronta); });
            });
        } catch (java.util.concurrent.RejectedExecutionException ignored) {} // a tela já fechou
    }

    // ---------- álbuns ----------
    private void abrirAlbuns() {
        if (!leu || (aberto != null && aberto.isShowing())) return;
        LinearLayout raiz = new LinearLayout(this); raiz.setOrientation(LinearLayout.VERTICAL);
        LinearLayout topo = new LinearLayout(this); topo.setGravity(Gravity.CENTER_VERTICAL); topo.setPadding(dp(4), dp(4), dp(4), dp(4));
        Dialog d = tela(raiz);
        topo.addView(TelaMidia.botao(this, TelaMidia.VOLTAR, "Voltar", v -> d.dismiss()), new LinearLayout.LayoutParams(dp(48), dp(48)));
        TextView t = TelaMidia.texto(this, "Álbuns", 18, TelaMidia.TEXTO, true); t.setPadding(dp(8), 0, 0, 0); topo.addView(t); raiz.addView(topo);
        final List<Album> ops = new ArrayList<>(); Album r = new Album(); r.id = null; r.nome = "Recentes"; r.n = tudo.size(); r.capa = tudo.isEmpty() ? null : tudo.get(0); ops.add(r); ops.addAll(albuns);
        ListView l = new ListView(this); l.setDivider(null); l.setSelector(TelaMidia.toque(null, 0));
        l.setAdapter(new BaseAdapter() {
            @Override public int getCount() { return ops.size(); }
            @Override public Object getItem(int p) { return ops.get(p); }
            @Override public long getItemId(int p) { return p; }
            @Override public View getView(int p, View v, ViewGroup pai) {
                Album a = ops.get(p); LinearLayout h = new LinearLayout(GaleriaActivity.this); h.setGravity(Gravity.CENTER_VERTICAL); h.setPadding(dp(14), dp(8), dp(14), dp(8));
                ImageView f = new ImageView(GaleriaActivity.this); f.setScaleType(ImageView.ScaleType.CENTER_CROP); f.setBackground(TelaMidia.forma(TelaMidia.PAINEL, dp(10))); f.setClipToOutline(true); h.addView(f, new LinearLayout.LayoutParams(dp(64), dp(64)));
                if (a.capa != null) mini(a.capa, f, 360, () -> true);
                LinearLayout x = new LinearLayout(GaleriaActivity.this); x.setOrientation(LinearLayout.VERTICAL); x.setPadding(dp(14), 0, 0, 0); TextView n = TelaMidia.texto(GaleriaActivity.this, a.nome, 16, TelaMidia.TEXTO, true); n.setSingleLine(); n.setEllipsize(android.text.TextUtils.TruncateAt.END); x.addView(n); x.addView(TelaMidia.texto(GaleriaActivity.this, String.format(new java.util.Locale("pt", "BR"), "%,d", a.n), 13.5f, TelaMidia.FRACO, false)); h.addView(x, new LinearLayout.LayoutParams(0, -2, 1));
                if (a.id == null ? album == null : a.id.equals(album)) { ImageView c = new ImageView(GaleriaActivity.this); c.setImageDrawable(TelaMidia.icone(TelaMidia.CHECK, TelaMidia.CIANO, false)); h.addView(c, new LinearLayout.LayoutParams(dp(24), dp(24))); }
                return h;
            }
        });
        l.setOnItemClickListener((a, v, p, id) -> { album = ops.get(p).id; d.dismiss(); filtrar(); grade.setSelection(0); });
        raiz.addView(l, new LinearLayout.LayoutParams(-1, 0, 1)); d.show();
    }
    private Dialog tela(View raiz) {
        Dialog d = new Dialog(this, android.R.style.Theme_Black_NoTitleBar); d.setContentView(raiz); raiz.setBackgroundColor(TelaMidia.FUNDO); aberto = d;
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, i) -> { androidx.core.graphics.Insets b = i.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars() | androidx.core.view.WindowInsetsCompat.Type.displayCutout()); v.setPadding(b.left, b.top, b.right, b.bottom); return androidx.core.view.WindowInsetsCompat.CONSUMED; });
        return d;
    }

    // ---------- prévia ao segurar ----------
    private void previa(Item i) {
        if (aberto != null && aberto.isShowing()) return;
        FrameLayout raiz = new FrameLayout(this); Dialog d = tela(raiz);
        if (i.video) {
            VideoView v = new VideoView(this); raiz.addView(v, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER)); v.setVideoURI(i.uri()); v.setOnPreparedListener(m -> { m.setLooping(true); v.start(); }); v.setOnErrorListener((m, a, b) -> { Toast.makeText(this, "Não deu para tocar este vídeo aqui.", Toast.LENGTH_SHORT).show(); return true; });
            v.setOnClickListener(x -> { if (v.isPlaying()) v.pause(); else v.start(); }); d.setOnDismissListener(x -> v.stopPlayback());
        } else {
            ImageView f = new ImageView(this); f.setScaleType(ImageView.ScaleType.FIT_CENTER); raiz.addView(f, new FrameLayout.LayoutParams(-1, -1)); mini(i, f, 360, () -> f.getDrawable() == null || ((android.graphics.drawable.BitmapDrawable) f.getDrawable()).getBitmap() == null);
            try { fila.execute(() -> { Bitmap b = grande(i.uri()); if (b != null) principal.post(() -> { if (d.isShowing()) f.setImageBitmap(b); }); }); } catch (java.util.concurrent.RejectedExecutionException ignored) {}
        }
        FrameLayout.LayoutParams lx = new FrameLayout.LayoutParams(dp(48), dp(48), Gravity.TOP | Gravity.START); lx.setMargins(dp(4), dp(4), 0, 0); ImageButton x = TelaMidia.botao(this, TelaMidia.FECHAR, "Fechar", v -> d.dismiss()); x.setBackground(TelaMidia.toque(TelaMidia.forma(0x88000000, dp(24)), dp(24))); raiz.addView(x, lx);
        TextView b = TelaMidia.botaoTexto(this, quantas == 1 ? "Usar" : indice(i) >= 0 ? "Tirar da escolha" : "Escolher", true, v -> { d.dismiss(); tocar(i); });
        FrameLayout.LayoutParams lb = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL); lb.setMargins(0, 0, 0, dp(20)); raiz.addView(b, lb); d.show();
    }
    private Bitmap grande(Uri u) {
        int lado = Math.min(2048, Math.max(getResources().getDisplayMetrics().widthPixels, getResources().getDisplayMetrics().heightPixels));
        try {
            if (Build.VERSION.SDK_INT >= 28) return ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), u), (d, info, s) -> { d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE); float k = lado / (float) Math.max(info.getSize().getWidth(), info.getSize().getHeight()); if (k < 1) d.setTargetSize(Math.max(1, Math.round(info.getSize().getWidth() * k)), Math.max(1, Math.round(info.getSize().getHeight() * k))); });
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true;
            try (java.io.InputStream is = getContentResolver().openInputStream(u)) { BitmapFactory.decodeStream(is, null, o); }
            o.inSampleSize = 1; while (Math.max(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= lado) o.inSampleSize *= 2; o.inJustDecodeBounds = false;
            try (java.io.InputStream is = getContentResolver().openInputStream(u)) { return BitmapFactory.decodeStream(is, null, o); }
        } catch (Exception | OutOfMemoryError e) { return null; }
    }
}
