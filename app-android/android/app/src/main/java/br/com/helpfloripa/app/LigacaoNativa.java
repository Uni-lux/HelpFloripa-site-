package br.com.helpfloripa.app;

import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.util.Log;
import com.google.firebase.FirebaseApp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.firestore.DocumentChange;
import com.google.firebase.firestore.DocumentReference;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.ListenerRegistration;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import org.json.JSONObject;
import org.webrtc.AudioSource;
import org.webrtc.AudioTrack;
import org.webrtc.Camera2Enumerator;
import org.webrtc.CameraVideoCapturer;
import org.webrtc.DataChannel;
import org.webrtc.DefaultVideoDecoderFactory;
import org.webrtc.DefaultVideoEncoderFactory;
import org.webrtc.EglBase;
import org.webrtc.IceCandidate;
import org.webrtc.MediaConstraints;
import org.webrtc.MediaStream;
import org.webrtc.MediaStreamTrack;
import org.webrtc.PeerConnection;
import org.webrtc.PeerConnectionFactory;
import org.webrtc.RtpReceiver;
import org.webrtc.RtpTransceiver;
import org.webrtc.SdpObserver;
import org.webrtc.SessionDescription;
import org.webrtc.SurfaceTextureHelper;
import org.webrtc.VideoCapturer;
import org.webrtc.VideoSink;
import org.webrtc.VideoSource;
import org.webrtc.VideoTrack;
import org.webrtc.audio.JavaAudioDeviceModule;

/**
 * Ligações nativas (21/12/2026, etapa 1 do "app de verdade", pedido do dono). O áudio e o vídeo vão pelo WebRTC do
 * próprio Android e a combinação pelo Firestore nativo, no MESMO formato do site (chamadas.js), então uma pessoa no app
 * fala com outra no navegador:
 *   chamadas/{id} {de, para, conv, tipo audio|video, status chamando|aceita|recusada|cancelada|perdida|encerrada|ocupada,
 *                  oferta {type, sdp}, resposta, criadoEm, aceitaEm, fimEm, encerradaPor, reoferta, reresposta}
 *   chamadas/{id}/candidatos/{auto} {de, c {candidate, sdpMid, sdpMLineIndex}, em}
 *   canal direto "hf" (negotiated, id 0): {t:"estado", mic, cam} e {t:"fim"}.
 * Sem o login nativo (o site entra pela função "ligacao" ação "token") tudo continua pelo site, como antes.
 * Uma ligação por vez; a tela é a EmLigacaoActivity e a notificação fixa o LigacaoServico.
 */
public final class LigacaoNativa {
    static final String TAG = "HFLigacao";
    static final long TOCANDO_MS = 45000, CONECTAR_MS = 30000, QUEDA_MS = 25000;
    static final String FUNCAO = "https://southamerica-east1-helpfloripa-61e0d.cloudfunctions.net/ligacao";

    // ---------- estado visível para a tela ----------
    enum Fase { CHAMANDO, TOCANDO, CONECTANDO, CONECTADA, RECONECTANDO, FIM }
    interface Ouvinte { void mudou(); }
    interface Fim { void acabou(String id, String status, long duracaoSeg); }

    private static LigacaoNativa atual;
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static EglBase egl;
    private static PeerConnectionFactory fabrica;

    final Context ctx;
    final String id, eu, outro, conv, nome, foto;
    final boolean video, quemLiga;
    volatile Fase fase;
    volatile String aviso = "";        // "Fulano silenciou o microfone", "Sem resposta"...
    volatile boolean mic = true, cam, outroMic = true, outroCam, outroFundo;
    /** A tela da ligação foi para o fundo sem a janelinha: a câmera fica pausada (sem mudar a escolha da pessoa). */
    private volatile boolean noFundo;
    volatile long inicio;              // conectou em (relógio do aparelho)
    private final List<Ouvinte> ouvintes = new CopyOnWriteArrayList<>();
    private Fim aoFim;
    private DocumentReference ref;
    private PeerConnection pc;
    private DataChannel canal;
    private AudioSource fonteAudio; private AudioTrack trilhaAudio;
    /** Lugar do vídeo numa ligação de voz (igual ao site): ligar a câmera no meio = pôr a trilha nele, sem renegociar. */
    private RtpTransceiver transVideo;
    private VideoCapturer camera; private VideoSource fonteVideo; private VideoTrack trilhaVideo; private SurfaceTextureHelper texturas;
    private VideoTrack videoRemoto;
    private AudioTrack audioRemoto;
    /** Em espera: uma ligação normal do chip entrou no meio (o sistema pôs a nossa em espera). */
    private volatile boolean espera;
    private VideoSink telaLocal, telaRemota;
    private boolean frente = true, terminou, temRemota, prontoCand;
    private final List<Map<String, Object>> filaCand = new ArrayList<>();
    private final List<IceCandidate> pendentes = new ArrayList<>();
    private ListenerRegistration escutaDoc, escutaCand;
    private SomChamando chamando;
    private PowerManager.WakeLock proximidade;
    private String reUltima = "";
    private int audioModoAntes = AudioManager.MODE_NORMAL;

    private LigacaoNativa(Context c, String id, String eu, String outro, String conv, String nome, String foto, boolean video, boolean quemLiga) {
        this.ctx = c.getApplicationContext(); this.id = id; this.eu = eu; this.outro = outro; this.conv = conv;
        this.nome = nome == null || nome.isEmpty() ? "Alguém" : nome; this.foto = foto == null ? "" : foto;
        this.video = video; this.quemLiga = quemLiga; this.cam = video;
        this.fase = quemLiga ? Fase.CHAMANDO : Fase.CONECTANDO;
    }

    // ---------- login nativo ----------
    /** O Firebase do app está configurado (google-services.json) — sem ele não há ligação nativa. */
    static boolean disponivel(Context c) {
        try {
            boolean ok = !FirebaseApp.getApps(c.getApplicationContext()).isEmpty() || FirebaseApp.initializeApp(c.getApplicationContext()) != null;
            if (ok) AppCheckNativo.instalar(c); // App Check (Play Integrity) antes do 1º uso do banco, se a chave estiver ligada
            return ok;
        }
        catch (Exception e) { return false; }
    }
    static String uid(Context c) {
        if (!disponivel(c)) return "";
        FirebaseUser u = FirebaseAuth.getInstance().getCurrentUser();
        return u == null ? "" : u.getUid();
    }
    static boolean pronto(Context c, String paraQuem) {
        String u = uid(c);
        return !u.isEmpty() && (paraQuem == null || paraQuem.isEmpty() || u.equals(paraQuem));
    }
    static LigacaoNativa atual() { return atual; }
    static boolean permitido(Context c, String p) {
        return androidx.core.content.ContextCompat.checkSelfPermission(c, p) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }
    static boolean ocupado() { return atual != null && !atual.terminou; }

    // ---------- começar ----------
    /** Atender (ChamadaActivity): devolve false se não deu para fazer pelo app (o site atende, como antes). */
    static boolean atender(Context c, Map<String, String> d) {
        boolean semCamera = "1".equals(d.get("semCamera"));
        String id = d.get("chamada"), de = d.get("de");
        String eu = uid(c);
        if (id == null || id.isEmpty() || eu.isEmpty() || ocupado()) return false;
        // Sem o microfone (ou a câmera, no vídeo) liberado para o app, o site atende e pede a permissão.
        if (!permitido(c, android.Manifest.permission.RECORD_AUDIO) || ("video".equals(d.get("modo")) && !semCamera && !permitido(c, android.Manifest.permission.CAMERA))) return false;
        LigacaoNativa l = new LigacaoNativa(c, id, eu, Notificador.valor(de, ""), Notificador.valor(d.get("conversa"), ""),
            Notificador.nomeDaLigacao(d), d.get("foto"), "video".equals(d.get("modo")), false);
        if (semCamera) l.cam = false;
        atual = l;
        l.abrirTela(l::receber);
        return true;
    }

