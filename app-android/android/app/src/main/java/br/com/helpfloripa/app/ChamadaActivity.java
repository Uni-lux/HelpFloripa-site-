package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.TypedValue;
import android.view.Choreographer;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.lang.ref.WeakReference;
import java.util.HashMap;
import java.util.Map;

/**
 * Tela de ligação recebida do próprio app (20/12/2026, pedido do dono: "como no WhatsApp"). Antes, tocar na ligação abria
 * o site inteiro (com a abertura animada) e só depois a tela de chamada do site aparecia.
 *
 * Aparece na hora, por cima da tela de bloqueio (notificação em tela cheia) ou ao tocar na notificação da ligação:
 * foto de quem liga com ondas em volta, nome, "Chamada de voz/vídeo do Help Floripa" e três botões:
 *   Recusar (vermelho) · Atender (verde: deslizar para cima, ou dois toques) · Mensagem (abre a conversa SEM recusar:
 *   a ligação para de tocar e fica na notificação, para ainda atender ou recusar).
 * Atender abre o app direto na página da ligação (ligacao.html?atender=ID: atende sozinha e, no fim, vai para a conversa).
 * Some sozinha quando a ligação para (chamada_fim / chamada_perdida, HFMensageiro) ou depois de 45 s.
 * Tudo desenhado quadro a quadro pelo relógio (anda também com as animações do celular desligadas).
 */
public class ChamadaActivity extends Activity implements Choreographer.FrameCallback {
    static final String EXTRA_DADOS = "hf_dados";
    private static WeakReference<ChamadaActivity> atual = new WeakReference<>(null);

    private final Map<String, String> d = new HashMap<>();
    private String id = "";
    private boolean video, terminou;
    private float dp;
    private Ondas ondas;
    private ImageView foto;
    private View bolaVerde;
    private TextView dica;
    private float yInicio, arrasto;
    private long ultimoToque;
    private final Handler h = new Handler(Looper.getMainLooper());

    /** A ligação parou (atendida em outro aparelho, desistiram, perdida): fecha a tela dela, se estiver aberta. */
    static void fechar(String chamadaId) {
        ChamadaActivity a = atual.get();
        if (a == null || chamadaId == null || !chamadaId.equals(a.id)) return;
        a.runOnUiThread(a::sair);
    }

    /** O fone/carro atendeu com esta tela aberta: atende por ela. Devolve false se a tela não está aberta. */
    static boolean atenderAgora(String chamadaId) {
        ChamadaActivity a = atual.get();
        if (a == null || a.terminou || chamadaId == null || !chamadaId.equals(a.id)) return false;
        a.runOnUiThread(a::atender);
        return true;
    }

    /** A tela desta ligação já está aberta (não toca de novo pela notificação). */
    static boolean mostrando(String chamadaId) {
        ChamadaActivity a = atual.get();
        return a != null && !a.terminou && chamadaId != null && chamadaId.equals(a.id);
    }

