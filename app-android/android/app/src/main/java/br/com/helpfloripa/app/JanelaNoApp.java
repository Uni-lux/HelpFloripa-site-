package br.com.helpfloripa.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Ligação minimizada DENTRO do app (23/12/2026, relato do dono: minimizando, a ligação continuava mas não ficava nada na tela).
 *   Voz: uma pílula com a foto, o tempo e o Encerrar. Vídeo: uma janelinha com a imagem da outra pessoa, para quando o Android não
 *   abre a dele (celular sem janelinha, desligada nos ajustes, ou fechada no X).
 * Fica por cima do site em qualquer página, arrasta e gruda no lado mais perto; tocar volta para a ligação. Aparece sempre que
 * há ligação, o app está na frente e nem a tela da ligação nem a janelinha do Android estão à vista.
 */
final class JanelaNoApp implements LigacaoNativa.Ouvinte {
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static JanelaNoApp viva;
    // O lugar escolhido vale para a próxima vez (fração da altura livre).
    private static boolean direita = true; private static float altura = .80f;

    /** Confere (já e depois da troca de tela) se ela deve estar aparecendo. */
    static void conferir() { H.removeCallbacks(VER); H.post(VER); H.postDelayed(VER2, 500); }
    private static final Runnable VER = JanelaNoApp::ver, VER2 = JanelaNoApp::ver;
    private static void ver() {
        LigacaoNativa l = LigacaoNativa.atual();
        MainActivity a = MainActivity.aberta();
        boolean liga = l != null && !l.terminou(), telaDela = EmLigacaoActivity.aVista || EmLigacaoActivity.naJanelinha;
        // Sem ninguém à vista, o Android corta a câmera: ela pausa e a outra pessoa é avisada.
        if (liga) l.fundo(!telaDela && !MainActivity.naFrente);
        boolean mostrar = liga && !telaDela && a != null && MainActivity.naFrente;
        if (viva != null && (!mostrar || viva.l != l || viva.a != a || viva.video != l.comVideo())) { viva.tirar(); viva = null; }
        if (mostrar && viva == null) viva = new JanelaNoApp(a, l);
    }
    /** Para o teste. */
    static View vista() { return viva == null ? null : viva.caixa; }

    private final MainActivity a; private final LigacaoNativa l; private final EstiloLigacao e; private final boolean video;
    private final FrameLayout raiz, caixa;
    private TextView tempo; private TelaVideo tela; private ImageView foto; private boolean comImagem;
    private final Runnable relogio = new Runnable() { @Override public void run() { pintar(); H.postDelayed(this, 1000); } };

