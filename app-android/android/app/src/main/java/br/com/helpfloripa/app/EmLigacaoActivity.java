package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.res.Configuration;
import android.graphics.drawable.Icon;
import android.util.Rational;
import android.view.WindowInsets;
import java.util.Collections;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.webrtc.RendererCommon;
import org.webrtc.SurfaceViewRenderer;

/**
 * Tela da ligação nativa (LigacaoNativa), no padrão da tela de chamada recebida (ChamadaActivity): fundo escuro com o
 * brilho ciano, nome, situação ("Chamando…", "Conectando…", 02:15, "Reconectando…"), selo da criptografia, a foto (voz) ou
 * o vídeo da outra pessoa em tela cheia com o meu num quadradinho que se arrasta (vídeo), o aviso quando a outra pessoa
 * silencia ou desliga a câmera, e embaixo Silenciar · Alto-falante · Câmera · Virar · Encerrar.
 * Voltar não encerra: a pessoa vai para o app e a ligação continua (notificação fixa do LigacaoServico, como no WhatsApp).
 */
public class EmLigacaoActivity extends Activity implements LigacaoNativa.Ouvinte {
    private LigacaoNativa l;
    private float dp;
    private TextView situacao, avisoOutro, avisoPip;
    private ImageView foto;
    private SurfaceViewRenderer remoto, local;
    private View bMic, bAlto, bCam, bVirar;
    private LinearLayout topo, baixo;
    private boolean emPip, uiEscondida, localMexido;
    private int insetCima, insetBaixo;
    private boolean pipLigado, fechando;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable relogio = new Runnable() { @Override public void run() { pintar(); h.postDelayed(this, 1000); } };

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        l = LigacaoNativa.atual();
        if (l == null) { finish(); return; }
        dp = getResources().getDisplayMetrics().density;
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(0xFF04121B);
        getWindow().setNavigationBarColor(Color.BLACK);
        montar();
        ligarVoltar();
        l.ouvir(this);
        h.post(relogio);
        new Thread(() -> {
            Bitmap b = Notificador.foto(l.foto, l.nome);
            runOnUiThread(() -> { if (b != null && foto != null) foto.setImageBitmap(b); });
        }).start();
    }

    private int px(float v) { return Math.round(v * dp); }

    private TextView texto(String t, float sp, int cor, boolean negrito) {
        TextView v = new TextView(this);
        v.setText(t); v.setTextColor(cor); v.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); v.setGravity(Gravity.CENTER);
        if (negrito) v.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        v.setShadowLayer(px(4), 0, px(1), 0x99000000);
        return v;
    }

    private int tamBotao = 58;
    private View botao(int cor, int icone, String rotulo, View.OnClickListener f) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL); c.setGravity(Gravity.CENTER_HORIZONTAL);
        FrameLayout b = new FrameLayout(this);
        GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(cor);
        b.setBackground(g);
        ImageView i = new ImageView(this); i.setImageResource(icone); i.setColorFilter(Color.WHITE);
        int ic = Math.round(tamBotao * 0.45f);
        b.addView(i, new FrameLayout.LayoutParams(px(ic), px(ic), Gravity.CENTER));
        c.addView(b, new LinearLayout.LayoutParams(px(tamBotao), px(tamBotao)));
        TextView t = texto(rotulo, tamBotao < 52 ? 11 : 12, 0xCCFFFFFF, false); t.setPadding(0, px(6), 0, 0);
        t.setMaxLines(1); t.setEllipsize(android.text.TextUtils.TruncateAt.END);
        c.addView(t);
        c.setOnClickListener(f);
        c.setContentDescription(rotulo);
        c.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        c.setTag(b);
        return c;
    }
    private void aceso(View coluna, boolean sim) {
        View b = (View) coluna.getTag();
        GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL);
        g.setColor(sim ? 0xFFFFFFFF : 0x33FFFFFF);
        b.setBackground(g);
        ImageView i = (ImageView) ((FrameLayout) b).getChildAt(0);
        i.setColorFilter(sim ? 0xFF04121B : Color.WHITE);
    }

    private void montar() {
        FrameLayout raiz = new FrameLayout(this);
        GradientDrawable fundo = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF04121B, 0xFF020A10, 0xFF000000});
        raiz.setBackground(fundo);

        remoto = new SurfaceViewRenderer(this);
        local = new SurfaceViewRenderer(this);
        try {
            remoto.init(LigacaoNativa.contextoEgl(), null); remoto.setScalingType(RendererCommon.ScalingType.SCALE_ASPECT_FILL);
            local.init(LigacaoNativa.contextoEgl(), null); local.setScalingType(RendererCommon.ScalingType.SCALE_ASPECT_FILL);
            local.setZOrderMediaOverlay(true); local.setMirror(true);
        } catch (Exception ignored) {}
        raiz.addView(remoto, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        remoto.setVisibility(View.GONE);

        foto = new ImageView(this);
        foto.setScaleType(ImageView.ScaleType.CENTER_CROP);
        foto.setImageBitmap(Notificador.iniciais(l.nome));
        FrameLayout.LayoutParams lf = new FrameLayout.LayoutParams(px(140), px(140), Gravity.CENTER);
        lf.bottomMargin = px(70);
        raiz.addView(foto, lf);

        topo = new LinearLayout(this);
        topo.setOrientation(LinearLayout.VERTICAL); topo.setGravity(Gravity.CENTER_HORIZONTAL);
        topo.setPadding(px(24), px(40), px(24), px(16));
        topo.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0x99000000, 0x00000000}));
        TextView nome = texto(l.nome, 28, Color.WHITE, true); nome.setMaxLines(2);
        topo.addView(nome);
        situacao = texto("", 16, 0xD9FFFFFF, false); situacao.setPadding(0, px(6), 0, 0);
        topo.addView(situacao);
        TextView cripto = texto("🔒 Criptografada de aparelho a aparelho", 12, 0x99FFFFFF, false); cripto.setPadding(0, px(6), 0, 0);
        topo.addView(cripto);
        avisoOutro = texto("", 13, Color.WHITE, false);
        GradientDrawable pil = new GradientDrawable(); pil.setCornerRadius(px(20)); pil.setColor(0x99000000);
        avisoOutro.setBackground(pil); avisoOutro.setPadding(px(14), px(6), px(14), px(6)); avisoOutro.setMaxLines(2);
        LinearLayout.LayoutParams la = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        la.topMargin = px(12);
        topo.addView(avisoOutro, la);
        avisoOutro.setOnClickListener(v -> { if (l != null && l.emEspera()) Telefonia.retomar(l.id); });
        // Janelinha desligada nas configurações do celular (Xiaomi e alguns Samsung vêm assim): saindo do app, o vídeo
        // não teria onde aparecer. Mostra o atalho para ligar.
        avisoPip = texto("Janelinha flutuante desligada · Ativar", 13, 0xFF7FE3FF, false);
        GradientDrawable pp = new GradientDrawable(); pp.setCornerRadius(px(20)); pp.setColor(0x99000000); pp.setStroke(px(1), 0x667FE3FF);
        avisoPip.setBackground(pp); avisoPip.setPadding(px(14), px(6), px(14), px(6)); avisoPip.setMaxLines(2);
        avisoPip.setOnClickListener(v -> JanelaPip.abrirAjuste(this));
        avisoPip.setVisibility(View.GONE);
        LinearLayout.LayoutParams lp2 = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp2.topMargin = px(10);
        topo.addView(avisoPip, lp2);
        raiz.addView(topo, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP));

        // A minha imagem: embaixo à direita, logo acima dos botões (como no WhatsApp), sem tampar o nome e os avisos.
        // Arrasta e, ao soltar, gruda no canto mais perto.
        int largLocal = Math.min(px(108), Math.round(getResources().getDisplayMetrics().widthPixels * 0.28f));
        FrameLayout.LayoutParams ll = new FrameLayout.LayoutParams(largLocal, Math.round(largLocal * 4f / 3f), Gravity.BOTTOM | Gravity.END);
        ll.rightMargin = px(14); ll.bottomMargin = px(160);
        raiz.addView(local, ll);
        local.setVisibility(View.GONE);
        local.setOnTouchListener(this::arrastarLocal);
        local.addOnLayoutChangeListener((v, a, b2, c, d, e, f, g, hh) -> posicionarLocal(false));

        // Botões do tamanho que cabe na tela (celular estreito, letra grande do sistema, tela dividida).
        int n = 5; // Silenciar · Alto-falante · Câmera · (Virar, com a câmera ligada) · Encerrar
        float largDp = getResources().getDisplayMetrics().widthPixels / dp - 24 - 16;
        tamBotao = Math.max(44, Math.min(58, Math.round(largDp / n - 12)));
        baixo = new LinearLayout(this);
        baixo.setOrientation(LinearLayout.HORIZONTAL); baixo.setGravity(Gravity.CENTER);
        GradientDrawable cartao = new GradientDrawable(); cartao.setCornerRadius(px(28)); cartao.setColor(0xCC0B1A22);
        baixo.setBackground(cartao);
        baixo.setPadding(px(8), px(14), px(8), px(12));
        bMic = botao(0x33FFFFFF, R.drawable.ic_lig_mic, "Silenciar", v -> l.alternarMic());
        bAlto = botao(0x33FFFFFF, R.drawable.ic_lig_alto, "Alto-falante", v -> l.alternarAlto());
        bCam = botao(0x33FFFFFF, R.drawable.ic_lig_video, "Câmera", v -> camera());
        bVirar = botao(0x33FFFFFF, R.drawable.ic_lig_virar, "Virar", v -> l.virarCamera());
        View bFim = botao(0xFFE5484D, R.drawable.ic_lig_recusar, "Encerrar", v -> l.encerrar());
        baixo.addView(bMic); baixo.addView(bAlto);
        // Câmera também na ligação de voz (liga no meio, como no site).
        baixo.addView(bCam); baixo.addView(bVirar);
        baixo.addView(bFim);
        FrameLayout.LayoutParams lb = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM);
        lb.leftMargin = px(12); lb.rightMargin = px(12); lb.bottomMargin = px(28);
        raiz.addView(baixo, lb);
        // Tocar no vídeo esconde/mostra os botões e o nome (no vídeo, para ver a outra pessoa inteira).
        remoto.setOnClickListener(v -> { uiEscondida = !uiEscondida; pintarUi(); });
        // Barras do sistema (relógio em cima, gestos embaixo): o conteúdo fica fora delas, em qualquer celular.
        raiz.setOnApplyWindowInsetsListener((v, ins) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                insetCima = b.top; insetBaixo = b.bottom;
            } else { insetCima = ins.getSystemWindowInsetTop(); insetBaixo = ins.getSystemWindowInsetBottom(); }
            topo.setPadding(px(24), insetCima + px(28), px(24), px(16));
            FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) baixo.getLayoutParams();
            p.bottomMargin = insetBaixo + px(16); baixo.setLayoutParams(p);
            return ins;
        });
        baixo.addOnLayoutChangeListener((v, a, b2, c, d, e, f, g, hh) -> posicionarLocal(false));
        setContentView(raiz);
        l.telas(local, remoto);
        pintar();
    }

    // ---------- câmera (também no meio de uma ligação de voz) ----------
    private static final int PEDIDO_CAMERA = 71;
    private void camera() {
        if (l == null) return;
        int r = l.alternarCamera();
        if (r == 1) { try { requestPermissions(new String[]{android.Manifest.permission.CAMERA}, PEDIDO_CAMERA); } catch (Exception ignored) {} }
        else if (r == 2) avisoRapido("Não deu para ligar a câmera nesta ligação");
    }
    @Override
    public void onRequestPermissionsResult(int pedido, String[] perms, int[] res) {
        super.onRequestPermissionsResult(pedido, perms, res);
        if (pedido != PEDIDO_CAMERA || l == null || l.terminou()) return;
        if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) camera();
        else avisoRapido("Sem a permissão da câmera ela não liga");
    }
    private void avisoRapido(String t) {
        try { android.widget.Toast.makeText(this, t, android.widget.Toast.LENGTH_SHORT).show(); } catch (Exception ignored) {}
    }

    private float dx, dy;
    private boolean localDireita = true, localEmbaixo = true, arrastando;
    private boolean arrastarLocal(View v, MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: dx = v.getX() - e.getRawX(); dy = v.getY() - e.getRawY(); v.animate().cancel(); arrastando = true; return true;
            case MotionEvent.ACTION_MOVE: v.setX(e.getRawX() + dx); v.setY(e.getRawY() + dy); return true;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL:
                View pai = (View) v.getParent();
                localDireita = v.getX() + v.getWidth() / 2f > pai.getWidth() / 2f;
                localEmbaixo = v.getY() + v.getHeight() / 2f > pai.getHeight() / 2f;
                arrastando = false; localMexido = true; posicionarLocal(true); return true;
        }
        return true;
    }
    /** Põe a minha imagem num dos 4 cantos livres: entre o nome (em cima) e os botões (embaixo). */
    private void posicionarLocal(boolean animar) {
        if (arrastando) return; // o relógio redesenha a cada segundo: puxava a imagem de volta no meio do arrasto
        View pai = (View) local.getParent();
        if (pai == null || pai.getWidth() == 0 || local.getWidth() == 0) return;
        float m = px(14);
        float x = localDireita ? pai.getWidth() - local.getWidth() - m : m;
        float cima = (uiEscondida || emPip ? insetCima + m : topo.getBottom() + px(4));
        float baixoY = (uiEscondida || emPip ? pai.getHeight() - insetBaixo - m : baixo.getTop() - px(12)) - local.getHeight();
        float y = localEmbaixo || !localMexido ? Math.max(cima, baixoY) : cima;
        if (animar) local.animate().x(x).y(y).setDuration(180).start(); else { local.setX(x); local.setY(y); }
    }
    private void pintarUi() {
        boolean some = emPip || (uiEscondida && l != null && l.temVideoRemoto());
        topo.setVisibility(some ? View.INVISIBLE : View.VISIBLE);
        baixo.setVisibility(some ? View.INVISIBLE : View.VISIBLE);
        if (emPip) { avisoOutro.setVisibility(View.GONE); local.setVisibility(View.GONE); }
        local.post(() -> posicionarLocal(true));
    }

    // ---------- janelinha flutuante (picture-in-picture), como no WhatsApp ----------
    private boolean podePip() {
        return l != null && l.comVideo() && !l.terminou() && JanelaPip.existe(this);
    }
    private PictureInPictureParams paramsPip() { return JanelaPip.params(this, true); }
    private boolean entrarPip() {
        if (!podePip()) return false;
        try { return enterPictureInPictureMode(paramsPip()); } catch (Exception e) { return false; }
    }
    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        // Botão de início ou trocar de app no meio da chamada de vídeo: a ligação vira uma janelinha por cima dos outros
        // apps e o vídeo continua (antes a tela ia para trás e a imagem congelava).
        if (Build.VERSION.SDK_INT < 31) entrarPip();
    }
    // Foi para o fundo sem a janelinha (janelinha desligada, ou a pessoa fechou a janelinha no X): o Android corta a câmera
    // de quem não está à vista e a outra pessoa veria a imagem congelada. A câmera pausa e a outra pessoa vê "saiu do app";
    // a voz continua. Voltando, a câmera volta sozinha (se estava ligada).
    @Override
    protected void onStop() {
        super.onStop();
        if (l != null && !l.terminou() && !emPip && !isChangingConfigurations()) l.fundo(true);
    }
    @Override
    protected void onStart() {
        super.onStart();
        if (l != null && !l.terminou()) l.fundo(false);
    }
    @Override
    protected void onResume() {
        super.onResume();
        LigacaoServico.completar(this);
        pintar(); // voltou das configurações da janelinha: o aviso some
    }
    @Override
    public void onPictureInPictureModeChanged(boolean pip, Configuration c) {
        super.onPictureInPictureModeChanged(pip, c);
        emPip = pip;
        // Fechou a janelinha no X: a tela vai para o fundo (onStop chega depois e pausa a câmera).
        if (!pip && l != null && !l.terminou()) l.fundo(false);
        pintar();
    }

    @Override public void mudou() { pintar(); }

    private void pintar() {
        if (l == null) return;
        String s;
        switch (l.fase) {
            case CHAMANDO: s = "Chamando…"; break;
            case CONECTANDO: s = "Conectando…"; break;
            case RECONECTANDO: s = "Reconectando…"; break;
            case CONECTADA: long seg = Math.max(0, (System.currentTimeMillis() - l.inicio) / 1000);
                s = seg >= 3600 ? String.format("%d:%02d:%02d", seg / 3600, seg / 60 % 60, seg % 60) : String.format("%02d:%02d", seg / 60, seg % 60); break;
            default: s = l.aviso.isEmpty() ? "Chamada encerrada" : l.aviso;
        }
        if (l.fase != LigacaoNativa.Fase.FIM && l.fase != LigacaoNativa.Fase.CONECTADA && !l.aviso.isEmpty() && l.fase != LigacaoNativa.Fase.RECONECTANDO) s = l.aviso;
        situacao.setText(s);
        // Em espera (ligação do chip no meio): o aviso vira o botão para voltar à ligação.
        boolean espera = l.emEspera() && l.fase == LigacaoNativa.Fase.CONECTADA;
        boolean mostraAviso = l.fase == LigacaoNativa.Fase.CONECTADA && (espera || !l.aviso.isEmpty());
        avisoOutro.setText(espera ? "Em espera · toque para voltar à ligação" : mostraAviso ? l.aviso : "");
        avisoOutro.setClickable(espera); avisoOutro.setVisibility(mostraAviso ? View.VISIBLE : View.GONE);
        boolean vidRemoto = l.temVideoRemoto() && l.fase == LigacaoNativa.Fase.CONECTADA;
        remoto.setVisibility(vidRemoto ? View.VISIBLE : View.GONE);
        foto.setVisibility(vidRemoto ? View.GONE : View.VISIBLE);
        local.setVisibility(l.temVideoLocal() ? View.VISIBLE : View.GONE);
        local.setMirror(l.cameraFrente());
        aceso(bMic, !l.mic);
        aceso(bAlto, l.alto);
        aceso(bCam, l.cam);
        bVirar.setVisibility(l.cam ? View.VISIBLE : View.GONE);
        avisoPip.setVisibility(l.comVideo() && !emPip && !l.terminou() && JanelaPip.existe(this) && !JanelaPip.permitida(this) ? View.VISIBLE : View.GONE);
        if (!vidRemoto) uiEscondida = false;
        pintarUi();
        if (Build.VERSION.SDK_INT >= 31 && podePip() != pipLigado) {
            pipLigado = podePip();
            try { setPictureInPictureParams(pipLigado ? paramsPip() : new PictureInPictureParams.Builder().setAutoEnterEnabled(false).build()); } catch (Exception ignored) {}
        }
        if (l.terminou() && !fechando) {
            fechando = true;
            h.removeCallbacks(relogio);
            // Na janelinha, fecha logo (não fica a janela preta por cima dos outros apps).
            h.postDelayed(() -> { LigacaoNativa a = LigacaoNativa.atual(); if (a == null || a == l || a.terminou()) finish(); else recreate(); }, emPip ? 300 : 1400);
        }
    }

    // Ligou de novo logo depois de desligar (a tela antiga ainda estava fechando): a tela é a mesma (singleTask), então
    // recomeça com a ligação nova — antes ela fechava 1,4 s depois e a ligação nova ficava sem tela.
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        LigacaoNativa nova = LigacaoNativa.atual();
        if (nova != null && nova != l) recreate();
    }

    // Android 16+ com o app feito para ele (targetSdk 36+): o "voltar" não chama mais o onBackPressed e, sem isto, FECHAVA a
    // tela da ligação (sem janelinha e sem como voltar para ela a não ser pela notificação). 22/12/2026.
    private void ligarVoltar() {
        if (Build.VERSION.SDK_INT >= 33) {
            try { getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::voltar); } catch (Exception ignored) {}
        }
    }
    @Override
    public void onBackPressed() { voltar(); }
    private void voltar() {
        // Chamada de vídeo: vira a janelinha e o app aparece embaixo dela.
        if (podePip() && entrarPip()) {
            startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
            return;
        }
        // Voz: como no WhatsApp, volta para o app e a ligação continua (a notificação fixa traz de volta).
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
    }

    @Override
    protected void onDestroy() {
        h.removeCallbacksAndMessages(null);
        if (l != null) { l.largar(this); if (!l.terminou()) l.telas(null, null); }
        try { remoto.release(); local.release(); } catch (Exception ignored) {}
        super.onDestroy();
    }
}