    static Intent intent(Context ctx, Map<String, String> d) {
        Intent i = new Intent(ctx, ChamadaActivity.class);
        i.setAction("hf.CHAMADA." + d.get("chamada"));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
        Bundle b = new Bundle();
        for (Map.Entry<String, String> e : d.entrySet()) if (e.getValue() != null) b.putString(e.getKey(), e.getValue());
        i.putExtra(EXTRA_DADOS, b);
        return i;
    }

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        Bundle b = getIntent().getBundleExtra(EXTRA_DADOS);
        if (b != null) for (String k : b.keySet()) d.put(k, b.getString(k));
        id = Notificador.valor(d.get("chamada"), "");
        if (id.isEmpty()) { finish(); return; }
        // Android 16+ (targetSdk 36+): o "voltar" não chama mais o onBackPressed (sem isto, a tela só fechava e a ligação
        // que veio da escuta do site parava de tocar sem notificação). 22/12/2026.
        if (Build.VERSION.SDK_INT >= 33) {
            try { getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::voltar); } catch (Exception ignored) {}
        }
        video = "video".equals(d.get("modo"));
        atual = new WeakReference<>(this);
        dp = getResources().getDisplayMetrics().density;

        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(0xFF04121B);
        getWindow().setNavigationBarColor(Color.BLACK);

        // Tocou em "Atender" na notificação: atende direto (sem mostrar a tela de chamada recebida).
        if ("1".equals(d.get("atenderJa"))) { montar(); atender(); return; }
        montar();
        // Veio da escuta do site com o app aberto (ChamadaNativa.recebida): a própria tela toca (sem notificação tocando).
        if ("1".equals(d.get("tocar"))) HFNotifPlugin.tocarToque(this);
        Choreographer.getInstance().postFrameCallback(this);
        // A ligação toca no máximo 45 s (chamadas.js): depois disso a tela some sozinha.
        h.postDelayed(this::sair, 46000);
        // Acompanha a chamada pelo banco: quem ligou desistiu, outro aparelho atendeu ou ela acabou → a tela fecha na
        // hora (antes dependia só do aviso por notificação, que pode atrasar ou não chegar).
        if (LigacaoNativa.pronto(this, d.get("u"))) {
            try {
                escuta = com.google.firebase.firestore.FirebaseFirestore.getInstance().collection("chamadas").document(id)
                    .addSnapshotListener((sn, e) -> {
                        if (e != null || sn == null || terminou || sn.getMetadata().isFromCache()) return;
                        if (!sn.exists() || !"chamando".equals(sn.getString("status"))) { Notificador.tirar(this, "chamada-" + id); Telefonia.fimSeTocando(id, "aceita".equals(sn.getString("status")) ? "outro-aparelho" : "cancelada"); sair(); }
                    });
            } catch (Exception ignored) {}
        }
        // Veio sem o nome (o site não esperou ler): lê o perfil de quem liga pelo Firebase do app e troca na tela.
        String de = Notificador.valor(d.get("de"), "");
        if ((d.get("nome") == null || d.get("nome").isEmpty()) && !de.isEmpty() && LigacaoNativa.pronto(this, null)) {
            try {
                com.google.firebase.firestore.FirebaseFirestore.getInstance().collection("perfis_publicos").document(de).get().addOnSuccessListener(sn -> {
                    if (terminou || sn == null || !sn.exists()) return;
                    String n = sn.getString("nome"); if (n == null || n.isEmpty()) n = sn.getString("nickname") == null ? "" : "@" + sn.getString("nickname");
                    String f = sn.getString("fotoPerfil");
                    if (!n.isEmpty()) { d.put("nome", n); if (nomeTv != null) nomeTv.setText(n); }
                    if (f != null && f.startsWith("https://")) {
                        d.put("foto", f);
                        new Thread(() -> { Bitmap bf = Notificador.foto(f, d.get("nome")); runOnUiThread(() -> { if (!terminou && bf != null) foto.setImageBitmap(bf); }); }).start();
                    }
                });
            } catch (Exception ignored) {}
        }
        new Thread(() -> {
            String nome = Notificador.nomeDaLigacao(d);
            Bitmap bmp = Notificador.foto(d.get("foto"), nome);
            runOnUiThread(() -> { if (!terminou && bmp != null) foto.setImageBitmap(bmp); });
        }).start();
    }

    /** A tela já estava aberta: "Atender" da notificação atende por ela; outra ligação chegando recomeça a tela. */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        Bundle b = i.getBundleExtra(EXTRA_DADOS);
        String nova = b == null ? "" : Notificador.valor(b.getString("chamada"), "");
        if (nova.isEmpty()) return;
        if (nova.equals(id)) { if ("1".equals(b.getString("atenderJa"))) atender(); return; }
        HFNotifPlugin.pararToque(); // o toque da anterior não continua por baixo da nova
        setIntent(i);
        recreate();
    }

    private int px(float v) { return Math.round(v * dp); }

    private TextView texto(String t, float sp, int cor, boolean negrito) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextColor(cor);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        v.setGravity(Gravity.CENTER);
        if (negrito) v.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        return v;
    }

    private View botao(int cor, int icone, float tam) {
        FrameLayout f = new FrameLayout(this);
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(cor);
        f.setBackground(g);
        f.setElevation(px(6));
        ImageView i = new ImageView(this);
        i.setImageResource(icone);
        i.setColorFilter(Color.WHITE);
        f.addView(i, new FrameLayout.LayoutParams(px(tam * .42f), px(tam * .42f), Gravity.CENTER));
        f.setLayoutParams(new LinearLayout.LayoutParams(px(tam), px(tam)));
        return f;
    }

    private LinearLayout coluna(View botao, String rotulo) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        c.addView(botao);
        TextView t = texto(rotulo, 13, 0xCCFFFFFF, false);
        t.setPadding(0, px(10), 0, 0);
        c.addView(t);
        c.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        return c;
    }

    private void montar() {
        FrameLayout raiz = new FrameLayout(this);
        raiz.setBackground(new FundoLigacao());

        ondas = new Ondas();
        raiz.addView(ondas, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        LinearLayout topo = new LinearLayout(this);
        topo.setOrientation(LinearLayout.VERTICAL);
        topo.setGravity(Gravity.CENTER_HORIZONTAL);
        topo.setPadding(px(24), px(64), px(24), 0);
        TextView tipo = texto(video ? "CHAMADA DE VÍDEO" : "CHAMADA DE VOZ", 13, 0xFF6FD8FF, true);
        tipo.setLetterSpacing(.12f);
        topo.addView(tipo);
        TextView nome = nomeTv = texto(Notificador.nomeDaLigacao(d), 30, Color.WHITE, true);
        nome.setMaxLines(2);
        nome.setPadding(0, px(8), 0, px(4));
        topo.addView(nome);
        topo.addView(texto("Help Floripa · ligando para você…", 15, 0xB3FFFFFF, false));
        TextView cripto = texto("🔒 Criptografada de aparelho a aparelho", 12, 0x80FFFFFF, false);
        cripto.setPadding(0, px(6), 0, 0);
        topo.addView(cripto);
        raiz.addView(topo, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP));

        foto = new ImageView(this);
        foto.setScaleType(ImageView.ScaleType.CENTER_CROP);
        foto.setImageBitmap(Notificador.iniciais(Notificador.nomeDaLigacao(d)));
        FrameLayout.LayoutParams lf = new FrameLayout.LayoutParams(px(150), px(150), Gravity.CENTER);
        lf.bottomMargin = px(60);
        raiz.addView(foto, lf);

        LinearLayout baixo = new LinearLayout(this);
        baixo.setOrientation(LinearLayout.VERTICAL);
        baixo.setGravity(Gravity.CENTER_HORIZONTAL);
        baixo.setPadding(px(16), 0, px(16), px(40));
        dica = texto(video ? "Deslize para cima para atender com vídeo" : "Deslize para cima para atender", 14, 0xCCFFFFFF, false);
        dica.setPadding(0, 0, 0, px(22));
        baixo.addView(dica);
        LinearLayout linha = new LinearLayout(this);
        linha.setOrientation(LinearLayout.HORIZONTAL);
        linha.setGravity(Gravity.BOTTOM);
        View recusar = botao(0xFFE5484D, R.drawable.ic_lig_recusar, 66);
        bolaVerde = botao(0xFF22C55E, video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender, 76);
        View msg = botao(0xFF26323B, R.drawable.ic_lig_mensagem, 66);
        linha.addView(coluna(recusar, "Recusar"));
        linha.addView(coluna(bolaVerde, "Atender"));
        linha.addView(coluna(msg, "Mensagem"));
        baixo.addView(linha, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        raiz.addView(baixo, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));

        recusar.setOnClickListener(v -> recusar());
        msg.setOnClickListener(v -> mensagem());
        bolaVerde.setOnTouchListener(this::arrastarVerde);
        // Android 15+ desenha por baixo das barras do sistema: o nome e os botões ficam fora delas (relógio em cima,
        // botões/gestos embaixo), em qualquer celular.
        raiz.setOnApplyWindowInsetsListener((v, ins) -> {
            int cima, baixoIns;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = ins.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                cima = b.top; baixoIns = b.bottom;
            } else { cima = ins.getSystemWindowInsetTop(); baixoIns = ins.getSystemWindowInsetBottom(); }
            topo.setPadding(px(24), cima + px(40), px(24), 0);
            baixo.setPadding(px(16), 0, px(16), baixoIns + px(28));
            return ins;
        });
        setContentView(raiz);
    }

    /** Atender: deslizar a bola verde para cima (como no WhatsApp) ou tocar duas vezes nela. */
    private boolean arrastarVerde(View v, MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                yInicio = e.getRawY(); arrasto = 0; return true;
            case MotionEvent.ACTION_MOVE:
                arrasto = Math.min(0, e.getRawY() - yInicio);
                v.setTranslationY(arrasto);
                float f = Math.min(1, -arrasto / px(120));
                v.setScaleX(1 + f * .15f); v.setScaleY(1 + f * .15f);
                return true;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                // Só atende soltando o dedo (um cancelamento do sistema no meio do arrasto não atende sozinho).
                if (-arrasto >= px(110) && e.getActionMasked() == MotionEvent.ACTION_UP) { atender(); return true; }
                v.setTranslationY(0); v.setScaleX(1); v.setScaleY(1);
                if (Math.abs(arrasto) < px(8)) {
                    long agora = SystemClock.uptimeMillis();
                    if (agora - ultimoToque < 450) { atender(); return true; }
                    ultimoToque = agora;
                    dica.setText("Deslize para cima ou toque duas vezes");
                    vibrar(30);
                }
                return true;
        }
        return false;
    }

    private void vibrar(long ms) {
        try {
            Vibrator vb = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vb == null) return;
            if (Build.VERSION.SDK_INT >= 26) vb.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
            else vb.vibrate(ms);
        } catch (Exception ignored) {}
    }

    private String conversa() { return Notificador.valor(d.get("conversa"), ""); }

    private void atender() {
        if (terminou) return;
        vibrar(40);
        Notificador.tirar(this, "chamada-" + id);
        HFNotifPlugin.pararToque();
        // Ligação nativa (LigacaoNativa): atende aqui mesmo, sem abrir o site. Sem o login nativo, vai pelo site (abaixo).
        if (LigacaoNativa.pronto(this, d.get("u")) && LigacaoNativa.atender(this, d)) { sair(); return; }
        // Atendida pelo site: a ligação segue na página (como antes) e sai do sistema do celular.
        Telefonia.fim(id, "atendida-site");
        Intent i = MainActivity.abrirPagina(this, Notificador.urlAtender(id, conversa()));
        i.setAction("hf.ATENDER." + id);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra(MainActivity.EXTRA_CHAMADA, id);
        // Atender com a tela bloqueada: o app abre por cima (MainActivity.setShowWhenLocked); o resto pede desbloqueio.
        startActivity(i);
        sair();
    }

    /** Abre a conversa sem recusar (23/12/2026, pedido do dono). Celular bloqueado: pede a senha antes. */
    private void mensagem() {
        if (terminou) return;
        if (conversa().isEmpty()) { voltar(); return; }
        Notificador.silenciarChamada(this, d);
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        if (km == null || !km.isKeyguardLocked()) { abrirConversa(); return; }
        dica.setText("Desbloqueie para escrever a mensagem");
        km.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() {
            @Override public void onDismissSucceeded() { abrirConversa(); }
        });
    }
    private void abrirConversa() {
        if (terminou) return;
        Intent i = MainActivity.abrirPagina(this, "mensagens.html?conversa=" + conversa() + "&silenciar=" + id);
        i.setAction("hf.MSG." + id);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
        sair();
    }

    private void recusar() {
        if (terminou) return;
        Notificador.tirar(this, "chamada-" + id);
        HFNotifPlugin.pararToque();
        final Map<String, String> copia = new HashMap<>(d);
        Telefonia.fim(id, "recusada");
        if (LigacaoNativa.pronto(this, d.get("u"))) LigacaoNativa.recusar(this, id);
        else new Thread(() -> Notificador.enviar(copia.get("acaoUrl"), "recusar", copia.get("u"), copia.get("chamada"), "", copia.get("tk"), null)).start();
        sair();
    }

    private com.google.firebase.firestore.ListenerRegistration escuta;
    private TextView nomeTv;
    private void sair() {
        if (terminou) return;
        terminou = true;
        if (escuta != null) { escuta.remove(); escuta = null; }
        if ("1".equals(d.get("tocar"))) HFNotifPlugin.pararToque();
        h.removeCallbacksAndMessages(null);
        finish();
    }

    @Override
    public void onBackPressed() { voltar(); }
    private void voltar() {
        // Voltar não recusa (como no WhatsApp): a tela sai e a notificação continua tocando. Se a tela veio da escuta do
        // site (sem notificação), a notificação aparece agora — antes a ligação parava de tocar e ficava sem como atender.
        // Já silenciada (tocou em "Mensagem" e desistiu da senha): a notificação muda já está lá.
        if ("1".equals(d.get("tocar")) && !terminou && !Telefonia.silenciada(id)) {
            Map<String, String> n = new HashMap<>(d); n.remove("tocar");
            if (n.get("u") == null || n.get("u").isEmpty()) n.put("u", LigacaoNativa.uid(this));
            try { Notificador.chamada(this, n); } catch (Exception ignored) {}
        }
        sair();
    }

    /** Botão de início/trocar de app com a tela que veio da escuta do site: igual ao voltar (a notificação passa a tocar). */
    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        if ("1".equals(d.get("tocar")) && !terminou) voltar();
    }

    @Override
    protected void onDestroy() {
        // Fechada pelo sistema (sem passar pelo sair): o toque desta tela não pode ficar tocando sem tela nem notificação.
        if (!terminou && "1".equals(d.get("tocar")) && !isChangingConfigurations() && !Telefonia.silenciada(id)) {
            Map<String, String> n = new HashMap<>(d); n.remove("tocar");
            if (n.get("u") == null || n.get("u").isEmpty()) n.put("u", LigacaoNativa.uid(this));
            try { Notificador.chamada(this, n); } catch (Exception ignored) {}
            HFNotifPlugin.pararToque();
        }
        if (escuta != null) { escuta.remove(); escuta = null; }
        terminou = true;
        h.removeCallbacksAndMessages(null);
        if (atual.get() == this) atual = new WeakReference<>(null);
        super.onDestroy();
    }

    @Override
    public void doFrame(long nanos) {
        if (terminou) return;
        if (ondas != null) ondas.invalidate();
        // A bola verde "chama" para cima de leve enquanto ninguém mexe nela.
        if (bolaVerde != null && arrasto == 0) {
            float t = (SystemClock.uptimeMillis() % 1800) / 1800f;
            float s = t < .5f ? (float) Math.sin(t * 2 * Math.PI) : 0;
            bolaVerde.setTranslationY(-px(10) * Math.max(0, s));
        }
        Choreographer.getInstance().postFrameCallback(this);
    }

    /** Fundo escuro com um brilho ciano em cima (cores do Help Floripa). */
    private class FundoLigacao extends android.graphics.drawable.Drawable {
        private final Paint p = new Paint();
        @Override public void draw(Canvas c) {
            int w = getBounds().width(), hh = getBounds().height();
            p.setShader(new LinearGradient(0, 0, 0, hh, new int[]{0xFF04121B, 0xFF020A10, 0xFF000000}, null, Shader.TileMode.CLAMP));
            c.drawRect(getBounds(), p);
            p.setShader(new RadialGradient(w / 2f, hh * .42f, w * .8f, 0x3300ADEE, 0x0000ADEE, Shader.TileMode.CLAMP));
            c.drawRect(getBounds(), p);
        }
        @Override public void setAlpha(int a) {}
        @Override public void setColorFilter(android.graphics.ColorFilter cf) {}
        @Override public int getOpacity() { return android.graphics.PixelFormat.OPAQUE; }
    }

    /** Ondas saindo da foto, no ritmo do toque. */
    private class Ondas extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        Ondas() { super(ChamadaActivity.this); p.setStyle(Paint.Style.STROKE); }
        @Override protected void onDraw(Canvas c) {
            if (foto == null) return;
            float cx = foto.getLeft() + foto.getWidth() / 2f, cy = foto.getTop() + foto.getHeight() / 2f;
            float r0 = foto.getWidth() / 2f;
            long agora = SystemClock.uptimeMillis();
            for (int k = 0; k < 3; k++) {
                float t = ((agora + k * 800) % 2400) / 2400f;
                p.setStrokeWidth(px(2));
                p.setColor(Color.argb((int) (130 * (1 - t)), 0, 173, 238));
                c.drawCircle(cx, cy, r0 + px(8) + t * px(70), p);
            }
            p.setStrokeWidth(px(3));
            p.setColor(0x6600ADEE);
            c.drawCircle(cx, cy, r0 + px(3), p);
        }
    }
}
