package br.com.helpfloripa.app;

import android.Manifest;
import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.Set;

/**
 * Tela da ligação do app (refeita em 23/12/2026; peças em EstiloLigacao, vídeo em TelaVideo, motor em LigacaoNativa).
 *   Em cima: minimizar · nome e tempo · conversa. No meio: a foto (voz) ou o vídeo da outra pessoa em tela cheia, com o meu num
 *   quadro que se arrasta; tocar no quadro troca os dois de lugar. Enquanto chama uma chamada de vídeo, a minha imagem ocupa a tela.
 *   Embaixo: Alto-falante (com fone conectado, abre a lista de saídas) · Câmera · Virar · Microfone · Encerrar. No vídeo, os
 *   botões somem sozinhos e voltam com um toque. Não atenderam: Fechar · Ligar de novo · Mensagem.
 * Cada botão mostra o que ESTÁ valendo: branco = ligado; microfone desligado = branco com o risco vermelho.
 * Voltar não encerra: a ligação continua (janelinha no vídeo, notificação fixa na voz).
 */
public class EmLigacaoActivity extends Activity implements LigacaoNativa.Ouvinte {
    static volatile boolean naFrente;
    /** A tela da ligação aparece agora; ou está na janelinha do Android. Se nenhuma das duas, o app mostra a dele (JanelaNoApp). */
    static volatile boolean aVista, naJanelinha;
    private static final int PEDIDO_CAMERA = 71;
    private static final long SOME_MS = 5000;
    private LigacaoNativa l;
    private EstiloLigacao e;
    private final EstiloLigacao.Fundo fundo = new EstiloLigacao.Fundo();
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable relogio = new Runnable() { @Override public void run() { pintar(); h.postDelayed(this, 1000); } };
    private FrameLayout raiz, quadro;
    private TelaVideo grande, pequena;
    private EstiloLigacao.Retrato retrato;
    private LinearLayout topo, avisos, doca, docaFim;
    private TextView nome, situacao, avisoOutro, avisoPip, avisoRede;
    private ImageView seloMic;
    private EstiloLigacao.Botao bAlto, bCam, bVirar, bMic, bFim;
    private FrameLayout lista;
    private boolean trocado, uiEscondida, emPip, fechando, pipLigado;
    private long uiDesde;
    private int cima, chao;

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        l = LigacaoNativa.atual();
        if (l == null) { finish(); return; }
        e = new EstiloLigacao(this);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // De ponta a ponta: a imagem passa por baixo do relógio e dos botões do celular.
        getWindow().setStatusBarColor(Color.TRANSPARENT); getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams a = getWindow().getAttributes(); a.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(a); }
        // Android 16+: o "voltar" não chama mais o onBackPressed e fechava a tela da ligação.
        if (Build.VERSION.SDK_INT >= 33) try { getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::voltar); } catch (Exception ignored) {}
        uiDesde = SystemClock.elapsedRealtime();
        setVolumeControlStream(android.media.AudioManager.STREAM_VOICE_CALL); // os botões de volume mexem na ligação
        montar();
        l.ouvir(this);
        raiz.post(() -> raiz.postOnAnimation(() -> h.post(() -> { if (l != null) l.telaApareceu(); })));
        h.post(relogio);
        final String url = l.foto, quem = l.nome;
        Bitmap g = Notificador.fotoGuardada(url);
        if (g != null) { retrato.foto(g); fundo.foto(g); }
        else if (!url.isEmpty()) new Thread(() -> { Notificador.foto(url, quem); Bitmap b = Notificador.fotoGuardada(url); if (b != null) runOnUiThread(() -> { retrato.foto(b); fundo.foto(b); }); }).start();
    }

    // ---------- montagem ----------
    private void montar() {
        raiz = new FrameLayout(this); raiz.setBackground(fundo);
        grande = new TelaVideo(this, LigacaoNativa.contextoEgl());
        pequena = new TelaVideo(this, LigacaoNativa.contextoEgl());
        raiz.addView(grande, new FrameLayout.LayoutParams(-1, -1));

        retrato = e.new Retrato(148); retrato.foto(Notificador.iniciais(l.nome));
        FrameLayout.LayoutParams lr = new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER); lr.bottomMargin = e.px(40);
        raiz.addView(retrato, lr);
        // Tocar fora dos botões esconde/mostra o que está por cima do vídeo.
        raiz.setOnClickListener(v -> { if (videoCheio()) { uiEscondida = !uiEscondida; uiDesde = SystemClock.elapsedRealtime(); pintar(); } });

        topo = new LinearLayout(this); topo.setOrientation(LinearLayout.VERTICAL); topo.setGravity(Gravity.CENTER_HORIZONTAL);
        topo.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0x99000000, 0}));
        FrameLayout linha = new FrameLayout(this);
        LinearLayout textos = new LinearLayout(this); textos.setOrientation(LinearLayout.VERTICAL); textos.setGravity(Gravity.CENTER_HORIZONTAL);
        nome = e.texto(l.nome, 23, Color.WHITE, true); nome.setMaxLines(1); nome.setEllipsize(android.text.TextUtils.TruncateAt.END);
        situacao = e.texto("", 15.5f, 0xE6FFFFFF, false); situacao.setPadding(0, e.px(6), 0, 0);
        textos.addView(nome); textos.addView(situacao);
        FrameLayout.LayoutParams lt = new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER); lt.leftMargin = lt.rightMargin = e.px(56);
        linha.addView(textos, lt);
        linha.addView(e.redondinho(R.drawable.ic_lig_minimizar, "Minimizar a ligação", this::voltar), new FrameLayout.LayoutParams(e.px(44), e.px(44), Gravity.START | Gravity.CENTER_VERTICAL));
        View conversa = e.redondinho(R.drawable.ic_lig_mensagem, "Abrir a conversa", () -> abrirConversa(""));
        conversa.setVisibility(l.conv.isEmpty() ? View.GONE : View.VISIBLE);
        linha.addView(conversa, new FrameLayout.LayoutParams(e.px(44), e.px(44), Gravity.END | Gravity.CENTER_VERTICAL));
        topo.addView(linha, new LinearLayout.LayoutParams(-1, -2));
        raiz.addView(topo, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));

        // Avisos numa coluna própria: continuam à vista com os botões escondidos.
        avisos = new LinearLayout(this); avisos.setOrientation(LinearLayout.VERTICAL); avisos.setGravity(Gravity.CENTER_HORIZONTAL);
        avisoOutro = e.pilula("", 0, 0xB3101A21); avisoOutro.setOnClickListener(v -> {}); avisoOutro.setClickable(false);
        avisoRede = e.pilula("A internet está fraca", R.drawable.ic_lig_sinal, 0xB37A4B00); avisoRede.setClickable(false);
        avisoPip = e.pilula("Janelinha desligada · Ativar", 0, 0xB3101A21); avisoPip.setOnClickListener(v -> JanelaPip.abrirAjuste(this));
        for (TextView t : new TextView[]{avisoOutro, avisoRede, avisoPip}) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2); p.bottomMargin = e.px(8); t.setVisibility(View.GONE); avisos.addView(t, p); }
        raiz.addView(avisos, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));

        int larg = Math.min(e.px(112), Math.round(getResources().getDisplayMetrics().widthPixels * .29f));
        quadro = new FrameLayout(this); quadro.setElevation(e.px(8));
        quadro.setBackground(EstiloLigacao.redondo(0xFF0D161C, e.px(16)));
        pequena.cantos(e.px(16));
        quadro.addView(pequena, new FrameLayout.LayoutParams(-1, -1));
        seloMic = new ImageView(this); seloMic.setImageResource(R.drawable.ic_lig_mic_off); seloMic.setColorFilter(Color.WHITE);
        seloMic.setPadding(e.px(6), e.px(6), e.px(6), e.px(6)); seloMic.setBackground(EstiloLigacao.redondo(0x99000000, e.px(14)));
        FrameLayout.LayoutParams sm = new FrameLayout.LayoutParams(e.px(28), e.px(28), Gravity.TOP | Gravity.START); sm.leftMargin = sm.topMargin = e.px(6);
        quadro.addView(seloMic, sm);
        quadro.setOnTouchListener(this::arrastarQuadro);
        quadro.setContentDescription("Trocar os vídeos de lugar");
        raiz.addView(quadro, new FrameLayout.LayoutParams(larg, Math.round(larg * 1.45f)));

        montarDoca();
        topo.setPadding(e.px(14), e.px(12), e.px(14), e.px(26)); // celular sem barras: a folga fica
        raiz.setOnApplyWindowInsetsListener((v, ins) -> {
            if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets b = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()); cima = b.top; chao = b.bottom; }
            else { cima = ins.getSystemWindowInsetTop(); chao = ins.getSystemWindowInsetBottom(); }
            topo.setPadding(e.px(14), cima + e.px(12), e.px(14), e.px(26));
            for (View d : new View[]{doca, docaFim}) { FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) d.getLayoutParams(); p.bottomMargin = chao + e.px(14); d.setLayoutParams(p); }
            return ins;
        });
        raiz.addOnLayoutChangeListener((v, a, b, c, d, f, g, i, j) -> arrumar(false));
        setContentView(raiz);
        pintar();
    }
    private void montarDoca() {
        // Botões do tamanho que cabe: celular estreito e tela dividida não cortam o Encerrar.
        float livre = getResources().getDisplayMetrics().widthPixels / e.dp - 24 - 20;
        float t = Math.max(42, Math.min(56, (livre - 5 * 8) / 5.35f));
        bAlto = e.new Botao(R.drawable.ic_lig_alto, "Viva-voz", t, t);
        bCam = e.new Botao(R.drawable.ic_lig_video, "Câmera", t, t);
        bVirar = e.new Botao(R.drawable.ic_lig_virar, "Virar", t, t);
        bMic = e.new Botao(R.drawable.ic_lig_mic, "Microfone", t, t);
        bFim = e.new Botao(R.drawable.ic_lig_recusar, "Encerrar", t * 1.35f, t);
        bFim.pintar(R.drawable.ic_lig_recusar, "Encerrar", EstiloLigacao.VERMELHO, Color.WHITE);
        bAlto.aoTocar(this::som); bCam.aoTocar(this::camera);
        bVirar.aoTocar(() -> l.virarCamera()); bMic.aoTocar(() -> l.alternarMic()); bFim.aoTocar(() -> l.encerrar());
        bVirar.setContentDescription("Virar a câmera"); bFim.setContentDescription("Encerrar a ligação");
        doca = novaDoca();
        for (EstiloLigacao.Botao b : new EstiloLigacao.Botao[]{bAlto, bCam, bVirar, bMic}) doca.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        doca.addView(bFim, new LinearLayout.LayoutParams(0, -2, 1.35f));

        docaFim = novaDoca();
        EstiloLigacao.Botao x = e.new Botao(R.drawable.ic_lig_fechar, "Fechar", 58, 58), de = e.new Botao(R.drawable.ic_lig_atender, "Ligar de novo", 58, 58), m = e.new Botao(R.drawable.ic_lig_mensagem, "Mensagem", 58, 58);
        de.pintar(l.video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender, "Ligar de novo", EstiloLigacao.VERDE, Color.WHITE);
        x.aoTocar(this::finish); de.aoTocar(this::ligarDeNovo); m.aoTocar(() -> { abrirConversa(""); finish(); });
        for (EstiloLigacao.Botao b : new EstiloLigacao.Botao[]{x, de, m}) docaFim.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        if (l.conv.isEmpty()) { m.setVisibility(View.GONE); }
        docaFim.setVisibility(View.GONE);
    }
    private LinearLayout novaDoca() {
        LinearLayout d = new LinearLayout(this); d.setGravity(Gravity.CENTER);
        d.setBackground(EstiloLigacao.redondo(0xB80A1218, e.px(30))); d.setPadding(e.px(10), e.px(13), e.px(10), e.px(11));
        d.setClickable(true); // toque entre os botões não esconde a tela
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM); p.leftMargin = p.rightMargin = e.px(12); p.bottomMargin = e.px(16);
        raiz.addView(d, p);
        return d;
    }

    // ---------- botões ----------
    private void som() {
        Set<String> tem = l.saidas();
        if (!SaidaDoSom.precisaLista(tem)) { l.usarSaida(SaidaDoSom.alternar(l.saida)); return; }
        fecharLista();
        lista = new FrameLayout(this); lista.setBackgroundColor(0x99000000); lista.setOnClickListener(v -> fecharLista());
        LinearLayout cx = new LinearLayout(this); cx.setOrientation(LinearLayout.VERTICAL); cx.setClickable(true);
        cx.setBackground(EstiloLigacao.redondo(0xFF111A20, e.px(24))); cx.setPadding(e.px(8), e.px(18), e.px(8), e.px(12));
        TextView tit = e.texto("Por onde sai o som", 16, Color.WHITE, true); tit.setPadding(0, 0, 0, e.px(10)); cx.addView(tit);
        for (String s : new String[]{"bluetooth", "fio", "alto", "fone"}) {
            if (!tem.contains(s)) continue;
            boolean esta = s.equals(l.saida);
            TextView op = e.texto(l.nomeDoFone(s), 16, esta ? 0xFF7FD9FF : Color.WHITE, esta);
            op.setGravity(Gravity.CENTER_VERTICAL | Gravity.START); op.setPadding(e.px(16), e.px(15), e.px(16), e.px(15)); op.setMaxLines(1);
            op.setBackground(EstiloLigacao.comToque(EstiloLigacao.redondo(esta ? 0x2200ADEE : 0, e.px(16)), e.px(16)));
            e.icone(op, iconeSaida(s), 23); op.setCompoundDrawablePadding(e.px(14));
            op.setContentDescription(l.nomeDoFone(s) + (esta ? ", em uso" : ""));
            op.setOnClickListener(v -> { l.usarSaida(s); fecharLista(); });
            cx.addView(op, new LinearLayout.LayoutParams(-1, -2));
        }
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM); p.leftMargin = p.rightMargin = e.px(12); p.bottomMargin = chao + e.px(14);
        lista.addView(cx, p);
        raiz.addView(lista, new FrameLayout.LayoutParams(-1, -1)); lista.setElevation(e.px(16));
    }
    private boolean fecharLista() { if (lista == null) return false; raiz.removeView(lista); lista = null; return true; }
    private static int iconeSaida(String s) {
        return "alto".equals(s) ? R.drawable.ic_lig_alto : "bluetooth".equals(s) ? R.drawable.ic_lig_bluetooth : "fio".equals(s) ? R.drawable.ic_lig_fone : R.drawable.ic_lig_ouvido;
    }
    private void camera() {
        int r = l.alternarCamera();
        if (r == 1) try { requestPermissions(new String[]{Manifest.permission.CAMERA}, PEDIDO_CAMERA); } catch (Exception ignored) {}
        else if (r == 2) avisar("Não deu para ligar a câmera nesta ligação");
    }
    @Override
    public void onRequestPermissionsResult(int pedido, String[] perms, int[] res) {
        super.onRequestPermissionsResult(pedido, perms, res);
        if (pedido != PEDIDO_CAMERA || l == null || l.terminou()) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) camera(); else avisar("Sem a permissão, a câmera não liga");
    }
    private void avisar(String t) { try { android.widget.Toast.makeText(this, t, android.widget.Toast.LENGTH_SHORT).show(); } catch (Exception ignored) {} }

    private void abrirConversa(String mais) {
        // Com o app já aberto: direto na conversa, sem recarregar o Mensagens antes.
        if (mais.isEmpty() && MainActivity.aberta() != null && MensagensPlugin.abrirDireto(l.conv)) { startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)); return; }
        startActivity(MainActivity.abrirPagina(this, "mensagens.html?conversa=" + l.conv + mais).setAction("hf.MSG." + l.id + mais)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
    }
    private void ligarDeNovo() {
        final android.content.Context c = getApplicationContext();
        LigacaoNativa nova = LigacaoNativa.ligarSemPagina(c, l.outro, l.conv, l.nome, l.foto, l.video);
        if (nova == null) { avisar("Não foi possível ligar agora"); return; }
        if (!isFinishing() && nova != l) recreate();
    }

    // ---------- meu quadro ----------
    private float dx, dy, x0, y0; private boolean direita = true, embaixo = true, arrastando;
    private boolean arrastarQuadro(View v, MotionEvent m) {
        switch (m.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: x0 = m.getRawX(); y0 = m.getRawY(); dx = v.getX() - x0; dy = v.getY() - y0; v.animate().cancel(); arrastando = true; return true;
            case MotionEvent.ACTION_MOVE: v.setX(m.getRawX() + dx); v.setY(m.getRawY() + dy); return true;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL:
                arrastando = false;
                boolean toque = Math.hypot(m.getRawX() - x0, m.getRawY() - y0) < e.px(8);
                if (toque && m.getActionMasked() == MotionEvent.ACTION_UP) { if (l.temVideoRemoto() && l.temVideoLocal()) { trocado = !trocado; pintar(); } }
                else { direita = v.getX() + v.getWidth() / 2f > raiz.getWidth() / 2f; embaixo = v.getY() + v.getHeight() / 2f > raiz.getHeight() / 2f; }
                arrumar(true); return true;
        }
        return true;
    }
    /** Lugar das peças que dependem umas das outras: avisos embaixo do nome, foto no meio, meu quadro num canto livre. */
    private void arrumar(boolean animar) {
        if (raiz == null || raiz.getWidth() == 0 || doca == null) return;
        boolean limpo = !comUi();
        float inicio = limpo ? cima + e.px(12) : topo.getBottom() - e.px(12);
        avisos.setTranslationY(inicio);
        float base = limpo ? raiz.getHeight() - chao - e.px(14) : doca.getTop() - e.px(12);
        float altAvisos = avisos.getHeight() == 0 ? 0 : avisos.getHeight();
        float espaco = doca.getTop() - (topo.getBottom() + altAvisos);
        float s = Math.max(.35f, Math.min(1, espaco / e.px(210)));
        retrato.setScaleX(s); retrato.setScaleY(s);
        if (espaco > 0) retrato.setY(topo.getBottom() + altAvisos + (espaco - retrato.getHeight()) / 2f);
        if (arrastando) return;
        float m = e.px(14), x = direita ? raiz.getWidth() - quadro.getWidth() - m : m;
        float y = embaixo ? base - quadro.getHeight() : inicio + altAvisos + e.px(4);
        if (animar && quadro.getVisibility() == View.VISIBLE) quadro.animate().x(x).y(y).setDuration(180).start();
        else { quadro.animate().cancel(); quadro.setX(x); quadro.setY(y); }
    }

    // ---------- desenho ----------
    private boolean videoCheio() { return l != null && !l.terminou() && l.temVideoRemoto() && l.fase == LigacaoNativa.Fase.CONECTADA; }
    private boolean comUi() { return !emPip && !(uiEscondida && videoCheio()); }
    private org.webrtc.VideoSink sinkLocal, sinkRemoto;

    @Override public void mudou() { pintar(); }
    static String tempo(long seg) { return seg >= 3600 ? String.format(java.util.Locale.ROOT, "%d:%02d:%02d", seg / 3600, seg / 60 % 60, seg % 60) : String.format(java.util.Locale.ROOT, "%d:%02d", seg / 60, seg % 60); }
    private String textoSituacao() {
        if (l.terminou()) return !l.aviso.isEmpty() && l.inicio == 0 ? l.aviso : l.duracaoFim > 0 ? "Chamada encerrada · " + tempo(l.duracaoFim) : "Chamada encerrada";
        switch (l.fase) {
            case CONECTADA: return tempo(Math.max(0, (System.currentTimeMillis() - l.inicio) / 1000));
            case RECONECTANDO: return "Reconectando…";
            case CHAMANDO: return l.aviso.isEmpty() ? "Chamando…" : l.aviso;
            default: return l.aviso.isEmpty() ? "Conectando…" : l.aviso;
        }
    }
    private static void ver(View v, boolean sim) { int q = sim ? View.VISIBLE : View.GONE; if (v.getVisibility() != q) v.setVisibility(q); }

    private void pintar() {
        if (l == null || raiz == null || isDestroyed()) return;
        boolean acabou = l.terminou(), conectada = l.fase == LigacaoNativa.Fase.CONECTADA;
        String s = textoSituacao();
        if (!s.contentEquals(situacao.getText())) situacao.setText(s);

        // Vídeos: quem ocupa a tela e quem fica no quadro.
        boolean rem = !acabou && l.temVideoRemoto() && l.inicio > 0, loc = !acabou && l.temVideoLocal();
        if (!rem || !loc) trocado = false;
        boolean localGrande = loc && (l.inicio == 0 || trocado);
        TelaVideo telaLocal = loc ? localGrande ? grande : pequena : null, telaRemota = rem ? trocado ? pequena : grande : null;
        // Fora da vista a imagem pode estar na janelinha do app: não toma de volta.
        if ((aVista || emPip) && (telaLocal != sinkLocal || telaRemota != sinkRemoto)) {
            sinkLocal = telaLocal; sinkRemoto = telaRemota;
            grande.limpar(); pequena.limpar();
            if (!acabou) l.telas(telaLocal, telaRemota);
        }
        if (telaLocal != null) telaLocal.espelho(l.cameraFrente());
        if (telaRemota != null) telaRemota.espelho(false);
        boolean cheia = localGrande || telaRemota == grande && rem;
        ver(grande, cheia); ver(retrato, !cheia);
        ver(quadro, !emPip && (telaLocal == pequena && loc || telaRemota == pequena && rem));
        ver(seloMic, !l.mic && telaLocal == pequena);
        retrato.ondas(!acabou && !conectada && l.fase != LigacaoNativa.Fase.RECONECTANDO);

        // Botões: o que está valendo.
        boolean fone = "fone".equals(l.saida);
        // Sem fone conectado é um liga/desliga; com fone, mostra por onde o som está saindo.
        boolean lista = SaidaDoSom.precisaLista(l.saidas());
        bAlto.ligado(lista ? iconeSaida(l.saida) : R.drawable.ic_lig_alto, !lista || "alto".equals(l.saida) ? "Viva-voz" : "bluetooth".equals(l.saida) ? "Bluetooth" : "fio".equals(l.saida) ? "Fone" : "Telefone", !fone);
        bAlto.setContentDescription("Som: " + SaidaDoSom.nome(l.saida));
        bCam.ligado(l.cam ? R.drawable.ic_lig_video : R.drawable.ic_lig_video_off, "Câmera", l.cam);
        bCam.setContentDescription(l.cam ? "Desligar a câmera" : "Ligar a câmera");
        if (l.mic) bMic.ligado(R.drawable.ic_lig_mic, "Microfone", false); else bMic.pintar(R.drawable.ic_lig_mic_off, "Mudo", Color.WHITE, EstiloLigacao.VERMELHO);
        bMic.setContentDescription(l.mic ? "Desligar o microfone" : "Ligar o microfone");
        ver(bVirar, l.cam);

        // Avisos.
        boolean espera = l.emEspera() && !acabou;
        String a = acabou || !conectada && !espera ? "" : l.aviso;
        if (!a.contentEquals(avisoOutro.getText())) { avisoOutro.setText(a); e.icone(avisoOutro, espera ? R.drawable.ic_lig_atender : !l.outroMic ? R.drawable.ic_lig_mic_off : R.drawable.ic_lig_video_off, 17); }
        ver(avisoOutro, !a.isEmpty() && !emPip);
        ver(avisoRede, conectada && l.qualidade == 1 && !emPip);
        ver(avisoPip, !acabou && !emPip && l.comVideo() && JanelaPip.existe(this) && !JanelaPip.permitida(this));

        // Botões somem sozinhos no vídeo; qualquer mudança para voz, espera ou fim traz de volta.
        if (!videoCheio() || espera || this.lista != null) { uiEscondida = false; if (!videoCheio() || espera) uiDesde = SystemClock.elapsedRealtime(); }
        else if (!uiEscondida && SystemClock.elapsedRealtime() - uiDesde > SOME_MS && !leitorDeTela()) uiEscondida = true;
        boolean ui = comUi(), oferece = acabou && l.semResposta();
        for (View v : new View[]{topo, doca}) { int q = ui ? View.VISIBLE : View.INVISIBLE; if (v == doca && oferece) q = View.INVISIBLE; if (v.getVisibility() != q) v.setVisibility(q); }
        ver(docaFim, oferece && !emPip);
        doca.setAlpha(acabou ? .45f : 1);
        for (EstiloLigacao.Botao b : new EstiloLigacao.Botao[]{bAlto, bCam, bVirar, bMic, bFim}) b.setEnabled(!acabou);
        raiz.post(() -> arrumar(true));

        if (Build.VERSION.SDK_INT >= 26 && (podePip() != pipLigado || pipLigado && (l.mic != pipMic || l.cam != pipCam))) {
            pipLigado = podePip(); pipMic = l.mic; pipCam = l.cam;
            try { setPictureInPictureParams(pipLigado ? JanelaPip.params(this, true) : new PictureInPictureParams.Builder().build()); } catch (Exception ignored) {}
            if (!pipLigado && Build.VERSION.SDK_INT >= 31) try { setPictureInPictureParams(new PictureInPictureParams.Builder().setAutoEnterEnabled(false).build()); } catch (Exception ignored) {}
        }
        if (acabou && !fechando) {
            fechando = true; fecharLista();
            h.removeCallbacks(relogio);
            h.postDelayed(() -> { LigacaoNativa n = LigacaoNativa.atual(); if (n == null || n == l || n.terminou()) finish(); else recreate(); }, emPip ? 300 : oferece ? 15000 : 1500);
        }
    }
    private boolean pipMic = true, pipCam = true;
    private boolean leitorDeTela() {
        android.view.accessibility.AccessibilityManager m = getSystemService(android.view.accessibility.AccessibilityManager.class);
        return m != null && m.isTouchExplorationEnabled();
    }

    // ---------- janelinha, fundo e volta ----------
    private boolean podePip() { return l != null && (l.comVideo() || emPip) && !l.terminou() && JanelaPip.existe(this); }
    private boolean entrarPip() {
        if (!podePip()) return false;
        try { return enterPictureInPictureMode(JanelaPip.params(this, true)); } catch (Exception x) { return false; }
    }
    @Override protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        // Botão de início no meio da chamada de vídeo: vira a janelinha (do Android 12 em diante o sistema faz sozinho).
        if (Build.VERSION.SDK_INT < 31) entrarPip();
    }
    // Saiu daqui sem a janelinha: no app, a ligação fica numa pílula ou janelinha própria; fora dele, a câmera pausa (JanelaNoApp).
    // A janelinha fechada no X passa por aqui também, e às vezes o Android só avisa que ela acabou depois.
    @Override protected void onStop() { super.onStop(); if (isChangingConfigurations()) return; aVista = false; if (Build.VERSION.SDK_INT < 24 || !isInPictureInPictureMode()) naJanelinha = false; JanelaNoApp.conferir(); }
    @Override protected void onStart() { super.onStart(); aVista = true; telasDeVolta(); JanelaNoApp.conferir(); }
    /** A janelinha do app pode ter ficado com a imagem: pede de novo. */
    private void telasDeVolta() { sinkLocal = sinkRemoto = null; if (l != null && !l.terminou()) l.telas(null, null); }
    @Override protected void onResume() { super.onResume(); naFrente = true; uiDesde = SystemClock.elapsedRealtime(); LigacaoServico.completar(this); pintar(); }
    @Override protected void onPause() { super.onPause(); naFrente = false; }
    @Override public void onPictureInPictureModeChanged(boolean pip, Configuration c) {
        super.onPictureInPictureModeChanged(pip, c);
        emPip = naJanelinha = pip; fecharLista();
        if (pip && abrirApp) mostrarApp();
        JanelaNoApp.conferir();
        uiEscondida = false; uiDesde = SystemClock.elapsedRealtime();
        pintar();
    }
    // Ligação nova logo depois de outra: a tela é a mesma (singleTask) e recomeça com a nova.
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        LigacaoNativa nova = LigacaoNativa.atual();
        if (nova != null && nova != l) recreate();
    }
    @Override public void onBackPressed() { voltar(); }
    private void voltar() {
        if (fecharLista()) return;
        if (l == null || l.terminou()) { finish(); return; }
        // Vídeo: vira a janelinha com o app embaixo. Voz: volta para o app e a notificação fixa traz de volta.
        // O app só abre DEPOIS que a janelinha existe: abrindo junto, ele tapava esta tela no meio da troca e a janelinha não saía.
        abrirApp = true;
        if (podePip() && JanelaPip.permitida(this) && entrarPip()) h.postDelayed(() -> { if (abrirApp) mostrarApp(); }, 1500);
        else mostrarApp();
    }
    private boolean abrirApp;
    private void mostrarApp() {
        abrirApp = false;
        startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
    }
    @Override protected void onDestroy() {
        naFrente = false;
        if (!isChangingConfigurations()) { aVista = naJanelinha = false; JanelaNoApp.conferir(); }
        h.removeCallbacksAndMessages(null);
        if (l != null) { l.largar(this); if (grande != null) { l.largarTela(grande); l.largarTela(pequena); } }
        // As telas soltam depois de a ligação parar de mandar imagem para elas (o pedido acima entra na fila antes).
        final TelaVideo g = grande, p = pequena;
        if (g != null) new Handler(Looper.getMainLooper()).post(() -> { g.soltar(); p.soltar(); });
        super.onDestroy();
    }
}
