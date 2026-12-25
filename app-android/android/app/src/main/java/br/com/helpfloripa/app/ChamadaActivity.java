package br.com.helpfloripa.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.ListenerRegistration;
import java.lang.ref.WeakReference;
import java.util.HashMap;
import java.util.Map;

/**
 * Tela de ligação recebida (refeita em 23/12/2026, peças em EstiloLigacao). Só mostra e responde: quem toca e guarda a
 * notificação é o TocandoServico, então sair desta tela nunca faz a ligação parar de tocar.
 *   Recusar · Atender · Mensagem (cala e abre a conversa, sem recusar) e, no vídeo, "Atender sem câmera".
 * Celular bloqueado: atender é deslizar o botão verde para cima (não atende sozinho no bolso). Desbloqueado: basta tocar.
 */
public class ChamadaActivity extends Activity {
    static final String EXTRA_DADOS = "hf_dados";
    private static WeakReference<ChamadaActivity> atual = new WeakReference<>(null);

    private final Map<String, String> d = new HashMap<>();
    private final Handler h = new Handler(Looper.getMainLooper());
    private String id = "";
    private boolean video, terminou, mudo;
    private EstiloLigacao e;
    private final EstiloLigacao.Fundo fundo = new EstiloLigacao.Fundo();
    private EstiloLigacao.Retrato retrato;
    private EstiloLigacao.Botao verde, vermelho, conversaB;
    private ImageView seta;
    private TextView nomeTv, dica;
    private ListenerRegistration escuta;

