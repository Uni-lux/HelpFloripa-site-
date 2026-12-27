package br.com.helpfloripa.app;

import android.app.Activity;

import android.os.Build;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.graphics.Color;
import android.util.Base64;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.widget.FrameLayout;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeWebChromeClient;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.WebViewListener;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import androidx.core.splashscreen.SplashScreen;

/**
 * App do Help Floripa (Play Store). Abre o site numa WebView (capacitor.config.json → server.url).
 *
 * Proteção de conteúdo: o site (protecao.js) chama o plugin TelaSegura (ou, de reserva, {@code HFNativo.telaSegura(true)}) quando aparece na tela uma foto,
 * vídeo, flash ou conversa de alguém que ligou "Proteger minhas fotos e publicações", e {@code telaSegura(false)} quando
 * sai. Com isso ligado o Android põe FLAG_SECURE: o print e a gravação da tela saem pretos e a tela fica escura na
 * lista de apps abertos. O resto do app continua normal (dá para tirar print do que não é protegido).
 */
public class MainActivity extends BridgeActivity {
    /** O app está na frente (a notificação de mensagem/ligação fica com o site, que já mostra e toca). */
    static volatile boolean naFrente = false;
    /** Conversa aberta e à vista no Mensagens (o site avisa pelo HFNotif.conversa). */
    static volatile String conversaAberta = "";
    static final String EXTRA_URL = "hf_url", EXTRA_CHAMADA = "hf_chamada";
    static final String PREFS_SESSAO = "hf_sessao";
    // Só o próprio app pode mandar abrir uma página: esta tela é pública (é a do ícone) e outro app instalado poderia pedir,
    // por exemplo, uma conversa já ligando (&ligar=video) ou aparecer por cima do bloqueio. A chave é sorteada no celular.
    private static final String EXTRA_CHAVE = "hf_chave";
    private static synchronized String chaveDoApp(android.content.Context c) {
        android.content.SharedPreferences sp = c.getSharedPreferences("hf_interno", MODE_PRIVATE);
        String k = sp.getString("chave", "");
        if (k.isEmpty()) { k = java.util.UUID.randomUUID().toString(); sp.edit().putString("chave", k).commit(); }
        return k;
    }
    /** Pedido (do próprio app) para abrir uma página do site. */
    static Intent abrirPagina(android.content.Context c, String url) {
        return new Intent(c, MainActivity.class).putExtra(EXTRA_URL, url == null ? "" : url).putExtra(EXTRA_CHAVE, chaveDoApp(c));
    }
    /** O site já pintou a 1ª página (segura a abertura do sistema, só com o fundo, até lá). */
    private volatile boolean carregou = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugin próprio do bloqueio de print: registrado antes do super.onCreate (que já começa a abrir o site).
        registerPlugin(TelaSeguraPlugin.class);
        registerPlugin(BarrasPlugin.class);
        registerPlugin(HFAppPlugin.class);
        registerPlugin(AudioLigacaoPlugin.class);
        registerPlugin(HFNotifPlugin.class);
        registerPlugin(ChamadaNativaPlugin.class);
        registerPlugin(GravadorPlugin.class);
        registerPlugin(LocalVivoPlugin.class);
        registerPlugin(RecebidoPlugin.class);
        registerPlugin(CriarPlugin.class);
        registerPlugin(MensagensPlugin.class);
        registerPlugin(TelasPlugin.class);
        registerPlugin(FlashPlugin.class);
        // Abertura do sistema só com o fundo preto/branco (styles.xml); depois entra a nossa (Abertura.java).
        SplashScreen abertSistema = SplashScreen.installSplashScreen(this);
        // Abertura animada só para quem NÃO está entrado (vai para o login/cadastro) e nunca ao vir de uma notificação
        // ou ligação (20/12/2026, pedido do dono). Entrado: a marca parada até a página APARECER (25/12/2026: antes era só o
        // fundo, e a tela ficava preta enquanto a página conferia a conta). Ligação chegando: só o fundo, sem nada na frente.
        final boolean semAnimacao = getSharedPreferences(PREFS_SESSAO, MODE_PRIVATE).getBoolean("logado", false)
            || (getIntent() != null && (getIntent().hasExtra(EXTRA_URL) || getIntent().hasExtra(EXTRA_CHAMADA)));
        final long t0 = android.os.SystemClock.uptimeMillis();
        final boolean ligacao = getIntent() != null && getIntent().hasExtra(EXTRA_CHAMADA);
        if (ligacao) abertSistema.setKeepOnScreenCondition(() -> !carregou && android.os.SystemClock.uptimeMillis() - t0 < 2500);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        recuarDasBarras();
        ligarVoltar();
        ajustarWebView();
        ligarErros();
        ligarTelaCheia();
        // Abertura animada: só na 1ª vez (não ao girar a tela nem quando o app volta do fundo).
        if (savedInstanceState == null && !ligacao) {
            abertura = Abertura.mostrar(this, BarrasPlugin.fundo(getWindow()), semAnimacao);
            if (semAnimacao) esperarPagina(0);
        }
        Abertura.prepararSistema(this, getSharedPreferences(PREFS_SESSAO, MODE_PRIVATE).getBoolean("logado", false));
        // Reserva: window.HFNativo (o Android só entrega numa página carregada depois; o plugin acima vale desde a 1ª).
        getBridge().getWebView().addJavascriptInterface(new PonteHelpFloripa(), "HFNativo");
        Notificador.criarCanais(this);
        viva = new java.lang.ref.WeakReference<>(this);
        conversaAberta = ""; // página nova: a conversa de antes (página que caiu) não segura mais as notificações
        // Só na abertura de verdade: o Android guarda o pedido que abriu o app e o repete ao voltar pelos "recentes" depois
        // de fechar o processo (a notificação de horas atrás abria de novo a conversa ou a ligação que já acabou).
        boolean repetido = savedInstanceState != null
            || (getIntent() != null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0);
        if (!repetido) abrirDaNotificacao(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        abrirDaNotificacao(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        naFrente = true;
        // Uma janela do Android por cima (escolher foto, permissão): a mensagem que chegou nesse meio tempo virou notificação e
        // ficava lá, mesmo já lida na conversa aberta. A página nem percebe que saiu da frente; o app tira.
        String c = conversaAberta;
        if (!c.isEmpty()) Notificador.tirar(this, "conv-" + c);
        JanelaNoApp.conferir();
    }
    /** A tela do app, se existe e não está fechando. */
    static MainActivity aberta() { MainActivity a = viva != null ? viva.get() : null; return a == null || a.isFinishing() || a.isDestroyed() ? null : a; }

    // ---------- janelinha da chamada de vídeo feita pelo site (22/12/2026) ----------
    // Quando a ligação não é a nativa (EmLigacaoActivity), ela roda na própria página. Saindo do app, a página ia para trás
    // e o vídeo parava. Agora, numa chamada de vídeo do site, o app inteiro vira a janelinha (só o vídeo aparece nela,
    // chamadas.js com html.hf-pip) e volta ao normal ao tocar nela.
    private static volatile java.lang.ref.WeakReference<MainActivity> viva;
    private volatile boolean pipVideo, emPip;
    static void ligacaoVideo(boolean ativo) {
        MainActivity a = viva != null ? viva.get() : null;
        if (a == null) return;
        a.runOnUiThread(() -> a.pipLigacao(ativo));
    }
    private void pipLigacao(boolean ativo) {
        if (pipVideo == ativo) return;
        pipVideo = ativo;
        if (!JanelaPip.existe(this)) return;
        if (Build.VERSION.SDK_INT >= 31) { try { setPictureInPictureParams(JanelaPip.params(this, ativo)); } catch (Exception ignored) {} }
        // A ligação acabou com o app na janelinha: a janelinha some (não fica o site pequenininho por cima dos outros apps).
        if (!ativo && emPip) { try { moveTaskToBack(true); } catch (Exception ignored) {} }
    }
    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (pipVideo && Build.VERSION.SDK_INT >= 26 && Build.VERSION.SDK_INT < 31 && JanelaPip.permitida(this)) {
            try { enterPictureInPictureMode(JanelaPip.params(this, true)); } catch (Exception ignored) {}
        }
    }
    @Override
    public void onPictureInPictureModeChanged(boolean pip, android.content.res.Configuration c) {
        super.onPictureInPictureModeChanged(pip, c);
        emPip = pip;
        WebView w = getBridge() != null ? getBridge().getWebView() : null;
        if (w != null) w.evaluateJavascript("(function(p){try{document.documentElement.classList.toggle('hf-pip',p);"
            + "dispatchEvent(new CustomEvent('hf:pip',{detail:{pip:p}}));}catch(e){}})(" + pip + ")", null);
    }
    /** Para o site: a janelinha está ligada nas configurações (senão mostra o atalho para ligar). */
    static boolean pipPermitida() { MainActivity a = viva != null ? viva.get() : null; return a == null || JanelaPip.permitida(a); }
    static void abrirAjustePip() { MainActivity a = viva != null ? viva.get() : null; if (a != null) a.runOnUiThread(() -> JanelaPip.abrirAjuste(a)); }