    private JanelaNoApp(MainActivity a, LigacaoNativa l) {
        this.a = a; this.l = l; this.video = l.comVideo(); e = new EstiloLigacao(a);
        raiz = (FrameLayout) a.getWindow().getDecorView();
        caixa = new FrameLayout(a); caixa.setElevation(e.px(14));
        caixa.setContentDescription("Voltar para a ligação com " + l.nome);
        if (video) montarVideo(); else montarVoz();
        caixa.setVisibility(View.INVISIBLE); // aparece já no lugar
        raiz.addView(caixa, video ? new FrameLayout.LayoutParams(e.px(112), e.px(172), Gravity.TOP | Gravity.LEFT) : new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.LEFT));
        caixa.setOnTouchListener(this::arrastar);
        caixa.setOnClickListener(v -> abrir()); // leitor de tela
        raiz.addOnLayoutChangeListener(MUDOU);
        l.ouvir(this);
        H.post(relogio);
        final String url = l.foto;
        Bitmap b = Notificador.fotoGuardada(url);
        foto.setImageBitmap(b != null ? b : Notificador.iniciais(l.nome));
        if (b == null && !url.isEmpty()) new Thread(() -> { Notificador.foto(url, l.nome); Bitmap n = Notificador.fotoGuardada(url); if (n != null) H.post(() -> foto.setImageBitmap(n)); }).start();
    }
    private void montarVoz() {
        LinearLayout p = new LinearLayout(a); p.setGravity(Gravity.CENTER_VERTICAL); p.setPadding(e.px(6), e.px(6), e.px(6), e.px(6));
        GradientDrawable f = EstiloLigacao.redondo(0xF20C151B, e.px(28)); f.setStroke(e.px(1), 0x6600ADEE); caixa.setBackground(f);
        foto = new ImageView(a); p.addView(foto, new LinearLayout.LayoutParams(e.px(42), e.px(42)));
        tempo = e.texto("", 15.5f, Color.WHITE, true); tempo.setPadding(e.px(10), 0, e.px(12), 0); tempo.setMinWidth(e.px(66));
        p.addView(tempo);
        p.addView(encerrar(42), new LinearLayout.LayoutParams(e.px(42), e.px(42)));
        caixa.addView(p);
    }
    private void montarVideo() {
        GradientDrawable f = EstiloLigacao.redondo(0xFF0C151B, e.px(18)); caixa.setBackground(f);
        tela = new TelaVideo(a, LigacaoNativa.contextoEgl()); tela.cantos(e.px(18));
        caixa.addView(tela, new FrameLayout.LayoutParams(-1, -1));
        foto = new ImageView(a); FrameLayout.LayoutParams lf = new FrameLayout.LayoutParams(e.px(60), e.px(60), Gravity.CENTER); lf.bottomMargin = e.px(16);
        caixa.addView(foto, lf);
        tempo = e.texto("", 12, Color.WHITE, true); tempo.setPadding(e.px(8), e.px(4), e.px(8), e.px(4)); tempo.setBackground(EstiloLigacao.redondo(0x8C000000, e.px(12)));
        FrameLayout.LayoutParams lt = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL); lt.topMargin = e.px(7);
        caixa.addView(tempo, lt);
        FrameLayout.LayoutParams le = new FrameLayout.LayoutParams(e.px(40), e.px(40), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL); le.bottomMargin = e.px(8);
        caixa.addView(encerrar(40), le);
    }
    private View encerrar(int lado) {
        ImageView v = new ImageView(a); v.setImageResource(R.drawable.ic_lig_recusar); v.setColorFilter(Color.WHITE);
        int m = e.px(lado * .24f); v.setPadding(m, m, m, m);
        v.setBackground(EstiloLigacao.comToque(EstiloLigacao.redondo(EstiloLigacao.VERMELHO, e.px(lado / 2f)), e.px(lado / 2f)));
        v.setContentDescription("Encerrar a ligação"); v.setOnClickListener(x -> l.encerrar());
        return v;
    }
    private void abrir() {
        try { a.startActivity(new Intent(a, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)); } catch (Exception ignored) {}
    }

    @Override public void mudou() { if (l.terminou() || l.comVideo() != video) conferir(); else pintar(); }
    private void pintar() {
        String t = l.fase == LigacaoNativa.Fase.CONECTADA ? EmLigacaoActivity.tempo(Math.max(0, (System.currentTimeMillis() - l.inicio) / 1000))
            : l.fase == LigacaoNativa.Fase.CHAMANDO ? "Chamando" : l.fase == LigacaoNativa.Fase.RECONECTANDO ? "Sem sinal" : "Conectando";
        if (!t.contentEquals(tempo.getText())) tempo.setText(t);
        if (tela == null) return;
        boolean img = l.temVideoRemoto();
        if (img != comImagem) { comImagem = img; tela.limpar(); l.telas(null, img ? tela : null); }
        tela.setVisibility(img ? View.VISIBLE : View.INVISIBLE); foto.setVisibility(img ? View.GONE : View.VISIBLE);
    }

    // ---------- lugar ----------
    private float dx, dy, x0, y0; private boolean dedo; private int vezVolta;
    private final View.OnLayoutChangeListener MUDOU = (v, x, y, r, b, x2, y2, r2, b2) -> H.post(this::arrumar);
    private float minX() { return raiz.getPaddingLeft() + e.px(10); }
    private float maxX() { return raiz.getWidth() - raiz.getPaddingRight() - caixa.getWidth() - e.px(10); }
    // Livre do topo e da barra de baixo (ou do campo de escrever).
    private float minY() { return raiz.getPaddingTop() + e.px(64); }
    private float maxY() { return Math.max(minY(), raiz.getHeight() - raiz.getPaddingBottom() - caixa.getHeight() - e.px(76)); }
    private void arrumar() {
        if (caixa.getWidth() == 0 || dedo || caixa.getParent() == null) return;
        caixa.setX(direita ? maxX() : minX()); caixa.setY(minY() + (maxY() - minY()) * altura);
        if (caixa.getVisibility() != View.VISIBLE) caixa.setVisibility(View.VISIBLE);
    }
    private boolean arrastar(View v, MotionEvent m) {
        switch (m.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: vezVolta++; dedo = true; x0 = m.getRawX(); y0 = m.getRawY(); dx = v.getX() - x0; dy = v.getY() - y0; return true;
            case MotionEvent.ACTION_MOVE:
                v.setX(Math.max(minX(), Math.min(maxX(), m.getRawX() + dx))); v.setY(Math.max(minY(), Math.min(maxY(), m.getRawY() + dy))); return true;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL:
                dedo = false;
                if (m.getActionMasked() == MotionEvent.ACTION_UP && Math.hypot(m.getRawX() - x0, m.getRawY() - y0) < e.px(8)) { arrumar(); abrir(); return true; }
                direita = v.getX() + v.getWidth() / 2f > raiz.getWidth() / 2f;
                altura = maxY() > minY() ? (v.getY() - minY()) / (maxY() - minY()) : 1;
                grudar(v.getX(), SystemClock.uptimeMillis(), ++vezVolta); return true;
        }
        return true;
    }
    /** Desliza até o lado, pelo relógio (vale com as animações do celular desligadas). */
    private void grudar(float de, long t0, int vez) {
        if (vez != vezVolta || caixa.getParent() == null) return;
        float t = Math.min(1, (SystemClock.uptimeMillis() - t0) / 180f), s = 1 - (1 - t) * (1 - t);
        caixa.setX(de + ((direita ? maxX() : minX()) - de) * s);
        if (t < 1) H.postDelayed(() -> grudar(de, t0, vez), 16);
    }

    private void tirar() {
        l.largar(this); H.removeCallbacks(relogio); vezVolta++;
        raiz.removeOnLayoutChangeListener(MUDOU);
        // Só se o vídeo ainda é meu: a tela da ligação pode já ter pedido para ela.
        if (tela != null) { l.largarTela(tela); final TelaVideo t = tela; H.post(() -> { ((ViewGroup) caixa).removeView(t); t.soltar(); }); }
        H.post(() -> raiz.removeView(caixa));
    }
}