    /** A ligação parou (atendida em outro aparelho, desistiram, perdida): fecha a tela dela, se estiver aberta. */
    static void fechar(String chamadaId) {
        ChamadaActivity a = atual.get();
        if (a != null && chamadaId != null && chamadaId.equals(a.id)) a.runOnUiThread(a::sair);
    }
    static boolean mostrando(String chamadaId) {
        ChamadaActivity a = atual.get();
        return a != null && !a.terminou && chamadaId != null && chamadaId.equals(a.id);
    }
    static Intent intent(Context ctx, Map<String, String> d) {
        Intent i = new Intent(ctx, ChamadaActivity.class);
        i.setAction("hf.CHAMADA." + d.get("chamada"));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
        Bundle b = new Bundle();
        for (Map.Entry<String, String> x : d.entrySet()) if (x.getValue() != null) b.putString(x.getKey(), x.getValue());
        i.putExtra(EXTRA_DADOS, b);
        return i;
    }

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        Bundle b = getIntent().getBundleExtra(EXTRA_DADOS);
        if (b != null) for (String k : b.keySet()) d.put(k, b.getString(k));
        id = Notificador.valor(d.get("chamada"), "");
        if (id.isEmpty() || Chamadas.acabou(id)) { terminou = true; finish(); return; }
        // Android 16+: o "voltar" não chama mais o onBackPressed.
        if (Build.VERSION.SDK_INT >= 33) try { getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::dispensar); } catch (Exception ignored) {}
        video = "video".equals(d.get("modo"));
        mudo = Chamadas.silenciada(id);
        atual = new WeakReference<>(this);
        e = new EstiloLigacao(this);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(EstiloLigacao.NOITE); getWindow().setNavigationBarColor(EstiloLigacao.NOITE);
        montar();
        if ("1".equals(d.get("atenderJa"))) { atender(false); return; }
        h.postDelayed(this::sair, TocandoServico.TOCA_MS + 1000);
        animar();
        acompanhar();
        mostrarFoto();
    }

    /** A tela já estava aberta: "Atender" da notificação atende por ela; outra ligação chegando recomeça a tela. */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        Bundle b = i.getBundleExtra(EXTRA_DADOS);
        String nova = b == null ? "" : Notificador.valor(b.getString("chamada"), "");
        if (nova.isEmpty()) return;
        if (nova.equals(id)) { if ("1".equals(b.getString("atenderJa"))) atender(false); return; }
        setIntent(i); recreate();
    }

    /** Pelo banco: quem ligou desistiu ou outro aparelho atendeu → fecha na hora, sem esperar o aviso. */
    private void acompanhar() {
        if (!LigacaoNativa.pronto(this, d.get("u"))) return;
        try {
            escuta = FirebaseFirestore.getInstance().collection("chamadas").document(id).addSnapshotListener((s, erro) -> {
                if (erro != null || s == null || terminou || s.getMetadata().isFromCache()) return;
                if (!s.exists() || !"chamando".equals(s.getString("status"))) Chamadas.acabouLa(this, id);
            });
            String de = Notificador.valor(d.get("de"), "");
            if (!Notificador.valor(d.get("nome"), "").isEmpty() || de.isEmpty()) return;
            FirebaseFirestore.getInstance().collection("perfis_publicos").document(de).get().addOnSuccessListener(s -> {
                if (terminou || s == null || !s.exists()) return;
                String n = Notificador.valor(s.getString("nome"), ""), f = s.getString("fotoPerfil");
                if (!n.isEmpty()) { d.put("nome", n); nomeTv.setText(n); }
                if (f != null && f.startsWith("https://")) { d.put("foto", f); mostrarFoto(); }
            });
        } catch (Exception ignored) {}
    }
    private void mostrarFoto() {
        final String url = d.get("foto");
        Bitmap g = Notificador.fotoGuardada(url);
        if (g != null) { retrato.foto(g); fundo.foto(g); return; }
        if (url == null || url.isEmpty()) return;
        new Thread(() -> { Notificador.foto(url, ""); Bitmap b = Notificador.fotoGuardada(url); if (b != null) runOnUiThread(() -> { if (!terminou) { retrato.foto(b); fundo.foto(b); } }); }).start();
    }

    private void montar() {
        FrameLayout raiz = new FrameLayout(this);
        raiz.setBackground(fundo); raiz.setClipChildren(false);

        LinearLayout topo = new LinearLayout(this); topo.setOrientation(LinearLayout.VERTICAL); topo.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView tipo = e.texto(video ? "Chamada de vídeo" : "Chamada de voz", 14.5f, 0xFF7FD9FF, true);
        e.icone(tipo, video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender, 18);
        topo.addView(tipo, new LinearLayout.LayoutParams(-2, -2));
        nomeTv = e.texto(Notificador.nomeDaLigacao(d), 32, Color.WHITE, true); nomeTv.setMaxLines(2); nomeTv.setPadding(0, e.px(12), 0, e.px(8));
        topo.addView(nomeTv);
        topo.addView(e.texto("está ligando pelo Help Floripa", 15, 0xB3FFFFFF, false));
        raiz.addView(topo, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));

        retrato = e.new Retrato(156); retrato.foto(Notificador.iniciais(Notificador.nomeDaLigacao(d))); retrato.ondas(!mudo);
        FrameLayout.LayoutParams lr = new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER); lr.bottomMargin = e.px(46);
        raiz.addView(retrato, lr);

        LinearLayout baixo = new LinearLayout(this); baixo.setOrientation(LinearLayout.VERTICAL); baixo.setGravity(Gravity.CENTER_HORIZONTAL);
        baixo.setClipChildren(false); baixo.setClipToPadding(false);
        if (video) {
            TextView sem = e.pilula("Atender sem câmera", R.drawable.ic_lig_video_off, 0x33FFFFFF);
            sem.setOnClickListener(v -> atender(true));
            LinearLayout.LayoutParams ls = new LinearLayout.LayoutParams(-2, -2); ls.bottomMargin = e.px(14);
            baixo.addView(sem, ls);
        }
        seta = new ImageView(this); seta.setImageResource(R.drawable.ic_lig_seta); seta.setColorFilter(0xCCFFFFFF);
        baixo.addView(seta, new LinearLayout.LayoutParams(e.px(30), e.px(30)));
        dica = e.texto("", 14, 0xCCFFFFFF, false); dica.setPadding(0, e.px(2), 0, e.px(22));
        baixo.addView(dica);
        LinearLayout linha = new LinearLayout(this); linha.setGravity(Gravity.BOTTOM); linha.setClipChildren(false); linha.setClipToPadding(false);
        EstiloLigacao.Botao nao = e.new Botao(R.drawable.ic_lig_recusar, "Recusar", 68, 68), msg = e.new Botao(R.drawable.ic_lig_mensagem, "Mensagem", 68, 68);
        verde = e.new Botao(video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender, "Atender", 80, 80);
        nao.pintar(R.drawable.ic_lig_recusar, "Recusar", EstiloLigacao.VERMELHO, Color.WHITE);
        verde.pintar(video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender, "Atender", EstiloLigacao.VERDE, Color.WHITE);
        for (EstiloLigacao.Botao b : new EstiloLigacao.Botao[]{nao, verde, msg}) {
            b.nome.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 13.5f);
            linha.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        }
        vermelho = nao; conversaB = msg;
        nao.setContentDescription("Recusar"); msg.setContentDescription("Mensagem: silencia e abre a conversa"); verde.setContentDescription("Atender");
        nao.aoTocar(this::recusar); msg.aoTocar(this::mensagem);
        verde.setOnClickListener(v -> atender(false)); // leitor de tela e teclado
        verde.setOnTouchListener(this::arrastar);
        baixo.addView(linha, new LinearLayout.LayoutParams(-1, -2));
        raiz.addView(baixo, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        pintarDica();

        topo.setPadding(e.px(24), e.px(44), e.px(24), 0); baixo.setPadding(e.px(14), 0, e.px(14), e.px(26)); // celular sem barras: a folga fica
        raiz.setOnApplyWindowInsetsListener((v, ins) -> {
            int cima, chao;
            if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets b = ins.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout()); cima = b.top; chao = b.bottom; }
            else { cima = ins.getSystemWindowInsetTop(); chao = ins.getSystemWindowInsetBottom(); }
            topo.setPadding(e.px(24), cima + e.px(44), e.px(24), 0);
            baixo.setPadding(e.px(14), 0, e.px(14), chao + e.px(26));
            return ins;
        });
        // Tela baixa (celular pequeno, tela dividida): a foto encolhe para o que sobra entre o nome e os botões.
        raiz.addOnLayoutChangeListener((v, a, b, c2, d2, f, g, i, j) -> {
            int sobra = baixo.getTop() - topo.getBottom();
            float s = Math.max(.35f, Math.min(1, sobra / (float) e.px(200)));
            retrato.setScaleX(s); retrato.setScaleY(s);
            if (sobra > 0) retrato.setY(topo.getBottom() + (sobra - retrato.getHeight()) / 2f);
        });
        setContentView(raiz);
    }

    private boolean bloqueado() { KeyguardManager k = getSystemService(KeyguardManager.class); return k != null && k.isKeyguardLocked(); }
    private void pintarDica() {
        dica.setText(mudo ? "Toque desligado · ainda dá para atender" : Toque.caladoPelaLua(this) ? "“Não perturbe” ligado: este celular não toca" : bloqueado() ? "Deslize para cima para atender" : "Toque para atender");
        seta.setVisibility(bloqueado() ? View.VISIBLE : View.INVISIBLE);
    }

    private float y0, andou; private boolean dedo;
    private boolean arrastar(View v, MotionEvent m) {
        switch (m.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: y0 = m.getRawY(); andou = 0; dedo = true; return true;
            case MotionEvent.ACTION_MOVE:
                andou = Math.max(-e.px(150), Math.min(0, m.getRawY() - y0));
                verde.setTranslationY(andou);
                return true;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL:
                dedo = false;
                boolean toque = -andou < e.px(10), puxou = -andou >= e.px(90);
                // Só soltando o dedo (um cancelamento do sistema no meio do arrasto não atende sozinho).
                if (m.getActionMasked() == MotionEvent.ACTION_UP && (puxou || toque && !bloqueado())) { atender(false); return true; }
                verde.setTranslationY(0);
                return true;
        }
        return false;
    }
    /** Balanço de telefone que vai diminuindo, entre dois pontos do ciclo (0 fora deles). */
    static float balanco(float g, float de, float ate) {
        if (g <= de || g >= ate) return 0;
        float t = (g - de) / (ate - de);
        return (float) Math.sin(t * 3 * 2 * Math.PI) * (1 - t);
    }
    /** O botão verde e a seta "chamam" para cima enquanto ninguém mexe (pelo relógio: vale com as animações desligadas). */
    private void animar() {
        if (terminou) return;
        float t = (SystemClock.uptimeMillis() % 1600) / 1600f;
        float s = t < .5f ? (float) Math.sin(t * 2 * Math.PI) : 0;
        if (!dedo) verde.setTranslationY(-e.px(12) * s);
        seta.setTranslationY(-e.px(7) * s); seta.setAlpha(.35f + .65f * s);
        // Um de cada vez: depois do verde, o telefone vermelho balança e a mensagem dá um pulinho.
        float g = (SystemClock.uptimeMillis() % 3200) / 3200f;
        vermelho.ic.setRotation(balanco(g, .25f, .47f) * 16);
        float p = g > .75f && g < .95f ? (float) Math.sin((g - .75f) / .2f * Math.PI) : 0;
        conversaB.ic.setScaleX(1 + .14f * p); conversaB.ic.setScaleY(1 + .14f * p);
        h.postDelayed(this::animar, 16);
    }

    private String conversa() { return Notificador.valor(d.get("conversa"), ""); }

    private void atender(boolean semCamera) {
        if (terminou) return;
        verde.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS);
        Chamadas.resolvida(this, id);
        if (semCamera) d.put("semCamera", "1"); else d.remove("semCamera");
        if (LigacaoNativa.pronto(this, d.get("u")) && LigacaoNativa.atender(this, d)) { sair(); return; }
        // Sem a ligação do app (ou sem o microfone liberado): a página atende e pede a permissão.
        Intent i = MainActivity.abrirPagina(this, Notificador.urlAtender(id, conversa()));
        i.setAction("hf.ATENDER." + id);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra(MainActivity.EXTRA_CHAMADA, id);
        startActivity(i);
        sair();
    }

    private void calar() {
        if (mudo || terminou) return;
        mudo = true; TocandoServico.silenciar(this, id);
        retrato.ondas(false); pintarDica();
    }
    /** Botões de volume calam o toque, como numa ligação comum. */
    @Override public boolean onKeyDown(int k, KeyEvent ev) {
        if (k == KeyEvent.KEYCODE_VOLUME_DOWN || k == KeyEvent.KEYCODE_VOLUME_UP) { calar(); return true; }
        return super.onKeyDown(k, ev);
    }

    /** Abre a conversa sem recusar: a ligação fica muda na notificação. Celular bloqueado pede a senha antes. */
    private void mensagem() {
        if (terminou) return;
        calar();
        if (conversa().isEmpty()) { sair(); return; }
        if (!bloqueado()) { abrirConversa(); return; }
        dica.setText("Desbloqueie para escrever a mensagem");
        getSystemService(KeyguardManager.class).requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() {
            @Override public void onDismissSucceeded() { abrirConversa(); }
            @Override public void onDismissCancelled() { if (!terminou) pintarDica(); }
        });
    }
    private void abrirConversa() {
        if (terminou) return;
        if (MainActivity.aberta() != null && MensagensPlugin.abrirDireto(conversa())) startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)); // direto na conversa
        else startActivity(MainActivity.abrirPagina(this, "mensagens.html?conversa=" + conversa() + "&silenciar=" + id)
            .setAction("hf.MSG." + id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        sair();
    }

    private void recusar() {
        if (terminou) return;
        Chamadas.resolvida(this, id);
        final Map<String, String> x = new HashMap<>(d);
        if (LigacaoNativa.pronto(this, d.get("u"))) LigacaoNativa.recusar(this, id);
        else new Thread(() -> Notificador.enviar(x.get("acaoUrl"), "recusar", x.get("u"), x.get("chamada"), "", x.get("tk"), null)).start();
        sair();
    }

    /** Fecha só a tela. Se a ligação ainda toca, a notificação continua. */
    private void sair() {
        if (terminou) return;
        terminou = true;
        if (escuta != null) { escuta.remove(); escuta = null; }
        h.removeCallbacksAndMessages(null);
        finish();
    }
    /** Voltou de propósito: um 2º aviso da mesma ligação não abre a tela de novo por cima. */
    static volatile String dispensada = "";
    private void dispensar() { dispensada = id; sair(); }
    @Override public void onBackPressed() { dispensar(); }

    @Override
    protected void onDestroy() {
        if (escuta != null) { escuta.remove(); escuta = null; }
        terminou = true;
        h.removeCallbacksAndMessages(null);
        if (atual.get() == this) atual = new WeakReference<>(null);
        super.onDestroy();
    }
}