    @Override
    public void onStart() { super.onStart(); MensagensPlugin.frente(true); }
    @Override
    public void onStop() { super.onStop(); MensagensPlugin.frente(false); }

    @Override
    public void onPause() { super.onPause(); naFrente = false; JanelaNoApp.conferir(); }

    // Por cima da tela de bloqueio SÓ durante a ligação atendida pelo site (22/12/2026). Antes, depois da 1ª ligação assim,
    // o app inteiro (conversas, perfil) continuava aparecendo com o celular bloqueado, sem pedir a senha.
    private final Runnable conferirBloqueio = () -> { if (!LigacaoServico.ligado()) porCimaDoBloqueio(false); };
    private void porCimaDoBloqueio(boolean sim) {
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(sim); setTurnScreenOn(sim); return; }
        int f = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON;
        if (sim) getWindow().addFlags(f); else getWindow().clearFlags(f);
    }
    /** A ligação acabou (LigacaoServico.desligar): o app volta a ficar atrás da senha do celular. */
    static void ligacaoAcabou() {
        MainActivity a = viva != null ? viva.get() : null;
        if (a != null) a.runOnUiThread(() -> { if (!LigacaoServico.ligado()) a.porCimaDoBloqueio(false); });
    }

    /**
     * Tocou numa notificação do app (Notificador.java): abre a página dela. Ligação (Atender ou a tela cheia com o
     * celular bloqueado): o app aparece por cima da tela de bloqueio e a página atende sozinha (?atender=ID).
     */
    private void abrirDaNotificacao(Intent i) {
        if (i == null || !(i.hasExtra(EXTRA_URL) || i.hasExtra(EXTRA_CHAMADA))) return;
        if (!chaveDoApp(this).equals(i.getStringExtra(EXTRA_CHAVE))) return;
        String url = i.getStringExtra(EXTRA_URL);
        String chamada = i.getStringExtra(EXTRA_CHAMADA);
        if (chamada != null) {
            porCimaDoBloqueio(true);
            // A ligação nem começou (já tinha acabado, sem microfone...): não fica por cima do bloqueio.
            final View dv = getWindow().getDecorView();
            dv.removeCallbacks(conferirBloqueio);
            dv.postDelayed(conferirBloqueio, 45000);
            if (url != null && url.contains("atender=")) Chamadas.resolvida(this, chamada);
        }
        if (url == null || url.isEmpty() || !url.matches("^[a-z0-9-]+\\.html(\\?[A-Za-z0-9_=&%.-]*)?$")) return;
        i.removeExtra(EXTRA_URL);
        // Só abrir uma conversa, com o Mensagens já pronto: vai direto nela, sem recarregar a página (era o que mostrava a lista antes e
        // derrubaria um envio no meio).
        if (carregou && url.matches("^mensagens\\.html\\?conversa=[A-Za-z0-9_-]{3,300}$") && MensagensPlugin.abrirDireto(url.substring(url.indexOf('=') + 1))) return;
        // "Ligar de volta": a hora do toque vai junto. A página só liga se for agora mesmo (mensagens-app.js); antes, com a internet
        // lenta, ela carregava depois e ligava sozinha.
        if (url.contains("&ligar=")) url += "&em=" + System.currentTimeMillis();
        final String destino = Notificador.SITE + url + (url.contains("?") ? "&" : "?") + "origem=app";
        WebView w = getBridge() != null ? getBridge().getWebView() : null;
        if (w == null) return;
        // Na hora (20/12/2026): antes ia para a fila e, com o app fechado, a página inicial (index → rede) começava a
        // abrir primeiro; a pessoa via outra página antes da conversa/ligação. Agora a inicial é cancelada já.
        if (android.os.Looper.myLooper() == android.os.Looper.getMainLooper()) { w.stopLoading(); w.loadUrl(destino); }
        else w.post(() -> { w.stopLoading(); w.loadUrl(destino); });
    }


    /**
     * A página NÃO passa por baixo da barra de status nem da barra de navegação (14/12/2026, prints do dono: o topo do
     * Início ficava embaixo do relógio e os ícones sumiam no tema claro). Antes o Capacitor (SystemBars, desligado no
     * capacitor.config.json) deixava a página por baixo e dependia de env(safe-area-inset-*), que às vezes vinha 0.
     * Agora o conteúdo é recuado pela altura das barras (e do teclado, quando aberto) e o fundo da janela atrás delas é
     * pintado na cor do site pelo plugin Barras. Para a página, as barras ficam com 0 (env() = 0: nada de recuo dobrado).
     */
    private void recuarDasBarras() {
        final View decor = getWindow().getDecorView();
        BarrasPlugin.DuasCores fundo = BarrasPlugin.fundo(getWindow());
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightStatusBars(false);
        WindowCompat.getInsetsController(getWindow(), decor).setAppearanceLightNavigationBars(false);
        if (Build.VERSION.SDK_INT >= 29) {
            // Sem o véu cinza que o Android põe atrás dos 3 botões: a barra fica na cor do site.
            getWindow().setNavigationBarContrastEnforced(false);
            getWindow().setStatusBarContrastEnforced(false);
        }
        final int barras = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
        ViewCompat.setOnApplyWindowInsetsListener(decor, (v, insets) -> {
            Insets b = insets.getInsets(barras);
            Insets teclado = insets.getInsets(WindowInsetsCompat.Type.ime());
            boolean tecladoAberto = insets.isVisible(WindowInsetsCompat.Type.ime());
            if (telaCheia != null) v.setPadding(0, 0, 0, 0);
            else v.setPadding(b.left, b.top, b.right, tecladoAberto ? Math.max(teclado.bottom, b.bottom) : b.bottom);
            fundo.invalidateSelf();
            // Zerados (e não "consumidos"): assim o WebView continua recebendo as mudanças, sem recuar de novo.
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(barras, Insets.NONE)
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                .build();
        });
        decor.setBackground(fundo);
        ViewCompat.requestApplyInsets(decor);
    }

    private static boolean mesmaPagina(WebView w) {
        android.webkit.WebBackForwardList l = w.copyBackForwardList(); int i = l.getCurrentIndex(); if (i < 1) return false;
        String a = l.getItemAtIndex(i).getUrl(), b = l.getItemAtIndex(i - 1).getUrl();
        return a != null && b != null && a.split("[?#]")[0].equals(b.split("[?#]")[0]);
    }

    /**
     * Botão/gesto "voltar" do Android (14/12/2026, relato do dono: "os botões de voltar não funcionam"). O Capacitor não
     * trata o voltar sozinho (sem o plugin App o Android FECHAVA o app no 1º voltar). Agora o voltar vai para o
     * histórico do site (history.back): ele fecha a janela de cima (voltar.js), volta de aba na rede, volta de página e,
     * na 1ª página, pergunta "Sair do Help Floripa?" (confirmar.js). Sem nada para voltar, o app vai para o fundo
     * (como os outros apps), sem fechar: ao abrir de novo continua onde estava.
     */
    private void ligarVoltar() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (sairTelaCheia()) return;
                if (EsperaFlash.aberta()) { EsperaFlash.tirar(true); return; }
                if (FlashPlugin.voltar()) return;
                if (MensagensPlugin.voltar()) return;
                WebView w = getBridge() != null ? getBridge().getWebView() : null;
                // Um passo de cada vez dentro da mesma página: goBack() pula os passos criados sem toque nela e podia sair da página com uma janela aberta.
                if (w != null && mesmaPagina(w)) w.goBackOrForward(-1);
                else if (w != null && w.canGoBack()) w.goBack();
                else moveTaskToBack(true);
            }
        });
    }

    /**
     * Ajustes do WebView para o app parecer app (14/12/2026):
     * - letra: o WebView aumenta o texto junto com "Tamanho da fonte" do Android (chegava a 130%+) e as telas do site,
     *   feitas em px, quebravam ("desconfiguradas"). Com 110% ainda cortava a foto do topo e o "Compartilhar" do Flash
     *   (prints de 14/12/2026): agora fica em 100%, do mesmo tamanho do site no navegador.
     * - sem o brilho/esticada do Android ao chegar no fim da rolagem (o site tem o próprio "puxar para atualizar").
     * - som sem toque antes (campainha de ligação).
     */
    private void ajustarWebView() {
        WebView w = getBridge().getWebView();
        w.getSettings().setTextZoom(100);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // Ligação recebida: a campainha e o som da outra pessoa tocam sem precisar de um toque antes (o WebView, por
        // padrão, só toca som depois de um toque na tela).
        w.getSettings().setMediaPlaybackRequiresUserGesture(false);
    }

    /**
     * Erros (14/12/2026):
     * - Sem internet ao abrir uma página (a 1ª vez, antes do site guardar a tela "sem internet"): em vez da página de erro
     *   do Chrome, mostra a tela do app (www/index.html, com o botão "Tentar de novo" voltando à página que falhou).
     * - O Android mata o processo da página quando falta memória (Diário, Flash, vídeos em celular mais simples). Sem
     *   tratar, o app inteiro FECHAVA; agora o app reabre a tela no mesmo lugar.
     */
    private Abertura abertura;
    /**
     * Marca parada (já entrado): sai quando a página está À VISTA, e não só carregada. As páginas começam escondidas até a
     * conta ser confirmada (auth-guard.js, html.hf-auth-checking) e a rede mostra "Carregando..." até a 1ª aba.
     */
    private static final String A_VISTA = "(function(){try{return location.href.indexOf('http')===0&&!!document.body&&document.body.childElementCount>0"
        + "&&!document.documentElement.classList.contains('hf-auth-checking')&&!document.getElementById('carregandoRede')}catch(e){return true}})()";
    private void esperarPagina(int vez) {
        final Abertura a = abertura;
        if (a == null || vez > 80 || isFinishing() || isDestroyed()) return; // depois de 8 s ela sai sozinha
        getWindow().getDecorView().postDelayed(() -> {
            if (abertura != a) return;
            WebView w = getBridge() == null ? null : getBridge().getWebView();
            if (w == null) return;
            w.evaluateJavascript(A_VISTA, (r) -> {
                if (!"true".equals(r)) { esperarPagina(vez + 1); return; }
                abertura = null;
                getWindow().getDecorView().postDelayed(a::pronto, 60);
            });
        }, 100);
    }

    /** Site carregado (ou a tela sem internet): a abertura pode sair. */
    private void siteCarregou() {
        carregou = true;
        if (abertura == null || abertura.parada()) return; // a parada espera a página aparecer (esperarPagina)
        Abertura a = abertura;
        abertura = null;
        // Um instante para a página pintar o 1º quadro antes de a abertura sumir.
        getWindow().getDecorView().postDelayed(a::pronto, 150);
    }

    private void ligarErros() {
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Uma ligação que estava nessa página acabou junto: a notificação "em ligação" ficava presa, com o microfone.
                if (!LigacaoNativa.ocupado() && LigacaoServico.ligado()) LigacaoServico.desligar(MainActivity.this);
                pipVideo = false;
                runOnUiThread(MainActivity.this::recreate);
                return true;
            }
        });
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icone) {
                super.onPageStarted(view, url, icone);
                MensagensPlugin.paginaNova(); TelasPlugin.paginaNova(); FlashPlugin.paginaNova(); EnvioServico.paginaNova(MainActivity.this);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                siteCarregou();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                super.onReceivedError(view, req, err);
                if (!req.isForMainFrame()) return;
                int c = err.getErrorCode();
                if (c == WebViewClient.ERROR_HOST_LOOKUP || c == WebViewClient.ERROR_CONNECT || c == WebViewClient.ERROR_TIMEOUT
                    || c == WebViewClient.ERROR_IO || c == WebViewClient.ERROR_PROXY_AUTHENTICATION) {
                    semInternet(view, req.getUrl().toString());
                }
            }
        });
    }

    private static byte[] lerAsset(InputStream in) throws Exception {
        try (InputStream i = in; ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] b = new byte[8192];
            int n;
            while ((n = i.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    private void semInternet(WebView view, String urlQueFalhou) {
        try {
            String html = new String(lerAsset(getAssets().open("public/index.html")), "UTF-8");
            String logo = Base64.encodeToString(lerAsset(getAssets().open("public/logo-horizontal.png")), Base64.NO_WRAP);
            String volta = urlQueFalhou.startsWith("https://helpfloripa.com.br/") || urlQueFalhou.startsWith("https://www.helpfloripa.com.br/")
                ? urlQueFalhou.replace("'", "%27").replace("\"", "%22") : "https://helpfloripa.com.br/index.html?origem=app";
            html = html.replace("src=\"logo-horizontal.png\"", "src=\"data:image/png;base64," + logo + "\"")
                .replace("onclick=\"location.reload()\"", "onclick=\"location.replace('" + volta + "')\"");
            view.loadDataWithBaseURL("https://helpfloripa.com.br/", html, "text/html", "UTF-8", null);
        } catch (Exception e) {
            // sem a tela do app: fica a do Chrome
        }
    }

    // ---------- Vídeo em tela cheia (14/12/2026) ----------
    // O Capacitor cancela na hora o pedido de tela cheia do WebView (onShowCustomView → onCustomViewHidden): no app, o
    // botão de tela cheia dos vídeos (Diário, Reels, Mensagens, suporte) não fazia nada. Aqui o vídeo ocupa a tela toda,
    // sem as barras do Android (deslizar da borda mostra por um instante); o voltar ou o botão do vídeo saem.
    private View telaCheia;
    private WebChromeClient.CustomViewCallback fimTelaCheia;

    private void ligarTelaCheia() {
        escolha = new EscolhaMidia(this);
        getBridge().getWebView().setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            // Campos só de foto/vídeo: seletor de fotos do Android (EscolhaMidia). O resto continua com o Capacitor.
            @Override
            public boolean onShowFileChooser(WebView w, android.webkit.ValueCallback<android.net.Uri[]> cb, FileChooserParams p) {
                return escolha.abrir(cb, p, () -> { if (!deAntes(w, cb, p)) cb.onReceiveValue(null); }) || deAntes(w, cb, p);
            }
            // O caminho de antes (Capacitor): documentos e a câmera do sistema.
            private boolean deAntes(WebView w, android.webkit.ValueCallback<android.net.Uri[]> cb, FileChooserParams p) {
                return super.onShowFileChooser(w, escolha.comJpeg(cb), p);
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (telaCheia != null) { callback.onCustomViewHidden(); return; }
                telaCheia = view;
                fimTelaCheia = callback;
                FrameLayout decor = (FrameLayout) getWindow().getDecorView();
                view.setBackgroundColor(Color.BLACK);
                decor.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                WindowInsetsControllerCompat ic = WindowCompat.getInsetsController(getWindow(), decor);
                ic.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                ic.hide(WindowInsetsCompat.Type.systemBars());
                ViewCompat.requestApplyInsets(decor);
            }

            @Override
            public void onHideCustomView() {
                sairTelaCheia();
            }
        });
    }

    private EscolhaMidia escolha;

    private boolean sairTelaCheia() {
        if (telaCheia == null) return false;
        FrameLayout decor = (FrameLayout) getWindow().getDecorView();
        decor.removeView(telaCheia);
        telaCheia = null;
        WindowCompat.getInsetsController(getWindow(), decor).show(WindowInsetsCompat.Type.systemBars());
        ViewCompat.requestApplyInsets(decor);
        WebChromeClient.CustomViewCallback cb = fimTelaCheia;
        fimTelaCheia = null;
        if (cb != null) cb.onCustomViewHidden();
        return true;
    }

    /** Ponte que o site enxerga como window.HFNativo. Só métodos simples, sem dados da pessoa. */
    private class PonteHelpFloripa {
        @JavascriptInterface
        public void telaSegura(final boolean ligar) {
            runOnUiThread(() -> {
                TelaSeguraPlugin.pedir(MainActivity.this, "pagina", ligar);
            });
        }

        /** A página vai abrir um campo de arquivo: quantas fotos cabem (0 = não sei) e se precisa do gerenciador de arquivos. */
        @JavascriptInterface
        public void escolha(int quantas, boolean arquivos) {
            if (escolha != null) escolha.aviso(quantas, arquivos);
        }

        /** O campo de câmera que vai abrir: a da frente (selfie)? E quantos MB o vídeo pode ter ali (0 = o padrão). */
        @JavascriptInterface
        public void camera(boolean frente, int maxMb) {
            if (escolha != null) escolha.camera(frente, maxMb);
        }

        /** Deslize entre as abas: posição da tela de Mensagens do app, em larguras (-1 … 1). */
        @JavascriptInterface
        public void msgLado(double f) { MensagensPlugin.lado((float) f); }

        /** O mesmo para as do quadro do Perfil. */
        @JavascriptInterface
        public void telaLado(String tela, double f) { TelasPlugin.lado(tela, (float) f); }

        @JavascriptInterface
        public String versao() {
            return "1";
        }
    }
}