    /** Ligar pelo app (o site chama ChamadaNativa.ligar). */
    static LigacaoNativa ligar(Context c, String para, String conv, String nome, String foto, boolean video, Fim fim) {
        String eu = uid(c);
        // Só com o app na frente: um pedido da página que ficou parado com o app no fundo não liga sozinho depois.
        if (!naTela()) return null;
        if (eu.isEmpty() || ocupado() || para == null || para.isEmpty() || para.equals(eu)) return null;
        if (!permitido(c, android.Manifest.permission.RECORD_AUDIO) || (video && !permitido(c, android.Manifest.permission.CAMERA))) return null;
        String id = FirebaseFirestore.getInstance().collection("chamadas").document().getId();
        LigacaoNativa l = new LigacaoNativa(c, id, eu, para, conv, nome, foto, video, true);
        l.aoFim = fim;
        atual = l;
        l.abrirTela(l::chamar);
        return l;
    }

    private static boolean naTela() { return MainActivity.naFrente || EmLigacaoActivity.naFrente || RetornoActivity.aberta; }

    /** Ligar sem a página do Mensagens no meio (Ligar de novo, Ligar de volta): ela escreve o cartão no chat assim que aparecer. */
    static LigacaoNativa ligarSemPagina(Context ctx, String para, String conv, String nome, String foto, boolean video) {
        final Context c = ctx.getApplicationContext();
        return ligar(c, para, conv, nome, foto, video, (id, status, seg) -> {
            if (!"erro".equals(status) && !"cruzada".equals(status)) ChamadaNativaPlugin.guardarPendente(c, id, conv, video ? "video" : "audio", status, seg);
        });
    }

    /** Deixa prontos o motor (a biblioteca de vídeo leva um instante para abrir) e a conexão com o banco. */
    static void aquecer(Context ctx) {
        final Context c = ctx.getApplicationContext();
        final String eu = uid(c);
        if (eu.isEmpty()) return;
        H.post(() -> { try { prepararFabrica(c); } catch (Throwable e) { Log.w(TAG, "aquecer", e); } });
        try { FirebaseFirestore.getInstance().collection("servidor_ligacoes").document(eu).get(com.google.firebase.firestore.Source.SERVER).addOnFailureListener(e -> {}); } catch (Exception ignored) {}
        Turn.aquecer(c);
    }

    /** Recusar sem atender (pelo banco, na hora). Devolve a gravação (null = sem conta), para quem precisa esperar por ela. */
    static com.google.android.gms.tasks.Task<Void> recusar(Context c, String id) {
        String eu = uid(c);
        if (eu.isEmpty() || id == null) return null;
        DocumentReference r = FirebaseFirestore.getInstance().collection("chamadas").document(id);
        return FirebaseFirestore.getInstance().runTransaction(t -> {
            DocumentSnapshot s = t.get(r);
            if (s.exists() && "chamando".equals(s.getString("status")) && eu.equals(s.getString("para")))
                t.update(r, mapa("status", "recusada", "fimEm", FieldValue.serverTimestamp(), "encerradaPor", eu));
            return null;
        });
    }

    /** Outra ligação chegou durante esta: quem ligou vê "Ocupado". */
    static void marcarOcupada(String id) {
        if (atual == null || id == null || id.equals(atual.id)) return;
        String eu = atual.eu;
        FirebaseFirestore.getInstance().collection("chamadas").document(id)
            .update(mapa("status", "ocupada", "fimEm", FieldValue.serverTimestamp(), "encerradaPor", eu));
    }

    /**
     * Chegou outra ligação durante esta. Da MESMA pessoa para quem estou ligando (os dois tocaram em "Ligar" juntos): antes
     * cada um respondia "Ocupado" ao outro e as duas caíam. Vale a de quem tem o uid menor (a mesma regra do site,
     * chamadas.js): esse ignora a que chega; o outro desiste da sua e atende a que vale. De outra pessoa: "Ocupado".
     */
    static void chegouOutra(Context c, Map<String, String> dados) {
        final Context app = c.getApplicationContext();
        final Map<String, String> d = new HashMap<>(dados);
        H.post(() -> {
            LigacaoNativa a = atual;
            String id = d.get("chamada");
            if (a == null || a.terminou || id == null || id.equals(a.id)) return;
            if (!a.quemLiga || !a.outro.equals(d.get("de"))) { marcarOcupada(id); return; }
            if (a.temRemota || a.fase != Fase.CHAMANDO) return; // já me atenderam: a outra está sendo desfeita pelo outro lado
            d.put("nome", a.nome); d.put("foto", a.foto); d.put("conversa", a.conv);
            if (a.eu.compareTo(a.outro) < 0) { a.cruzada = d; return; }
            boolean soVoz = !a.video && "video".equals(d.get("modo")); // não liga a minha câmera sem eu escolher
            a.desistiCruzada = true;
            a.acabar("cruzada", true);
            if (soVoz || !atender(app, d)) tocarOutra(app, d);
        });
    }
    private static void tocarOutra(Context c, Map<String, String> d) {
        TocandoServico.tocar(c, d);
    }
    /** A ligação da outra pessoa, ignorada porque a minha vale. Se a minha acabar sem resposta, a dela toca (versão antiga). */
    private Map<String, String> cruzada;
    /** Desisti da minha porque a dela vale: nunca vira "cancelada" (avisaria "chamada perdida" no meio da conversa). */
    private boolean desistiCruzada;

    // A tela primeiro, já com a foto e o nome; o motor (que ocupa o celular por um instante) só depois que ela apareceu. Antes ele
    // começava junto e segurava a tela: ficava tudo escuro até ele terminar (24/12/2026, relato do dono).
    private Runnable depoisDaTela;
    void telaApareceu() { Runnable r = depoisDaTela; depoisDaTela = null; if (r != null && !terminou) r.run(); }
    private void abrirTela(Runnable depois) { depoisDaTela = depois; H.postDelayed(this::telaApareceu, 900); abrirTela(); }
    private void abrirTela() {
        Intent i = new Intent(ctx, EmLigacaoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        try { ctx.startActivity(i); } catch (Exception e) { Log.w(TAG, "tela", e); }
    }

    // ---------- motor ----------
    private static synchronized void prepararFabrica(Context c) {
        if (fabrica != null) return;
        PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(c.getApplicationContext()).createInitializationOptions());
        contextoEgl();
        JavaAudioDeviceModule adm = JavaAudioDeviceModule.builder(c.getApplicationContext())
            .setUseHardwareAcousticEchoCanceler(Build.VERSION.SDK_INT >= 29)
            .setUseHardwareNoiseSuppressor(Build.VERSION.SDK_INT >= 29)
            .createAudioDeviceModule();
        fabrica = PeerConnectionFactory.builder()
            .setAudioDeviceModule(adm)
            .setVideoEncoderFactory(new DefaultVideoEncoderFactory(egl.getEglBaseContext(), true, true))
            .setVideoDecoderFactory(new DefaultVideoDecoderFactory(egl.getEglBaseContext()))
            .createPeerConnectionFactory();
    }
    /**
     * Contexto gráfico do vídeo, UM só para a câmera, o vídeo recebido e as telas. Criado por quem pedir primeiro: ao
     * ATENDER, a tela abre antes do motor (que espera ler a chamada no banco) e recebia null — na 1ª chamada de vídeo depois
     * de abrir o app ela ficava com um contexto só dela e as duas imagens saíam pretas.
     */
    static synchronized EglBase.Context contextoEgl() {
        if (egl == null) egl = EglBase.create();
        return egl.getEglBaseContext();
    }

