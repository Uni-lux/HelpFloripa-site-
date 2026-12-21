package br.com.helpfloripa.app;

import android.app.Activity;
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
    private TextView situacao, avisoOutro;
    private ImageView foto;
    private SurfaceViewRenderer remoto, local;
    private View bMic, bAlto, bCam, bVirar;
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

    private View botao(int cor, int icone, String rotulo, View.OnClickListener f) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL); c.setGravity(Gravity.CENTER_HORIZONTAL);
        FrameLayout b = new FrameLayout(this);
        GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(cor);
        b.setBackground(g);
        ImageView i = new ImageView(this); i.setImageResource(icone); i.setColorFilter(Color.WHITE);
        b.addView(i, new FrameLayout.LayoutParams(px(26), px(26), Gravity.CENTER));
        c.addView(b, new LinearLayout.LayoutParams(px(58), px(58)));
        TextView t = texto(rotulo, 12, 0xCCFFFFFF, false); t.setPadding(0, px(6), 0, 0);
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

        LinearLayout topo = new LinearLayout(this);
        topo.setOrientation(LinearLayout.VERTICAL); topo.setGravity(Gravity.CENTER_HORIZONTAL);
        topo.setPadding(px(24), px(56), px(24), 0);
        TextView nome = texto(l.nome, 28, Color.WHITE, true); nome.setMaxLines(2);
        topo.addView(nome);
        situacao = texto("", 16, 0xD9FFFFFF, false); situacao.setPadding(0, px(6), 0, 0);
        topo.addView(situacao);
        TextView cripto = texto("🔒 Criptografada de aparelho a aparelho", 12, 0x99FFFFFF, false); cripto.setPadding(0, px(6), 0, 0);
        topo.addView(cripto);
        avisoOutro = texto("", 13, Color.WHITE, false);
        GradientDrawable pil = new GradientDrawable(); pil.setCornerRadius(px(20)); pil.setColor(0x99000000);
        avisoOutro.setBackground(pil); avisoOutro.setPadding(px(14), px(6), px(14), px(6));
        LinearLayout.LayoutParams la = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        la.topMargin = px(12);
        topo.addView(avisoOutro, la);
        raiz.addView(topo, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP));

        FrameLayout.LayoutParams ll = new FrameLayout.LayoutParams(px(104), px(140), Gravity.TOP | Gravity.END);
        ll.topMargin = px(150); ll.rightMargin = px(14);
        raiz.addView(local, ll);
        local.setVisibility(View.GONE);
        local.setOnTouchListener(this::arrastarLocal);

        LinearLayout baixo = new LinearLayout(this);
        baixo.setOrientation(LinearLayout.HORIZONTAL); baixo.setGravity(Gravity.CENTER);
        GradientDrawable cartao = new GradientDrawable(); cartao.setCornerRadius(px(28)); cartao.setColor(0xCC0B1A22);
        baixo.setBackground(cartao);
        baixo.setPadding(px(8), px(14), px(8), px(12));
        bMic = botao(0x33FFFFFF, R.drawable.ic_lig_mic, "Silenciar", v -> l.alternarMic());
        bAlto = botao(0x33FFFFFF, R.drawable.ic_lig_alto, "Alto-falante", v -> l.alternarAlto());
        bCam = botao(0x33FFFFFF, R.drawable.ic_lig_video, "Câmera", v -> l.alternarCamera());
        bVirar = botao(0x33FFFFFF, R.drawable.ic_lig_virar, "Virar", v -> l.virarCamera());
        View bFim = botao(0xFFE5484D, R.drawable.ic_lig_recusar, "Encerrar", v -> l.encerrar());
        baixo.addView(bMic); baixo.addView(bAlto);
        if (l.video) { baixo.addView(bCam); baixo.addView(bVirar); }
        baixo.addView(bFim);
        FrameLayout.LayoutParams lb = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM);
        lb.leftMargin = px(12); lb.rightMargin = px(12); lb.bottomMargin = px(28);
        raiz.addView(baixo, lb);
        setContentView(raiz);
        l.telas(local, remoto);
        pintar();
    }

    private float dx, dy;
    private boolean arrastarLocal(View v, MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { dx = v.getX() - e.getRawX(); dy = v.getY() - e.getRawY(); return true; }
        if (e.getActionMasked() == MotionEvent.ACTION_MOVE) { v.setX(e.getRawX() + dx); v.setY(e.getRawY() + dy); return true; }
        return true;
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
        boolean mostraAviso = l.fase == LigacaoNativa.Fase.CONECTADA && !l.aviso.isEmpty();
        avisoOutro.setText(mostraAviso ? l.aviso : ""); avisoOutro.setVisibility(mostraAviso ? View.VISIBLE : View.GONE);
        boolean vidRemoto = l.temVideoRemoto() && l.fase == LigacaoNativa.Fase.CONECTADA;
        remoto.setVisibility(vidRemoto ? View.VISIBLE : View.GONE);
        foto.setVisibility(vidRemoto ? View.GONE : View.VISIBLE);
        local.setVisibility(l.temVideoLocal() ? View.VISIBLE : View.GONE);
        local.setMirror(l.cameraFrente());
        aceso(bMic, !l.mic);
        aceso(bAlto, l.alto);
        aceso(bCam, l.cam);
        bVirar.setVisibility(l.cam ? View.VISIBLE : View.GONE);
        if (l.terminou()) { h.removeCallbacks(relogio); h.postDelayed(this::finish, 1400); }
    }

    @Override
    public void onBackPressed() {
        // Como no WhatsApp: volta para o app e a ligação continua (a notificação fixa traz de volta).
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