    private void criarConexao() {
        prepararFabrica(ctx);
        List<PeerConnection.IceServer> ice = new ArrayList<>();
        ice.add(PeerConnection.IceServer.builder(java.util.Arrays.asList("stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478")).createIceServer());
        // TURN (Cloudflare, chave TURN_LIGADO do site): só a credencial já guardada, sem esperar a internet aqui.
        ice.addAll(Turn.servidores(ctx));
        PeerConnection.RTCConfiguration cfg = new PeerConnection.RTCConfiguration(ice);
        cfg.sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN;
        cfg.continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_CONTINUALLY;
        pc = fabrica.createPeerConnection(cfg, new PeerConnection.Observer() {
            @Override public void onIceCandidate(IceCandidate c) { if (c != null && c.sdp != null && c.sdp.contains(" typ srflx")) srflxEm = SystemClock.elapsedRealtime(); mandarCandidato(c); }
            @Override public void onConnectionChange(PeerConnection.PeerConnectionState s) { H.post(() -> conexaoMudou(s)); }
            @Override public void onTrack(RtpTransceiver t) { H.post(() -> chegouTrilha(t.getReceiver())); }
            @Override public void onDataChannel(DataChannel dc) {}
            @Override public void onSignalingChange(PeerConnection.SignalingState s) {}
            @Override public void onIceConnectionChange(PeerConnection.IceConnectionState s) {}
            @Override public void onIceConnectionReceivingChange(boolean b) {}
            @Override public void onIceGatheringChange(PeerConnection.IceGatheringState s) {}
            @Override public void onIceCandidatesRemoved(IceCandidate[] c) {}
            @Override public void onAddStream(MediaStream m) {}
            @Override public void onRemoveStream(MediaStream m) {}
            @Override public void onRenegotiationNeeded() {}
            @Override public void onAddTrack(RtpReceiver r, MediaStream[] m) {}
        });
        if (pc == null) throw new IllegalStateException("sem conexão");
        // Microfone com o cancelamento de eco e o redutor de ruído do celular.
        MediaConstraints som = new MediaConstraints();
        som.mandatory.add(new MediaConstraints.KeyValuePair("googEchoCancellation", "true"));
        som.mandatory.add(new MediaConstraints.KeyValuePair("googNoiseSuppression", "true"));
        som.mandatory.add(new MediaConstraints.KeyValuePair("googAutoGainControl", "true"));
        fonteAudio = fabrica.createAudioSource(som);
        trilhaAudio = fabrica.createAudioTrack("hf-audio", fonteAudio);
        pc.addTrack(trilhaAudio, Collections.singletonList("hf"));
        if (video) ligarCamera();
        // Ligação de voz feita por aqui também nasce com o lugar do vídeo (igual ao site: a outra pessoa pode ligar a
        // câmera dela no meio sem renegociar).
        else if (quemLiga) transVideo = pc.addTransceiver(MediaStreamTrack.MediaType.MEDIA_TYPE_VIDEO, new RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.SEND_RECV));
        DataChannel.Init init = new DataChannel.Init();
        init.negotiated = true; init.id = 0;
        canal = pc.createDataChannel("hf", init);
        if (canal != null) canal.registerObserver(new DataChannel.Observer() {
            @Override public void onBufferedAmountChange(long l) {}
            @Override public void onStateChange() { DataChannel dc = canal; if (dc != null && dc.state() == DataChannel.State.OPEN) H.post(LigacaoNativa.this::enviarEstado); }
            @Override public void onMessage(DataChannel.Buffer b) {
                byte[] bytes = new byte[b.data.remaining()]; b.data.get(bytes);
                H.post(() -> mensagemDoCanal(new String(bytes, StandardCharsets.UTF_8)));
            }
        });
        audioLigacao(true);
        // Notificação fixa já no "Chamando…/Conectando…" (mantém o microfone vivo se a pessoa sair do app antes).
        LigacaoServico.ligar(ctx, nome, foto, video, 0, quemLiga ? "Chamando…" : "Conectando…");
    }

    private void ligarCamera() {
        // Atendeu sem a câmera: o lugar do vídeo fica guardado e ela liga quando a pessoa quiser.
        if (!cam) return;
        if (prepararCamera()) pc.addTrack(trilhaVideo, Collections.singletonList("hf"));
    }
    /** Abre a câmera da frente e cria a trilha (sem pôr na conexão). */
    private boolean prepararCamera() {
        Camera2Enumerator en = new Camera2Enumerator(ctx);
        String escolhida = null;
        for (String n : en.getDeviceNames()) if (en.isFrontFacing(n)) { escolhida = n; break; }
        if (escolhida == null && en.getDeviceNames().length > 0) escolhida = en.getDeviceNames()[0];
        if (escolhida == null) { cam = false; return false; }
        frente = en.isFrontFacing(escolhida);
        camera = en.createCapturer(escolhida, null);
        texturas = SurfaceTextureHelper.create("hf-camera", egl.getEglBaseContext());
        fonteVideo = fabrica.createVideoSource(false);
        camera.initialize(texturas, ctx, fonteVideo.getCapturerObserver());
        camera.startCapture(1280, 720, 30);
        trilhaVideo = fabrica.createVideoTrack("hf-video", fonteVideo);
        if (telaLocal != null) trilhaVideo.addSink(telaLocal);
        return true;
    }

    // Quem LIGA: cria a oferta, grava a chamada e avisa a outra pessoa (função "ligacao").
    private void chamar() {
        try { criarConexao(); } catch (Exception e) { Log.w(TAG, "conexão", e); acabar("erro", false); return; }
        ref = FirebaseFirestore.getInstance().collection("chamadas").document(id);
        tocarChamando(true);
        pc.createOffer(new Sdp() {
            @Override void criou(SessionDescription of) {
                pc.setLocalDescription(new Sdp() {
                    @Override void definiu() {
                        esperarCaminhos(800, () -> {
                            if (terminou) return;
                            Map<String, Object> dados = mapa("de", eu, "para", outro, "conv", conv, "tipo", video ? "video" : "audio",
                                "status", "chamando", "oferta", sdp(pc.getLocalDescription(), of), "criadoEm", FieldValue.serverTimestamp());
                            // Sem internet a gravação fica na fila e nada responde: antes ficava "Chamando…" para sempre.
                            final boolean[] gravou = { false };
                            H.postDelayed(() -> { if (!terminou && !gravou[0]) { aviso = "Sem conexão com a internet"; acabar("erro", false); } }, 15000);
                            // Em transação: precisa da internet NA HORA e nunca fica na fila do celular. Uma gravação comum sem
                            // internet era guardada e saía minutos ou horas depois: a outra pessoa recebia uma ligação que
                            // ninguém tinha feito (relato do dono, 23/12/2026).
                            FirebaseFirestore.getInstance().runTransaction(t -> {
                                if (terminou) throw new IllegalStateException("desistiu");
                                t.set(ref, dados); return null;
                            }).addOnSuccessListener(x -> {
                                gravou[0] = true;
                                if (terminou) { ref.update(mapa("status", desistiCruzada ? "encerrada" : "cancelada", "fimEm", FieldValue.serverTimestamp(), "encerradaPor", eu)); return; }
                                ouvirCandidatos(); liberarFila(); ouvirDoc();
                                avisarFuncao();
                                H.postDelayed(() -> { if (!terminou && fase == Fase.CHAMANDO) { aviso = "Sem resposta"; acabar("perdida", true); } }, TOCANDO_MS);
                            }).addOnFailureListener(e -> { if (terminou) return; Log.w(TAG, "criar", e); aviso = "Não foi possível ligar agora"; acabar("erro", false); });
                        });
                    }
                }, of);
            }
            @Override void naoCriou(String e) { acabar("erro", false); }
        }, new MediaConstraints());
    }

    // Quem RECEBE: lê a chamada, responde a oferta e grava "aceita".
    private void receber() {
        ref = FirebaseFirestore.getInstance().collection("chamadas").document(id);
        // Prazo do começo ao fim (a internet pode cair em qualquer passo antes de conectar): não fica "Conectando…" para sempre.
        H.postDelayed(() -> { if (!terminou && inicio == 0) { aviso = "Não foi possível conectar"; acabar("encerrada", true); } }, CONECTAR_MS + 15000);
        ref.get().addOnSuccessListener(s -> {
            if (terminou) return;
            if (!s.exists() || !eu.equals(s.getString("para"))) { aviso = "Chamada não encontrada"; acabar("erro", false); return; }
            if (!"chamando".equals(s.getString("status"))) { aviso = "A chamada já terminou"; acabar("terminou", false); return; }
            Map<?, ?> of = s.get("oferta") instanceof Map ? (Map<?, ?>) s.get("oferta") : null;
            Object ro = s.get("reoferta");
            if (ro instanceof Map && ((Map<?, ?>) ro).get("sdp") != null) reUltima = String.valueOf(((Map<?, ?>) ro).get("sdp"));
            if (of == null || of.get("sdp") == null) { aviso = "Chamada inválida"; acabar("erro", false); return; }
            try { criarConexao(); } catch (Exception e) { Log.w(TAG, "conexão", e); acabar("erro", false); return; }
            prontoCand = true; // a chamada já existe: os meus caminhos podem ir direto
            ouvirCandidatos();
            pc.setRemoteDescription(new Sdp() {
                @Override void definiu() {
                    remotaPronta();
                    // Ligação de voz: o lugar do vídeo que veio na oferta vira "manda e recebe" (como o site), para esta
                    // pessoa poder ligar a câmera no meio sem renegociar.
                    if (!video || transVideo == null && trilhaVideo == null) try {
                        for (RtpTransceiver t : pc.getTransceivers())
                            if (t.getMediaType() == MediaStreamTrack.MediaType.MEDIA_TYPE_VIDEO) { t.setDirection(RtpTransceiver.RtpTransceiverDirection.SEND_RECV); transVideo = t; break; }
                    } catch (Exception e) { Log.w(TAG, "vídeo", e); }
                    pc.createAnswer(new Sdp() {
                        @Override void criou(SessionDescription r) {
                            pc.setLocalDescription(new Sdp() {
                                @Override void definiu() {
                                    esperarCaminhos(1500, () -> {
                                        if (terminou) return;
                                        aceitei = true;
                                        ref.update(mapa("status", "aceita", "resposta", sdp(pc.getLocalDescription(), r), "aceitaEm", FieldValue.serverTimestamp()))
                                            .addOnSuccessListener(x -> { ouvirDoc(); H.postDelayed(() -> { if (!terminou && inicio == 0) { aviso = "A rede não deixou conectar"; acabar("encerrada", true); } }, CONECTAR_MS); })
                                            .addOnFailureListener(e -> { aviso = "A chamada já terminou"; acabar("terminou", false); });
                                    });
                                }
                            }, r);
                        }
                        @Override void naoCriou(String e) { acabar("erro", false); }
                    }, new MediaConstraints());
                }
                @Override void naoDefiniu(String e) { Log.w(TAG, "oferta " + e); acabar("erro", false); }
            }, new SessionDescription(SessionDescription.Type.OFFER, String.valueOf(of.get("sdp"))));
        }).addOnFailureListener(e -> { aviso = "Sem conexão"; acabar("erro", false); });
    }

    private void ouvirDoc() {
        if (escutaDoc != null) return;
        escutaDoc = ref.addSnapshotListener((s, e) -> {
            if (e != null || s == null || !s.exists() || terminou) return;
            String st = s.getString("status"), por = s.getString("encerradaPor");
            if (quemLiga) {
                Object resp = s.get("resposta");
                if (!temRemota && "aceita".equals(st) && resp instanceof Map) {
                    tocarChamando(false);
                    fase = Fase.CONECTANDO; avisar();
                    pc.setRemoteDescription(new Sdp() { @Override void definiu() { remotaPronta(); } },
                        new SessionDescription(SessionDescription.Type.ANSWER, String.valueOf(((Map<?, ?>) resp).get("sdp"))));
                    H.postDelayed(() -> { if (!terminou && inicio == 0) { aviso = "A rede não deixou conectar"; acabar("encerrada", true); } }, CONECTAR_MS);
                }
                Object rr = s.get("reresposta");
                if (rr instanceof Map && pc != null && pc.signalingState() == PeerConnection.SignalingState.HAVE_LOCAL_OFFER) {
                    String sdpRe = String.valueOf(((Map<?, ?>) rr).get("sdp"));
                    if (!sdpRe.equals(reUltima)) { reUltima = sdpRe; pc.setRemoteDescription(new Sdp(), new SessionDescription(SessionDescription.Type.ANSWER, sdpRe)); }
                }
                if ("recusada".equals(st)) { aviso = "Não atendeu"; acabarDepois("recusada"); }
                else if ("ocupada".equals(st)) { aviso = "Ocupado · em outra ligação"; acabarDepois("ocupada"); }
                else if ("perdida".equals(st) && !eu.equals(por)) { aviso = "Sem resposta"; acabarDepois("perdida"); }
                else if ("encerrada".equals(st) && !eu.equals(por)) acabar("encerrada", false);
            } else {
                Object ro = s.get("reoferta");
                if ("aceita".equals(st) && ro instanceof Map && pc != null) {
                    String sdpRe = String.valueOf(((Map<?, ?>) ro).get("sdp"));
                    if (!sdpRe.equals(reUltima)) { reUltima = sdpRe; responderReoferta(sdpRe); }
                }
                if ("cancelada".equals(st) || "perdida".equals(st) || ("encerrada".equals(st) && !eu.equals(por))) acabar(st, false);
            }
        });
    }

    private void responderReoferta(String sdpRe) {
        pc.setRemoteDescription(new Sdp() {
            @Override void definiu() {
                pc.createAnswer(new Sdp() {
                    @Override void criou(SessionDescription r) {
                        pc.setLocalDescription(new Sdp() {
                            @Override void definiu() { esperarCaminhos(1500, () -> { if (!terminou) ref.update(mapa("reresposta", sdp(pc.getLocalDescription(), r))); }); }
                        }, r);
                    }
                }, new MediaConstraints());
            }
        }, new SessionDescription(SessionDescription.Type.OFFER, sdpRe));
    }

    // Caiu (troca de Wi-Fi ↔ 4G): quem ligou pede um caminho novo (reoferta), como o site; 25 s sem voltar = encerra.
    private long caiuEm;
    private void conexaoMudou(PeerConnection.PeerConnectionState s) {
        if (terminou) return;
        if (s == PeerConnection.PeerConnectionState.CONNECTED) {
            caiuEm = 0;
            if (fase != Fase.CONECTADA) {
                if (inicio == 0) inicio = System.currentTimeMillis();
                fase = Fase.CONECTADA; aviso = ""; vibrarConectou(); H.postDelayed(soltarSom, 3000);
                H.removeCallbacks(medir); H.postDelayed(medir, 3000);
                tocarChamando(false);
                enviarEstado(); proximidade();
                // Câmera ligada antes de conectar (ligação de voz): o serviço já vai com o tipo câmera (a janelinha precisa).
                LigacaoServico.ligar(ctx, nome, foto, video || temVideoLocal(), inicio, "");
            }
            avisar();
        } else if (s == PeerConnection.PeerConnectionState.DISCONNECTED || s == PeerConnection.PeerConnectionState.FAILED) {
            if (fase != Fase.CONECTADA && fase != Fase.RECONECTANDO) return;
            fase = Fase.RECONECTANDO; avisar();
            if (caiuEm == 0) caiuEm = SystemClock.elapsedRealtime();
            final long marca = caiuEm;
            // Uma tentativa de cada vez: "caiu" e "falhou" chegam em seguida e cada um abria a sua fila de tentativas.
            if (quemLiga && !tentando) { tentando = true; H.postDelayed(tentar, 2500); }
            H.postDelayed(() -> { if (!terminou && caiuEm == marca && fase == Fase.RECONECTANDO) { aviso = "A ligação caiu"; acabar("encerrada", true); } }, QUEDA_MS);
        }
    }

    private boolean tentando;
    private final Runnable tentar = this::reconectar;
    private void reconectar() {
        if (terminou || fase != Fase.RECONECTANDO || pc == null) { tentando = false; return; }
        MediaConstraints mc = new MediaConstraints();
        mc.mandatory.add(new MediaConstraints.KeyValuePair("IceRestart", "true"));
        pc.createOffer(new Sdp() {
            @Override void criou(SessionDescription of) {
                pc.setLocalDescription(new Sdp() {
                    @Override void definiu() { esperarCaminhos(1500, () -> { if (!terminou) ref.update(mapa("reoferta", sdp(pc.getLocalDescription(), of))); }); }
                }, of);
            }
        }, mc);
        H.postDelayed(tentar, 7000);
    }

    // ---------- caminhos (ICE) ----------
    private void mandarCandidato(IceCandidate c) {
        Map<String, Object> cand = new HashMap<>();
        cand.put("candidate", c.sdp); cand.put("sdpMid", c.sdpMid); cand.put("sdpMLineIndex", c.sdpMLineIndex);
        Map<String, Object> d = mapa("de", eu, "c", cand, "em", FieldValue.serverTimestamp());
        H.post(() -> { if (prontoCand && ref != null) ref.collection("candidatos").add(d); else filaCand.add(d); });
    }
    private void liberarFila() {
        prontoCand = true;
        for (Map<String, Object> d : filaCand) ref.collection("candidatos").add(d);
        filaCand.clear();
    }
    private void ouvirCandidatos() {
        escutaCand = ref.collection("candidatos").addSnapshotListener((s, e) -> {
            if (e != null || s == null || terminou) return;
            for (DocumentChange ch : s.getDocumentChanges()) {
                if (ch.getType() != DocumentChange.Type.ADDED) continue;
                DocumentSnapshot d = ch.getDocument();
                if (eu.equals(d.getString("de")) || !(d.get("c") instanceof Map)) continue;
                Map<?, ?> c = (Map<?, ?>) d.get("c");
                Object cand = c.get("candidate");
                if (cand == null || String.valueOf(cand).isEmpty()) continue;
                Object linha = c.get("sdpMLineIndex");
                IceCandidate ic = new IceCandidate(c.get("sdpMid") == null ? "0" : String.valueOf(c.get("sdpMid")),
                    linha instanceof Number ? ((Number) linha).intValue() : 0, String.valueOf(cand));
                if (temRemota && pc != null) pc.addIceCandidate(ic); else pendentes.add(ic);
            }
        });
    }
    private void remotaPronta() {
        H.post(() -> {
            temRemota = true;
            for (IceCandidate c : pendentes) if (pc != null) pc.addIceCandidate(c);
            pendentes.clear();
        });
    }
    private volatile long srflxEm;
    private void esperarCaminhos(long ms, Runnable depois) {
        final long t0 = SystemClock.elapsedRealtime();
        Runnable ver = new Runnable() { @Override public void run() {
            if (terminou) return;
            long agora = SystemClock.elapsedRealtime();
            // Já tem o caminho pela internet (srflx): mais 250 ms para os outros e segue (antes esperava o tempo todo, e
            // "Conectando…" ficava 2,5 s na tela de quem atende). Os caminhos que chegarem depois vão pela lista (candidatos).
            boolean basta = srflxEm > 0 && agora - srflxEm >= 250 && agora - t0 >= 300;
            if (pc != null && pc.iceGatheringState() == PeerConnection.IceGatheringState.COMPLETE || basta || agora - t0 >= ms) depois.run();
            else H.postDelayed(this, 100);
        } };
        H.post(ver);
    }

    // ---------- mídia ----------
    private void chegouTrilha(RtpReceiver r) {
        if (terminou) return;
        MediaStreamTrack t = r.track();
        if (t instanceof AudioTrack) { audioRemoto = (AudioTrack) t; audioRemoto.setEnabled(!espera); }
        if (t instanceof VideoTrack) {
            videoRemoto = (VideoTrack) t;
            if (telaRemota != null) videoRemoto.addSink(telaRemota);
            if (outroCam || video) outroCam = true;
            avisar();
        }
    }
    void telas(VideoSink local, VideoSink remota) {
        H.post(() -> {
            if (trilhaVideo != null && telaLocal != null) trilhaVideo.removeSink(telaLocal);
            if (videoRemoto != null && telaRemota != null) videoRemoto.removeSink(telaRemota);
            telaLocal = local; telaRemota = remota;
            if (trilhaVideo != null && local != null) trilhaVideo.addSink(local);
            if (videoRemoto != null && remota != null) videoRemoto.addSink(remota);
        });
    }
    /** Esta tela saiu; se outra já tomou o lugar dela, nada muda. */
    void largarTela(VideoSink t) {
        H.post(() -> {
            if (telaRemota == t) { if (videoRemoto != null) videoRemoto.removeSink(t); telaRemota = null; }
            if (telaLocal == t) { if (trilhaVideo != null) trilhaVideo.removeSink(t); telaLocal = null; }
        });
    }
    boolean temVideoRemoto() { return videoRemoto != null && outroCam; }
    boolean temVideoLocal() { return trilhaVideo != null && cam; }
    boolean cameraFrente() { return frente; }

    void alternarMic() { mic = !mic; if (trilhaAudio != null) trilhaAudio.setEnabled(mic && !espera); enviarEstado(); avisar(); }

    /** O sistema pôs a ligação em espera (ligação do chip no meio) ou tirou: nada vai nem vem enquanto espera. */
    void emEspera(boolean e) {
        if (e == espera || terminou) return;
        espera = e;
        if (trilhaAudio != null) trilhaAudio.setEnabled(mic && !e);
        if (audioRemoto != null) audioRemoto.setEnabled(!e);
        if (trilhaVideo != null && cam) {
            trilhaVideo.setEnabled(!e && !noFundo);
            try { if (e || noFundo) camera.stopCapture(); else camera.startCapture(1280, 720, 30); } catch (Exception ignored) {}
        }
        aviso = e ? "Em espera · você está em outra ligação" : avisoDoOutro();
        enviarEstado(); avisar();
    }
    boolean emEspera() { return espera; }
    /** 0 = feito; 1 = falta a permissão da câmera (a tela pede); 2 = esta ligação não tem lugar para o vídeo. */
    int alternarCamera() {
        // Abrir/fechar a câmera leva um instante: toques seguidos empilhavam e a tela travava.
        if (terminou || SystemClock.elapsedRealtime() - cameraEm < 700) return 0;
        cameraEm = SystemClock.elapsedRealtime();
        if (trilhaVideo == null) {
            // Ligação de voz: liga a câmera no meio (como no site), no lugar do vídeo combinado no começo.
            if (transVideo == null || pc == null) return 2;
            if (!permitido(ctx, android.Manifest.permission.CAMERA)) { cameraEm = 0; return 1; }
            try {
                if (!prepararCamera()) return 2;
                if (espera || noFundo) { trilhaVideo.setEnabled(false); try { camera.stopCapture(); } catch (Exception ignored) {} }
                transVideo.getSender().setTrack(trilhaVideo, false);
            } catch (Exception e) { Log.w(TAG, "câmera", e); return 2; }
            cam = true;
            // Câmera ligada sem fone: vai para o alto-falante (ninguém fala com o celular no ouvido olhando a tela).
            if ("fone".equals(saida)) saida = "alto";
            aplicarSom();
            LigacaoServico.ligar(ctx, nome, foto, true, inicio, fase == Fase.CONECTADA ? "" : quemLiga && fase == Fase.CHAMANDO ? "Chamando…" : "Conectando…");
            enviarEstado(); proximidade(); avisar();
            return 0;
        }
        if (!cam && !permitido(ctx, android.Manifest.permission.CAMERA)) { cameraEm = 0; return 1; }
        cam = !cam; trilhaVideo.setEnabled(cam && !noFundo && !espera);
        try { if (cam && !noFundo && !espera) camera.startCapture(1280, 720, 30); else camera.stopCapture(); } catch (Exception ignored) {}
        enviarEstado(); proximidade(); avisar();
        return 0;
    }
    /** Tem vídeo de algum dos lados agora (janelinha flutuante, tela acesa). */
    boolean comVideo() { return video || temVideoLocal() || temVideoRemoto(); }
    private long cameraEm; private boolean virando;
    void virarCamera() {
        if (virando || !temVideoLocal()) return;
        virando = camera instanceof CameraVideoCapturer;
        if (camera instanceof CameraVideoCapturer) ((CameraVideoCapturer) camera).switchCamera(new CameraVideoCapturer.CameraSwitchHandler() {
            @Override public void onCameraSwitchDone(boolean f) { virando = false; frente = f; avisar(); }
            @Override public void onCameraSwitchError(String e) { virando = false; }
        });
    }
    private void enviarEstado() {
        enviarCanal("{\"t\":\"estado\",\"mic\":" + (mic && !espera) + ",\"cam\":" + (cam && !noFundo && !espera) + ",\"fundo\":" + (noFundo && cam) + "}");
    }
    /** Saiu do app sem a janelinha (ou voltou): pausa/volta a câmera e avisa a outra pessoa. */
    void fundo(boolean f) {
        if (f == noFundo || terminou) return;
        noFundo = f;
        if (trilhaVideo != null && cam && !espera) {
            trilhaVideo.setEnabled(!f);
            try { if (f) camera.stopCapture(); else camera.startCapture(1280, 720, 30); } catch (Exception ignored) {}
        }
        enviarEstado(); avisar();
    }
    private String avisoDoOutro() {
        String primeiro = nome.split(" ")[0];
        return !outroMic ? primeiro + " silenciou o microfone"
            : outroFundo ? primeiro + " saiu do app · a imagem volta quando voltar"
            : video && !outroCam ? primeiro + " desligou a câmera" : "";
    }
    private void enviarCanal(String json) {
        try { if (canal != null && canal.state() == DataChannel.State.OPEN) canal.send(new DataChannel.Buffer(ByteBuffer.wrap(json.getBytes(StandardCharsets.UTF_8)), false)); } catch (Exception ignored) {}
    }
    private void mensagemDoCanal(String txt) {
        try {
            JSONObject o = new JSONObject(txt);
            if ("estado".equals(o.optString("t"))) {
                outroMic = o.optBoolean("mic", true); outroCam = o.optBoolean("cam", false); outroFundo = o.optBoolean("fundo", false);
                aviso = avisoDoOutro();
                avisar();
            } else if ("fim".equals(o.optString("t"))) acabar("encerrada", false);
        } catch (Exception ignored) {}
    }

    // ---------- som ----------
    private Object foco; // AudioFocusRequest
    private android.media.AudioDeviceCallback aparelhos;
    /** A saída escolhida (SaidaDoSom). É o que o botão mostra. */
    volatile String saida = "fone";
    private int refeitas;

    private void audioLigacao(boolean ligar) {
        AudioManager am = ctx.getSystemService(AudioManager.class);
        if (am == null) return;
        if (ligar) {
            audioModoAntes = am.getMode(); am.setMode(AudioManager.MODE_IN_COMMUNICATION);
            // Pede o som só para a ligação: música e vídeos de outros apps param.
            try {
                android.media.AudioFocusRequest fr = new android.media.AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                    .setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_VOICE_COMMUNICATION)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build()).build();
                am.requestAudioFocus(fr); foco = fr;
            } catch (Exception ignored) {}
            saida = SaidaDoSom.inicial(cam, saidas());
            final long comeco = SystemClock.elapsedRealtime();
            aparelhos = new android.media.AudioDeviceCallback() {
                // Fone que entra no meio da ligação passa a ser usado; o que sai devolve o som. O Bluetooth "sai e entra" quando a
                // própria saída troca: por isso só muda quando a lista muda de verdade.
                private java.util.Set<String> tinha = saidas();
                @Override public void onAudioDevicesAdded(AudioDeviceInfo[] a) { conferir(true); }
                @Override public void onAudioDevicesRemoved(AudioDeviceInfo[] a) { conferir(false); }
                private void conferir(boolean entrou) {
                    if (terminou) return;
                    java.util.Set<String> tem = saidas(), novos = new java.util.HashSet<>(tem);
                    novos.removeAll(tinha); tinha = tem;
                    if (entrou && SystemClock.elapsedRealtime() - comeco > 1500) for (String n : new String[]{"bluetooth", "fio"}) if (novos.contains(n)) saida = n;
                    aplicarSom();
                }
            };
            am.registerAudioDeviceCallback(aparelhos, H);
            if (chamando == null) { chamando = new SomChamando(); chamando.tocar(false); } // segura a saída até a conversa começar
            aplicarSom();
            H.postDelayed(olharChip, 1000);
        } else {
            H.removeCallbacks(conferirSom); H.removeCallbacks(olharChip); H.removeCallbacks(medir);
            soltarSom.run();
            try {
                if (aparelhos != null) am.unregisterAudioDeviceCallback(aparelhos);
                aparelhos = null;
                if (foco != null) am.abandonAudioFocusRequest((android.media.AudioFocusRequest) foco);
                foco = null;
            } catch (Exception ignored) {}
            // Acabou em espera: o som e o modo são da ligação do chip agora; não mexe neles.
            if (espera) return;
            try { if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice(); else { am.setSpeakerphoneOn(false); am.stopBluetoothSco(); am.setBluetoothScoOn(false); } } catch (Exception ignored) {}
            am.setMode(audioModoAntes == AudioManager.MODE_IN_COMMUNICATION ? AudioManager.MODE_NORMAL : audioModoAntes);
        }
    }
    private static String tipo(int t) {
        switch (t) {
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER: return "alto";
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE: return "fone";
            case AudioDeviceInfo.TYPE_BLUETOOTH_SCO: case 26 /* TYPE_BLE_HEADSET */: case 23 /* TYPE_HEARING_AID */: return "bluetooth";
            case AudioDeviceInfo.TYPE_WIRED_HEADSET: case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: case AudioDeviceInfo.TYPE_USB_HEADSET: return "fio";
            default: return "";
        }
    }
    /** Por onde o som pode sair agora neste celular. */
    java.util.Set<String> saidas() {
        java.util.Set<String> r = new java.util.LinkedHashSet<>();
        AudioManager am = ctx.getSystemService(AudioManager.class);
        try {
            if (Build.VERSION.SDK_INT >= 31) for (AudioDeviceInfo d : am.getAvailableCommunicationDevices()) r.add(tipo(d.getType()));
            else for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) r.add(tipo(d.getType()));
        } catch (Exception ignored) {}
        r.remove("");
        if (r.isEmpty()) { r.add("alto"); r.add("fone"); }
        return r;
    }
    /** Nome do fone conectado ("Galaxy Buds"), para a lista de saídas. */
    String nomeDoFone(String s) {
        try {
            AudioManager am = ctx.getSystemService(AudioManager.class);
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS))
                if (s.equals(tipo(d.getType())) && "bluetooth".equals(s) && d.getProductName() != null && d.getProductName().length() > 0 && !Build.MODEL.contentEquals(d.getProductName())) return d.getProductName().toString();
        } catch (Exception ignored) {}
        return SaidaDoSom.nome(s);
    }
    void usarSaida(String s) { if (!terminou) { saida = s; aplicarSom(); } }
    /** Põe o som na saída escolhida. Um instante depois confere: alguns celulares trocam sozinhos quando o som começa. */
    private void aplicarSom() { refeitas = 0; porSaida(); H.removeCallbacks(conferirSom); H.postDelayed(conferirSom, 700); proximidade(); avisar(); }
    private final Runnable conferirSom = this::conferirSaida;
    private void conferirSaida() {
        if (terminou || espera || refeitas >= 3) return;
        String real = saidaReal();
        if (real.isEmpty() || real.equals(saida)) return;
        refeitas++; porSaida(); H.postDelayed(conferirSom, 900);
    }
    private String saidaReal() {
        AudioManager am = ctx.getSystemService(AudioManager.class);
        try {
            if (Build.VERSION.SDK_INT >= 31) { AudioDeviceInfo d = am.getCommunicationDevice(); return d == null ? "" : tipo(d.getType()); }
            return am.isSpeakerphoneOn() ? "alto" : am.isBluetoothScoOn() ? "bluetooth" : "alto".equals(saida) || "bluetooth".equals(saida) ? "fone" : saida;
        } catch (Exception e) { return ""; }
    }
    private void porSaida() {
        // Em espera, o som é da ligação do chip: mexer no alto-falante aqui mudaria a ligação dela.
        if (espera) return;
        AudioManager am = ctx.getSystemService(AudioManager.class);
        if (am == null) return;
        saida = SaidaDoSom.vale(saida, cam, saidas());
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                for (AudioDeviceInfo d : am.getAvailableCommunicationDevices()) if (saida.equals(tipo(d.getType()))) { am.setCommunicationDevice(d); break; }
                return;
            }
            // Android 11 ou mais antigo: Bluetooth pelo SCO; fone com fio o sistema já usa sozinho.
            if ("bluetooth".equals(saida)) { am.setSpeakerphoneOn(false); am.startBluetoothSco(); am.setBluetoothScoOn(true); }
            else {
                if (am.isBluetoothScoOn()) { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
                am.setSpeakerphoneOn("alto".equals(saida));
            }
        } catch (Exception e) { Log.w(TAG, "som", e); }
    }
    /** Ligação do chip atendida no meio: a nossa fica em espera e volta sozinha quando ela acaba. */
    private final Runnable olharChip = this::verChip;
    private int foraDoLugar;
    private void verChip() {
        if (terminou) return;
        AudioManager am = ctx.getSystemService(AudioManager.class);
        boolean noChip = am != null && am.getMode() == AudioManager.MODE_IN_CALL;
        if (noChip != espera) {
            emEspera(noChip);
            if (!noChip) { am.setMode(AudioManager.MODE_IN_COMMUNICATION); aplicarSom(); }
        } else if (am != null && !espera) {
            // O celular desfez o modo de ligação ou trocou a saída sozinho: volta para o que a pessoa escolheu.
            if (am.getMode() == AudioManager.MODE_NORMAL) { am.setMode(AudioManager.MODE_IN_COMMUNICATION); aplicarSom(); foraDoLugar = 0; }
            else {
                String real = saidaReal();
                foraDoLugar = real.isEmpty() || real.equals(saida) ? 0 : foraDoLugar + 1;
                if (foraDoLugar >= 3) { foraDoLugar = 0; porSaida(); }
            }
        }
        H.postDelayed(olharChip, 1000);
    }

    // ---------- qualidade ----------
    /** 0 = ainda não mediu, 1 = fraca, 2 = boa. Muda só com duas medidas seguidas iguais (não fica piscando). */
    volatile int qualidade;
    private int medidaAntes; private double perdidosAntes, recebidosAntes;
    private final Runnable medir = this::medirAgora;
    private void medirAgora() {
        if (terminou || pc == null) return;
        try {
            pc.getStats(rel -> {
                double rtt = 0, perd = 0, rec = 0;
                for (org.webrtc.RTCStats e : rel.getStatsMap().values()) {
                    Map<String, Object> m = e.getMembers();
                    if ("candidate-pair".equals(e.getType()) && Boolean.TRUE.equals(m.get("nominated")) && m.get("currentRoundTripTime") instanceof Number) rtt = Math.max(rtt, ((Number) m.get("currentRoundTripTime")).doubleValue());
                    if ("inbound-rtp".equals(e.getType())) { perd += num(m.get("packetsLost")); rec += num(m.get("packetsReceived")); }
                }
                final double r = rtt, p = perd, q = rec;
                H.post(() -> {
                    if (terminou) return;
                    double dp = Math.max(0, p - perdidosAntes), dr = Math.max(0, q - recebidosAntes);
                    perdidosAntes = p; recebidosAntes = q;
                    int agora = r > 0.6 || dp + dr > 30 && dp / (dp + dr) > 0.08 ? 1 : 2;
                    if (agora == medidaAntes && agora != qualidade) { qualidade = agora; avisar(); }
                    medidaAntes = agora;
                });
            });
        } catch (Exception ignored) {}
        H.postDelayed(medir, 3000);
    }
    private static double num(Object o) { return o instanceof Number ? ((Number) o).doubleValue() : 0; }

    private void vibrarConectou() {
        try {
            android.os.Vibrator v = ctx.getSystemService(android.os.Vibrator.class);
            if (v != null) v.vibrate(android.os.VibrationEffect.createOneShot(45, android.os.VibrationEffect.DEFAULT_AMPLITUDE));
        } catch (Exception ignored) {}
    }
    /** Um toque curto no fim (ocupado = o sinal de ocupado): a pessoa com o celular no ouvido sabe que acabou. */
    private void somDoFim(String status) {
        try {
            final ToneGenerator t = new ToneGenerator(AudioManager.STREAM_VOICE_CALL, 60);
            boolean ocup = "ocupada".equals(status);
            t.startTone(ocup ? ToneGenerator.TONE_SUP_BUSY : ToneGenerator.TONE_PROP_PROMPT, ocup ? 1400 : 220);
            H.postDelayed(() -> { try { t.release(); } catch (Exception ignored) {} }, 1600);
        } catch (Exception ignored) {}
    }
    /** Pelo telefone e sem câmera: a tela apaga encostada no rosto. */
    private void proximidade() {
        boolean ligar = !terminou && fase == Fase.CONECTADA && "fone".equals(saida) && !cam;
        try {
            if (ligar && proximidade == null) {
                PowerManager pm = ctx.getSystemService(PowerManager.class);
                if (pm != null && pm.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) {
                    proximidade = pm.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "hf:ligacao");
                    proximidade.acquire(4 * 3600 * 1000L);
                }
            } else if (!ligar && proximidade != null) { if (proximidade.isHeld()) proximidade.release(); proximidade = null; }
        } catch (Exception ignored) {}
    }
    private void tocarChamando(boolean sim) {
        if (sim == tocandoChamando || chamando == null) return;
        tocandoChamando = sim;
        chamando.tocar(sim); // parou de chamar: continua mudo até a conversa começar (soltarSom)
    }
    private boolean tocandoChamando;
    /** A conversa já tem o som dela segurando a saída. */
    private final Runnable soltarSom = () -> { if (chamando != null) { chamando.parar(); chamando = null; } tocandoChamando = false; };

    // ---------- aviso para a outra pessoa (função "ligacao") ----------
    private void avisarFuncao() {
        FirebaseUser u = FirebaseAuth.getInstance().getCurrentUser();
        if (u == null) return;
        u.getIdToken(false).addOnSuccessListener(r -> new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(FUNCAO).openConnection();
                c.setRequestMethod("POST"); c.setDoOutput(true); c.setConnectTimeout(8000); c.setReadTimeout(70000);
                c.setRequestProperty("Content-Type", "application/json");
                c.setRequestProperty("Authorization", "Bearer " + r.getToken());
                String prova = AppCheckNativo.prova(); // com o App Check "Exigir", a função recusa sem ela
                if (!prova.isEmpty()) c.setRequestProperty("X-Firebase-AppCheck", prova);
                byte[] corpo = ("{\"data\":{\"acao\":\"avisar\",\"id\":\"" + id + "\"}}").getBytes(StandardCharsets.UTF_8);
                try (OutputStream o = c.getOutputStream()) { o.write(corpo); }
                c.getResponseCode();
            } catch (Exception ignored) { // o gatilho do banco avisa de reserva
            } finally { if (c != null) c.disconnect(); }
        }).start());
    }

    // ---------- fim ----------
    /** Encerrar pela tela ou pela notificação. */
    void encerrar() { acabar(fase == Fase.CONECTADA || fase == Fase.RECONECTANDO ? "encerrada" : quemLiga ? "cancelada" : aceitei ? "encerrada" : "recusada", true); }
    /** Quem recebe já mandou o "aceita" (antes disso, desligar = recusar). */
    private volatile boolean aceitei;

    private void acabarDepois(String status) { tocarChamando(false); avisar(); H.postDelayed(() -> acabar(status, false), 1600); }

    private void acabar(String status, boolean gravar) {
        if (terminou) return;
        terminou = true; fase = Fase.FIM;
        long duracao = inicio > 0 ? Math.round((System.currentTimeMillis() - inicio) / 1000.0) : 0;
        if (gravar && ref != null && !"erro".equals(status) && !"terminou".equals(status)) {
            enviarCanal("{\"t\":\"fim\"}");
            ref.update(mapa("status", "cruzada".equals(status) ? "encerrada" : status, "fimEm", FieldValue.serverTimestamp(), "encerradaPor", eu));
        }
        tocarChamando(false);
        fim = status; duracaoFim = duracao;
        if (inicio > 0 || "ocupada".equals(status)) somDoFim(status);
        if (escutaDoc != null) escutaDoc.remove();
        if (escutaCand != null) escutaCand.remove();
        try { if (camera != null) { camera.stopCapture(); camera.dispose(); } } catch (Exception ignored) {}
        try { if (texturas != null) texturas.dispose(); } catch (Exception ignored) {}
        try { if (canal != null) { canal.unregisterObserver(); canal.close(); } } catch (Exception ignored) {}
        try { if (pc != null) pc.close(); } catch (Exception ignored) {}
        try { if (fonteVideo != null) fonteVideo.dispose(); if (fonteAudio != null) fonteAudio.dispose(); } catch (Exception ignored) {}
        pc = null; canal = null; camera = null; transVideo = null;
        audioLigacao(false); proximidade();
        LigacaoServico.desligar(ctx);
        if (!"erro".equals(status) || quemLiga) Chamadas.resolvida(ctx, id);
        avisar();
        if (atual == this) atual = null;
        Fim f = aoFim; aoFim = null;
        if (f != null) f.acabou(id, "erro".equals(status) ? "erro" : status, duracao);
        if (cruzada != null && !temRemota) {
            final Map<String, String> d = cruzada; cruzada = null;
            FirebaseFirestore.getInstance().collection("chamadas").document(String.valueOf(d.get("chamada"))).get().addOnSuccessListener(s -> {
                if (s.exists() && "chamando".equals(s.getString("status")) && !ocupado()) tocarOutra(ctx, d);
            });
        }
        // Reserva: o motor do celular falhou ao atender (antes de gravar "aceita") e a ligação ainda toca — o site atende
        // (ligacao.html), como antes das ligações nativas. A pessoa não perde a ligação.
        if (!quemLiga && "erro".equals(status) && !gravar) {
            Intent i = MainActivity.abrirPagina(ctx, Notificador.urlAtender(id, conv)).setAction("hf.ATENDER_SITE." + id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(MainActivity.EXTRA_CHAMADA, id);
            try { ctx.startActivity(i); } catch (Exception ignored) {}
        }
    }
    boolean terminou() { return terminou; }
    /** Como acabou, para a tela: "perdida", "recusada", "ocupada", "encerrada"... */
    volatile String fim = "";
    volatile long duracaoFim;
    /** Quem liguei não atendeu: a tela oferece ligar de novo ou mandar mensagem. */
    boolean semResposta() { return terminou && quemLiga && inicio == 0 && ("perdida".equals(fim) || "recusada".equals(fim) || "ocupada".equals(fim)); }

    // ---------- ouvintes ----------
    void ouvir(Ouvinte o) { ouvintes.add(o); }
    void largar(Ouvinte o) { ouvintes.remove(o); }
    private void avisar() { H.post(() -> { for (Ouvinte o : ouvintes) o.mudou(); }); }

    // ---------- auxiliares ----------
    static Map<String, Object> mapa(Object... kv) {
        Map<String, Object> m = new HashMap<>();
        for (int i = 0; i + 1 < kv.length; i += 2) m.put(String.valueOf(kv[i]), kv[i + 1]);
        return m;
    }
    private static Map<String, Object> sdp(SessionDescription local, SessionDescription reserva) {
        SessionDescription s = local != null && local.description != null && local.description.length() <= 30000 ? local : reserva;
        return mapa("type", s.type.canonicalForm(), "sdp", s.description);
    }
    /**
     * Respostas do WebRTC. Elas chegam numa linha de trabalho dele: aqui passam sempre para a linha principal e só valem se a
     * ligação ainda existe. Antes, desligar no mesmo instante em que a oferta ficava pronta fechava o app (a conexão já era
     * null) e uma falha ali fechava a conexão por dentro da própria linha dela (podia travar).
     */
    private class Sdp implements SdpObserver {
        void criou(SessionDescription s) {}
        void definiu() {}
        void naoCriou(String e) {}
        void naoDefiniu(String e) {}
        private void naPrincipal(Runnable r) { H.post(() -> { if (terminou || pc == null) return; try { r.run(); } catch (Exception e) { Log.w(TAG, "sdp", e); } }); }
        @Override public final void onCreateSuccess(SessionDescription s) { naPrincipal(() -> criou(s)); }
        @Override public final void onSetSuccess() { naPrincipal(this::definiu); }
        @Override public final void onCreateFailure(String e) { Log.w(TAG, "sdp " + e); naPrincipal(() -> naoCriou(e)); }
        @Override public final void onSetFailure(String e) { Log.w(TAG, "sdp " + e); naPrincipal(() -> naoDefiniu(e)); }
    }
}
