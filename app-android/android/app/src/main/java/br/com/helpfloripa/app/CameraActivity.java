package br.com.helpfloripa.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Size;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.OrientationEventListener;
import android.view.ScaleGestureDetector;
import android.view.Surface;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.VideoView;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.camera.core.AspectRatio;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraEffect;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.FocusMeteringAction;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.Preview;
import androidx.camera.core.UseCaseGroup;
import androidx.camera.core.ZoomState;
import androidx.camera.core.resolutionselector.AspectRatioStrategy;
import androidx.camera.core.resolutionselector.ResolutionSelector;
import androidx.camera.core.resolutionselector.ResolutionStrategy;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.video.FallbackStrategy;
import androidx.camera.video.FileOutputOptions;
import androidx.camera.video.PendingRecording;
import androidx.camera.video.Quality;
import androidx.camera.video.QualitySelector;
import androidx.camera.video.Recorder;
import androidx.camera.video.Recording;
import androidx.camera.video.VideoCapture;
import androidx.camera.video.VideoRecordEvent;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.exifinterface.media.ExifInterface;
import com.google.common.util.concurrent.ListenableFuture;
import java.io.File;
import java.util.ArrayList;
import java.util.UUID;

/**
 * Câmera do Help Floripa (23/12/2026, pedido do dono: "como no WhatsApp ou Instagram"): foto num toque, vídeo segurando o
 * botão (ou na aba Vídeo), virar, flash, zoom, foco no toque (arrastar para cima ou para baixo muda a luz) e prévia.
 * 2ª versão (mesmo dia, "assim tá feio"): a imagem vai de ponta a ponta com os botões por cima, grade, formato 9:16 ou 3:4 e os
 * filtros do Flash ao vivo (Filtro/FiltroAoVivo; deslizar para o lado troca). A foto sai sem filtro da câmera e ele é posto no
 * fim, então dá para trocar na prévia. No vídeo ele já é gravado junto. O que aparece é o que sai: o corte é o da foto.
 * A foto fica só na pasta do app (cache "escolhidas"; sai depois de 1 dia ou ao sair da conta), nunca na galeria.
 * Câmera que não abre: resultado PELO_SISTEMA e o app usa a câmera do celular, como antes.
 */
public class CameraActivity extends ComponentActivity {
    static final String TIPO = "tipo", FRENTE = "frente", GALERIA = "galeria", MB = "mb";
    static final int PELA_GALERIA = 4;
    private static final int PEDE_CAMERA = 81, PEDE_MIC = 82;
    private static final long MAX_MS = 5 * 60000L; private long maxBytes = 195L << 20; // o site aceita vídeos até 200 MB (no chat, 50)

    private String criar; private Criar.Barra barra; private View atalhos; // começo de publicação/flash (Criar.java); null = campo de arquivo comum
    private int temporizador = 0, faltam = 0; private TextView contagem; private ImageButton bTempo;
    private boolean podeFoto, podeVideo, frente, modoVideo, gravandoToque, tirando, pediuMic, esperandoSoltar;
    private int flash = ImageCapture.FLASH_MODE_OFF;
    private ProcessCameraProvider provedor; private Camera camera; private ImageCapture foto; private VideoCapture<Recorder> video; private Recording gravacao;
    private FrameLayout raiz, cena, palco, topo, pe; private PreviewView tela; private LinearLayout avisoBox; private TextView relogio, dica, abaFoto, abaVideo; private ImageButton bFlash, bVirar, bGaleria, bFechar; private Disparo disparo; private LinearLayout abas, lado, base, zooms; private View clarao, linhas;
    private int filtro = 0, recTopo = 0, recBase = 0; private boolean emPe, semAoVivo; private FiltroAoVivo aoVivo; private Bitmap amostra; private Fita fita; private TextView nomeFiltro, bFormato; private ImageButton bFiltros, bGrade;
    private final java.util.concurrent.ExecutorService fila = java.util.concurrent.Executors.newSingleThreadExecutor(); private long focoAte = 0; private View anel; private int vezPrevia = 0;
    private FrameLayout previa; private File arquivo; private boolean arquivoVideo; private OrientationEventListener giro;
    private final Handler h = new Handler(Looper.getMainLooper()); private long comecou;

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        int t = getIntent().getIntExtra(TIPO, EscolhaMidia.FOTOS);
        podeFoto = (t & EscolhaMidia.FOTOS) != 0; podeVideo = (t & EscolhaMidia.VIDEOS) != 0; frente = getIntent().getBooleanExtra(FRENTE, false);
        // Em ligação o microfone (e às vezes a câmera) está com ela: só foto.
        if (LigacaoServico.ligado() && podeFoto) podeVideo = false;
        modoVideo = !podeFoto;
        int mb = getIntent().getIntExtra(MB, 0); if (mb > 0) maxBytes = Math.min(195L, mb) << 20;
        criar = getIntent().getStringExtra(Criar.MODO); if (criar != null && salvo != null && salvo.getString("criar") != null) criar = salvo.getString("criar");
        emPe = !Criar.DIARIO.equals(criar); // no Diário a foto aparece no máximo 4:5: em pé demais cortaria
        desenhar();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) { @Override public void handleOnBackPressed() { if (previa != null) tirarOutra(); else if (faltam > 0) pararContagem(); else if (gravacao != null) parar(); else if (fita.getVisibility() == View.VISIBLE) abrirFiltros(false); else sair(RESULT_CANCELED); } });
        giro = new OrientationEventListener(this) { @Override public void onOrientationChanged(int g) {
            if (g == ORIENTATION_UNKNOWN || gravacao != null) return;
            int r = g >= 315 || g < 45 ? Surface.ROTATION_0 : g < 135 ? Surface.ROTATION_270 : g < 225 ? Surface.ROTATION_180 : Surface.ROTATION_90;
            if (foto != null) foto.setTargetRotation(r); if (video != null) video.setTargetRotation(r);
        } };
        if (tem(Manifest.permission.CAMERA)) abrir(); else if (salvo == null) requestPermissions(new String[] { Manifest.permission.CAMERA }, PEDE_CAMERA); else semPermissao();
    }
    @Override protected void onStart() { super.onStart(); if (giro.canDetectOrientation()) giro.enable(); if (provedor == null && avisoBox.getVisibility() == View.VISIBLE && tem(Manifest.permission.CAMERA)) abrir(); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putString("criar", criar); }
    @Override protected void onStop() { giro.disable(); pararContagem(); if (gravacao != null) parar(); super.onStop(); }
    @Override protected void onDestroy() { h.removeCallbacksAndMessages(null); if (gravacao != null) { gravacao.stop(); gravacao = null; } if (isFinishing() && !entregue) apagar(arquivo); if (aoVivo != null) aoVivo.soltar(); fila.shutdown(); super.onDestroy(); }
    private boolean entregue = false;

    private boolean tem(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    @Override
    public void onRequestPermissionsResult(int cod, String[] p, int[] r) {
        super.onRequestPermissionsResult(cod, p, r);
        if (cod == PEDE_CAMERA) { if (tem(Manifest.permission.CAMERA)) abrir(); else semPermissao(); }
        else if (cod == PEDE_MIC) { if (!tem(Manifest.permission.RECORD_AUDIO)) avisar("Sem o microfone, o vídeo sai sem som."); }
    }
    private void sair(int cod) { if (criar != null) setResult(cod, Criar.resposta(criar)); else setResult(cod); finish(); if (cod == RESULT_CANCELED && Criar.FLASH.equals(criar)) overridePendingTransition(R.anim.flash_volta, R.anim.flash_sai); }
    private void trocarModo(String m) {
        if (gravacao != null || tirando) return;
        pararContagem();
        if (!Criar.comFoto(m)) { criar = m; sair(Criar.SEM_MIDIA); return; }
        criar = m; if (barra != null) barra.pintar(m); emPe = !Criar.DIARIO.equals(m); arrumar(); ligar();
    }
    private void avisar(String t) { Toast.makeText(this, t, Toast.LENGTH_SHORT).show(); }

    // ---------- câmera ----------
    private void abrir() {
        avisoBox.setVisibility(View.GONE);
        final ListenableFuture<ProcessCameraProvider> f;
        try { f = ProcessCameraProvider.getInstance(this); } catch (RuntimeException e) { sair(GaleriaActivity.PELO_SISTEMA); return; }
        f.addListener(() -> { if (isFinishing() || isDestroyed()) return; try { provedor = f.get(); ligar(); } catch (Exception e) { sair(GaleriaActivity.PELO_SISTEMA); } }, ContextCompat.getMainExecutor(this));
    }
    private void ligar() {
        if (provedor == null) return;
        try {
            boolean temFrente = provedor.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA), temTras = provedor.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA);
            if (!temFrente && !temTras) { sair(GaleriaActivity.PELO_SISTEMA); return; }
            if (frente && !temFrente) frente = false; if (!frente && !temTras) frente = true;
            bVirar.setVisibility(temFrente && temTras ? View.VISIBLE : View.INVISIBLE);
            CameraSelector qual = frente ? CameraSelector.DEFAULT_FRONT_CAMERA : CameraSelector.DEFAULT_BACK_CAMERA;
            AspectRatioStrategy forma = inteira() ? AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY : AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY;
            ResolutionSelector r43 = new ResolutionSelector.Builder().setAspectRatioStrategy(forma).build();
            Preview p = new Preview.Builder().setResolutionSelector(r43).build(); p.setSurfaceProvider(tela.getSurfaceProvider());
            // Até 12 MP: sobra qualidade e a página abre sem engasgar (celulares de 50/108 MP).
            foto = new ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).setFlashMode(flash).setJpegQuality(92)
                .setResolutionSelector(new ResolutionSelector.Builder().setAspectRatioStrategy(forma).setResolutionStrategy(new ResolutionStrategy(inteira() ? new Size(3840, 2160) : new Size(4000, 3000), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)).build()).build();
            Recorder rec = new Recorder.Builder().setAspectRatio(AspectRatio.RATIO_16_9).setQualitySelector(QualitySelector.from(Quality.HD, FallbackStrategy.lowerQualityOrHigherThan(Quality.HD))).setTargetVideoEncodingBitRate(3_500_000).build(); // ~25 MB por minuto: sobe rápido no 4G
            video = podeVideo ? VideoCapture.withOutput(rec) : null;
            provedor.unbindAll();
            // Nem todo celular aguenta prévia + foto + vídeo juntos: aí vale só o modo de agora.
            if (podeVideo && podeFoto) { try { camera = prender(qual, p, foto, video); } catch (IllegalArgumentException e) { provedor.unbindAll(); if (modoVideo) foto = null; else video = null; camera = prender(qual, p, foto, video); } }
            else { if (podeVideo) foto = null; camera = prender(qual, p, foto, video); }
            camera.getCameraInfo().getZoomState().removeObservers(this); camera.getCameraInfo().getZoomState().observe(this, this::pintarZoom);
            pintar();
            camera.getCameraInfo().getCameraState().removeObservers(this);
            camera.getCameraInfo().getCameraState().observe(this, s -> {
                if (s.getError() == null || previa != null) return;
                int c = s.getError().getCode();
                if (c == androidx.camera.core.CameraState.ERROR_CAMERA_IN_USE || c == androidx.camera.core.CameraState.ERROR_MAX_CAMERAS_IN_USE) avisar("A câmera está em uso por outro app.");
                else if (c == androidx.camera.core.CameraState.ERROR_CAMERA_FATAL_ERROR || c == androidx.camera.core.CameraState.ERROR_CAMERA_DISABLED) avisar("A câmera não abriu. Feche os outros apps e tente de novo.");
            });
        } catch (Exception e) { sair(GaleriaActivity.PELO_SISTEMA); }
    }
    private Camera prender(CameraSelector qual, Preview p, ImageCapture f, VideoCapture<Recorder> v) {
        UseCaseGroup.Builder g = new UseCaseGroup.Builder().addUseCase(p); if (f != null) g.addUseCase(f); if (v != null) g.addUseCase(v);
        // Os filtros só entram no caminho da imagem depois que a pessoa abre: quem não usa fica com a câmera de sempre.
        if (aoVivo != null) g.addEffect(new FiltroAoVivo.Efeito(v != null ? CameraEffect.PREVIEW | CameraEffect.VIDEO_CAPTURE : CameraEffect.PREVIEW, aoVivo));
        return provedor.bindToLifecycle(this, qual, g.build());
    }

    // ---------- filtros ----------
    private void abrirFiltros(boolean abre) {
        if (abre) { prepararFiltros(); fita.setVisibility(View.VISIBLE); fita.pintar(filtro); } else fita.setVisibility(View.GONE);
        pintar();
    }
    /** Guarda uma amostra sem filtro para as bolinhas e liga o filtro ao vivo. */
    private void prepararFiltros() {
        if (amostra == null && filtro == 0 && camera != null) { try { Bitmap b = tela.getBitmap(); if (b != null) { amostra = quadradinho(b); fita.amostras(amostra); } } catch (RuntimeException ignored) {} }
        if (aoVivo == null && !semAoVivo && gravacao == null && camera != null) {
            aoVivo = new FiltroAoVivo(() -> h.post(this::semFiltroAoVivo)); aoVivo.filtro = Filtro.TODOS[filtro]; ligar();
        }
    }
    private void semFiltroAoVivo() {
        if (isDestroyed() || aoVivo == null) return;
        semAoVivo = true; FiltroAoVivo a = aoVivo; aoVivo = null; if (gravacao != null) gravacao.stop(); if (previa == null) ligar(); a.soltar();
        avisar(podeFoto ? "Neste celular o filtro entra depois de tirar a foto." : "Os filtros não funcionam neste celular.");
    }
    private void escolherFiltro(int i) {
        if (gravacao != null && aoVivo == null) return; // sem o caminho dos filtros, não dá para ligar no meio do vídeo
        prepararFiltros(); filtro = i; if (aoVivo != null) aoVivo.filtro = Filtro.TODOS[i]; fita.pintar(i); pintar();
        nomeFiltro.setText(Filtro.TODOS[i].nome); nomeFiltro.animate().cancel(); nomeFiltro.setAlpha(1); nomeFiltro.animate().alpha(0).setStartDelay(700).setDuration(300);
    }
    private Bitmap quadradinho(Bitmap b) { int l = Math.min(b.getWidth(), b.getHeight()), t = dp(56); Matrix m = new Matrix(); m.setScale(t / (float) l, t / (float) l); return Bitmap.createBitmap(b, (b.getWidth() - l) / 2, (b.getHeight() - l) / 2, l, l, m, true); }

    /** Fileira de bolinhas dos filtros: na câmera e na prévia da foto. */
    private final class Fita extends android.widget.HorizontalScrollView {
        private final LinearLayout l; private int vez = 0;
        Fita(java.util.function.IntConsumer ao) {
            super(CameraActivity.this); setHorizontalScrollBarEnabled(false); setClipToPadding(false); setPadding(dp(10), 0, dp(10), 0); l = new LinearLayout(CameraActivity.this); addView(l);
            for (int i = 0; i < Filtro.TODOS.length; i++) {
                final int k = i; LinearLayout c = new LinearLayout(CameraActivity.this); c.setOrientation(LinearLayout.VERTICAL); c.setGravity(Gravity.CENTER_HORIZONTAL); c.setPadding(dp(5), dp(4), dp(5), dp(4)); c.setOnClickListener(v -> ao.accept(k)); c.setContentDescription("Filtro " + Filtro.TODOS[i].nome);
                ImageView f = new ImageView(CameraActivity.this); f.setScaleType(ImageView.ScaleType.CENTER_CROP); f.setClipToOutline(true); f.setBackground(TelaMidia.forma(0xFF3A444A, dp(26))); FrameLayout a = new FrameLayout(CameraActivity.this); a.setPadding(dp(3), dp(3), dp(3), dp(3)); a.addView(f, new FrameLayout.LayoutParams(dp(50), dp(50))); c.addView(a);
                TextView t = TelaMidia.texto(CameraActivity.this, Filtro.TODOS[i].nome, 11.5f, TelaMidia.TEXTO, true); t.setSingleLine(); t.setGravity(Gravity.CENTER); t.setPadding(0, dp(3), 0, 0); t.setShadowLayer(dp(3), 0, 0, 0xB3000000); c.addView(t); l.addView(c, new LinearLayout.LayoutParams(dp(70), -2));
            }
        }
        private ImageView foto(int i) { return (ImageView) ((FrameLayout) ((LinearLayout) l.getChildAt(i)).getChildAt(0)).getChildAt(0); }
        void pintar(int qual) {
            for (int i = 0; i < l.getChildCount(); i++) { LinearLayout c = (LinearLayout) l.getChildAt(i); boolean on = i == qual; c.setSelected(on); android.graphics.drawable.GradientDrawable g = TelaMidia.forma(0, dp(29)); g.setStroke(dp(2.5f), on ? 0xFFFFFFFF : 0); c.getChildAt(0).setBackground(g); c.getChildAt(1).setAlpha(on ? 1 : .75f); }
            post(() -> { View c = l.getChildAt(qual); smoothScrollTo(c.getLeft() + c.getWidth() / 2 - getWidth() / 2, 0); });
        }
        void amostras(Bitmap b) {
            final int n = ++vez;
            for (int i = 0; i < Filtro.TODOS.length; i++) { final int k = i; if (k == 0) { foto(0).setImageBitmap(b); continue; }
                fazer(() -> { if (n != vez) return; Bitmap x = Filtro.aplicar(b, Filtro.TODOS[k]); if (x != null) h.post(() -> { if (n == vez) foto(k).setImageBitmap(x); }); }); }
        }
    }
    private void fazer(Runnable r) { try { fila.execute(r); } catch (java.util.concurrent.RejectedExecutionException ignored) {} } // a tela já fechou
    private File novo(String nome) { File d = new File(new File(getCacheDir(), EscolhaMidia.PASTA), UUID.randomUUID().toString()); d.mkdirs(); return new File(d, nome); }
    private static void apagar(File f) { if (f == null) return; File d = f.getParentFile(); f.delete(); if (d != null) d.delete(); }

    private void tirar() {
        if (tirando || previa != null || gravacao != null || foto == null || camera == null) return;
        tirando = true; disparo.setEnabled(false);
        final File f = novo("foto.jpg");
        ImageCapture.Metadata m = new ImageCapture.Metadata(); m.setReversedHorizontal(frente); // selfie como a pessoa se vê
        final boolean luzTela = frente && flash == ImageCapture.FLASH_MODE_ON; if (luzTela) claridade(true);
        foto.takePicture(new ImageCapture.OutputFileOptions.Builder(f).setMetadata(m).build(), ContextCompat.getMainExecutor(this), new ImageCapture.OnImageSavedCallback() {
            @Override public void onImageSaved(ImageCapture.OutputFileResults r) { claridade(false); tirando = false; disparo.setEnabled(true); if (isFinishing()) { apagar(f); return; } mostrar(f, false); }
            @Override public void onError(ImageCaptureException e) { claridade(false); tirando = false; disparo.setEnabled(true); apagar(f); if (!isFinishing()) avisar("A foto não saiu. Tente de novo."); }
        });
        if (!luzTela) { clarao.setAlpha(.55f); clarao.animate().alpha(0).setDuration(160); }
    }
    // Câmera da frente não tem flash: a tela inteira acende.
    private void claridade(boolean on) { clarao.setAlpha(on ? 1 : 0); WindowManager.LayoutParams a = getWindow().getAttributes(); a.screenBrightness = on ? 1f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE; getWindow().setAttributes(a); }

    private void gravar() {
        if (video == null || gravacao != null || previa != null || camera == null) return;
        if (!tem(Manifest.permission.RECORD_AUDIO) && !pediuMic) { pediuMic = true; requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, PEDE_MIC); return; }
        final File f = novo("video.mp4");
        try {
            PendingRecording p = video.getOutput().prepareRecording(this, new FileOutputOptions.Builder(f).setFileSizeLimit(maxBytes).setDurationLimitMillis(MAX_MS).build());
            if (tem(Manifest.permission.RECORD_AUDIO)) p.withAudioEnabled();
            if (!frente && flash == ImageCapture.FLASH_MODE_ON && camera.getCameraInfo().hasFlashUnit()) camera.getCameraControl().enableTorch(true);
            gravacao = p.start(ContextCompat.getMainExecutor(this), ev -> {
                if (ev instanceof VideoRecordEvent.Status) { disparo.invalidate(); relogio.setText(TelaMidia.duracao(ev.getRecordingStats().getRecordedDurationNanos() / 1000000)); }
                else if (ev instanceof VideoRecordEvent.Finalize) {
                    VideoRecordEvent.Finalize fim = (VideoRecordEvent.Finalize) ev; gravacao = null; try { camera.getCameraControl().enableTorch(false); } catch (Exception ignored) {} getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); pintar();
                    boolean limite = fim.getError() == VideoRecordEvent.Finalize.ERROR_DURATION_LIMIT_REACHED || fim.getError() == VideoRecordEvent.Finalize.ERROR_FILE_SIZE_LIMIT_REACHED;
                    long dur = fim.getRecordingStats().getRecordedDurationNanos() / 1000000;
                    boolean serve = f.length() > 0 && dur >= 500 && (!fim.hasError() || limite || fim.getError() == VideoRecordEvent.Finalize.ERROR_SOURCE_INACTIVE);
                    if (isDestroyed() || isFinishing()) { apagar(f); return; }
                    if (!serve) { apagar(f); if (dur < 500) avisar("Segure o botão para gravar."); else avisar("O vídeo não foi gravado. Tente de novo."); return; }
                    if (limite) avisar(fim.getError() == VideoRecordEvent.Finalize.ERROR_DURATION_LIMIT_REACHED ? "O vídeo chegou ao limite de 5 minutos." : "O vídeo chegou ao tamanho máximo."); mostrar(f, true);
                }
            });
            comecou = System.currentTimeMillis(); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); disparo.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); relogio.setText("0:00"); pintar();
        } catch (Exception e) { gravacao = null; apagar(f); avisar("Não deu para gravar agora."); pintar(); }
    }
    private void parar() { gravandoToque = false; if (gravacao != null) { Recording g = gravacao; long falta = 600 - (System.currentTimeMillis() - comecou); if (falta > 0) h.postDelayed(g::stop, falta); else g.stop(); } }

    // ---------- prévia ----------
    private void mostrar(File f, boolean ehVideo) {
        if (Criar.FLASH.equals(criar)) { direto(f, ehVideo); return; }
        arquivo = f; arquivoVideo = ehVideo; final int n = ++vezPrevia;
        previa = new FrameLayout(this); previa.setBackgroundColor(TelaMidia.FUNDO); previa.setClickable(true);
        FrameLayout quadro = new FrameLayout(this); quadro.setBackground(TelaMidia.forma(TelaMidia.PAINEL, dp(18))); quadro.setClipToOutline(true); previa.addView(quadro, new FrameLayout.LayoutParams((FrameLayout.LayoutParams) palco.getLayoutParams()));
        Fita opcoes = null;
        if (ehVideo) { VideoView v = new VideoView(this); v.setVideoURI(Uri.fromFile(f)); v.setOnPreparedListener(m -> { m.setLooping(true); v.start(); }); v.setOnErrorListener((m, a, b) -> true); quadro.setOnClickListener(x -> { if (v.isPlaying()) v.pause(); else v.start(); }); quadro.addView(v, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER)); }
        else {
            ImageView i = new ImageView(this); i.setScaleType(ImageView.ScaleType.FIT_CENTER); i.setContentDescription("Foto tirada"); quadro.addView(i, new FrameLayout.LayoutParams(-1, -1));
            final Bitmap[] original = { null }; final java.util.function.IntConsumer mostra = k -> fazer(() -> { Bitmap o = original[0]; if (o == null || n != vezPrevia || k != filtro) return; Bitmap x = k == 0 ? o : Filtro.aplicar(o, Filtro.TODOS[k]); h.post(() -> { if (previa != null && n == vezPrevia && k == filtro) i.setImageBitmap(x == null ? o : x); }); });
            final Fita t = opcoes = new Fita(k -> { filtro = k; if (aoVivo != null) aoVivo.filtro = Filtro.TODOS[k]; ((Fita) previa.getTag()).pintar(k); fita.pintar(k); mostra.accept(k); }); previa.setTag(t);
            fazer(() -> { Bitmap b = ler(f, 1600); if (b == null) return; original[0] = b; Bitmap q = quadradinho(b); h.post(() -> { if (previa != null && n == vezPrevia) t.amostras(q); }); }); mostra.accept(filtro); t.pintar(filtro);
        }
        LinearLayout baixo = new LinearLayout(this); baixo.setOrientation(LinearLayout.VERTICAL); baixo.setPadding(0, dp(36), 0, recBase + dp(14)); baixo.setBackground(sombra(false));
        if (opcoes != null) baixo.addView(opcoes, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout bts = new LinearLayout(this); bts.setPadding(dp(16), dp(12), dp(16), 0); baixo.addView(bts);
        TextView outra = TelaMidia.botaoTexto(this, ehVideo ? "Gravar outro" : "Tirar outra", false, v -> tirarOutra()); outra.setBackground(TelaMidia.toque(TelaMidia.forma(0xCC20282C, dp(25)), dp(25))); bts.addView(outra, new LinearLayout.LayoutParams(0, dp(50), 1));
        bts.addView(new View(this), new LinearLayout.LayoutParams(dp(12), 1));
        bts.addView(TelaMidia.botaoTexto(this, criar != null ? "Avançar" : ehVideo ? "Usar vídeo" : "Usar foto", true, v -> { v.setEnabled(false); outra.setEnabled(false); terminar(n); }), new LinearLayout.LayoutParams(0, dp(50), 1));
        previa.addView(baixo, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM)); raiz.addView(previa, new FrameLayout.LayoutParams(-1, -1)); cena.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        try { provedor.unbindAll(); } catch (Exception ignored) {} // desliga a câmera enquanto a pessoa olha
    }
    /** Flash: tirou, já vai para o editor (26/12/2026, como nos stories). Os filtros também estão lá, e o X de lá volta para cá. */
    private void direto(File f, boolean ehVideo) {
        arquivo = f; arquivoVideo = ehVideo; final int n = ++vezPrevia; final EsperaFlash e = new EsperaFlash(this, null, 1); previa = e;
        FrameLayout.LayoutParams l = new FrameLayout.LayoutParams(-1, -1); l.topMargin = recTopo; l.bottomMargin = recBase; // o editor fica entre as barras do Android
        cena.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        fazer(() -> {
            Bitmap b = ehVideo ? EsperaFlash.ler(this, Uri.fromFile(f), true, 1600) : ler(f, 1600), x = b != null && !ehVideo && filtro != 0 ? Filtro.aplicar(b, Filtro.TODOS[filtro]) : null; final Bitmap pronta = x != null ? x : b;
            h.post(() -> { if (previa != e || n != vezPrevia || isFinishing()) return; e.foto(pronta); raiz.addView(e, l); EsperaFlash.guardar(pronta, ehVideo, 1); try { provedor.unbindAll(); } catch (Exception ignored) {} terminar(n); });
        });
    }
    /** Põe o filtro escolhido na foto de verdade e entrega. */
    private void terminar(int n) {
        if (arquivoVideo || filtro == 0) { entregar(); return; }
        final File f = arquivo; final Filtro qual = Filtro.TODOS[filtro];
        fazer(() -> {
            boolean foi = false;
            Bitmap b = ler(f, 2560), x = null;
            try { if (b != null && Math.max(b.getWidth(), b.getHeight()) > 2560) { float k = 2560f / Math.max(b.getWidth(), b.getHeight()); b = Bitmap.createScaledBitmap(b, Math.round(b.getWidth() * k), Math.round(b.getHeight() * k), true); } if (b != null) x = Filtro.aplicar(b, qual); } catch (OutOfMemoryError ignored) {}
            if (x != null) { File novo = new File(f.getParentFile(), "f.tmp"); try (java.io.FileOutputStream o = new java.io.FileOutputStream(novo)) { foi = x.compress(Bitmap.CompressFormat.JPEG, 92, o); } catch (java.io.IOException ignored) {} foi = foi && novo.renameTo(f); if (!foi) novo.delete(); }
            final boolean certo = foi; h.post(() -> { if (previa == null || n != vezPrevia || isFinishing()) return; if (!certo) avisar("O filtro não funcionou: foi a foto original."); entregar(); });
        });
    }
    private void tirarOutra() { if (previa == null) return; raiz.removeView(previa); previa = null; vezPrevia++; cena.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO); apagar(arquivo); arquivo = null; ligar(); }
    private void entregar() {
        try {
            Uri u = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", arquivo);
            ArrayList<Uri> l = new ArrayList<>(); l.add(u); entregue = true;
            setResult(RESULT_OK, (criar != null ? Criar.resposta(criar) : new Intent()).putParcelableArrayListExtra(GaleriaActivity.URIS, l)); finish(); if (Criar.FLASH.equals(criar)) overridePendingTransition(0, 0);
        } catch (Exception e) { avisar("Não deu para usar agora. Tente de novo."); tirarOutra(); }
    }
    private Bitmap ler(File f, int lado) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), o);
            o.inSampleSize = 1; while (Math.max(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= lado) o.inSampleSize *= 2; o.inJustDecodeBounds = false;
            Bitmap b = BitmapFactory.decodeFile(f.getPath(), o); if (b == null) return null;
            ExifInterface x = new ExifInterface(f); int g = x.getRotationDegrees(); boolean e = x.isFlipped(); if (g == 0 && !e) return b;
            Matrix m = new Matrix(); if (e) m.postScale(-1, 1); m.postRotate(g); return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        } catch (Exception | OutOfMemoryError e) { return null; }
    }

    // ---------- desenho ----------
    private int dp(float v) { return TelaMidia.dp(this, v); }
    private android.graphics.drawable.Drawable sombra(boolean cima) { return new android.graphics.drawable.GradientDrawable(cima ? android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM : android.graphics.drawable.GradientDrawable.Orientation.BOTTOM_TOP, new int[] { 0x99000000, 0x4D000000, 0 }); }
    /** Botão redondo por cima da imagem. */
    private ImageButton redondo(android.graphics.drawable.Drawable i, String rotulo, View.OnClickListener ao) { ImageButton b = TelaMidia.botao(this, TelaMidia.FECHAR, rotulo, ao); b.setImageDrawable(i); b.setBackground(TelaMidia.toque(TelaMidia.forma(0x59000000, dp(22)), dp(22))); int e = dp(10); b.setPadding(e, e, e, e); return b; }
    private android.graphics.drawable.Drawable ic(String c) { return TelaMidia.icone(c, TelaMidia.TEXTO, false); }
    private void aoLado(View v) { LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(dp(44), dp(44)); l.bottomMargin = dp(10); lado.addView(v, l); }
    private void desenhar() {
        raiz = new FrameLayout(this); cena = new FrameLayout(this); raiz.addView(cena, new FrameLayout.LayoutParams(-1, -1));
        palco = new FrameLayout(this); palco.setBackground(TelaMidia.forma(TelaMidia.PAINEL, dp(18))); palco.setClipToOutline(true); cena.addView(palco, new FrameLayout.LayoutParams(-1, -1));
        tela = new PreviewView(this); tela.setImplementationMode(PreviewView.ImplementationMode.PERFORMANCE); tela.setScaleType(PreviewView.ScaleType.FILL_CENTER); palco.addView(tela, new FrameLayout.LayoutParams(-1, -1));
        linhas = new View(this) { final android.graphics.Paint p = new android.graphics.Paint(); @Override protected void onDraw(android.graphics.Canvas c) { p.setColor(0x73FFFFFF); p.setStrokeWidth(dp(1)); for (int i = 1; i < 3; i++) { float x = getWidth() * i / 3f, y = getHeight() * i / 3f; c.drawLine(x, 0, x, getHeight(), p); c.drawLine(0, y, getWidth(), y, p); } } }; linhas.setVisibility(View.GONE); palco.addView(linhas, new FrameLayout.LayoutParams(-1, -1));
        View s1 = new View(this), s2 = new View(this); s1.setBackground(sombra(true)); s2.setBackground(sombra(false)); palco.addView(s1, new FrameLayout.LayoutParams(-1, dp(110), Gravity.TOP)); palco.addView(s2, new FrameLayout.LayoutParams(-1, dp(190), Gravity.BOTTOM));
        clarao = new View(this); clarao.setBackgroundColor(0xFFFFFFFF); clarao.setAlpha(0); palco.addView(clarao, new FrameLayout.LayoutParams(-1, -1));
        contagem = TelaMidia.texto(this, "", 96, TelaMidia.TEXTO, true); contagem.setShadowLayer(dp(8), 0, 0, 0x99000000); contagem.setVisibility(View.GONE); contagem.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE); palco.addView(contagem, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        nomeFiltro = TelaMidia.texto(this, "", 26, TelaMidia.TEXTO, true); nomeFiltro.setShadowLayer(dp(6), 0, 0, 0x99000000); nomeFiltro.setAlpha(0); palco.addView(nomeFiltro, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        avisoBox = new LinearLayout(this); avisoBox.setOrientation(LinearLayout.VERTICAL); avisoBox.setGravity(Gravity.CENTER); avisoBox.setPadding(dp(28), 0, dp(28), 0); avisoBox.setBackgroundColor(TelaMidia.PAINEL); avisoBox.setVisibility(View.GONE);
        TextView av = TelaMidia.texto(this, "Para usar a câmera aqui, libere a permissão de câmera do Help Floripa.", 16, TelaMidia.TEXTO, false); av.setGravity(Gravity.CENTER); avisoBox.addView(av);
        TextView bAj = TelaMidia.botaoTexto(this, "Abrir as permissões", true, v -> { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); } catch (Exception e) { sair(RESULT_CANCELED); } }); LinearLayout.LayoutParams la = new LinearLayout.LayoutParams(-2, -2); la.topMargin = dp(18); avisoBox.addView(bAj, la);
        palco.addView(avisoBox, new FrameLayout.LayoutParams(-1, -1)); gestos();

        topo = new FrameLayout(this); cena.addView(topo, new FrameLayout.LayoutParams(-1, dp(44)));
        bFechar = redondo(ic(TelaMidia.FECHAR), "Fechar a câmera", v -> { if (gravacao != null) parar(); else sair(RESULT_CANCELED); }); topo.addView(bFechar, new FrameLayout.LayoutParams(dp(44), dp(44), Gravity.START));
        relogio = TelaMidia.texto(this, "0:00", 15, TelaMidia.TEXTO, true); relogio.setPadding(dp(12), dp(5), dp(12), dp(5)); relogio.setBackground(TelaMidia.forma(0xFFE5484D, dp(14))); relogio.setVisibility(View.GONE); topo.addView(relogio, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));

        lado = new LinearLayout(this); lado.setOrientation(LinearLayout.VERTICAL); cena.addView(lado, new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.END));
        aoLado(bFlash = redondo(null, "Flash", v -> { flash = flash == ImageCapture.FLASH_MODE_OFF ? ImageCapture.FLASH_MODE_AUTO : flash == ImageCapture.FLASH_MODE_AUTO ? ImageCapture.FLASH_MODE_ON : ImageCapture.FLASH_MODE_OFF; if (frente && flash == ImageCapture.FLASH_MODE_AUTO) flash = ImageCapture.FLASH_MODE_ON; pintar(); }));
        aoLado(bTempo = redondo(null, "Temporizador", v -> { if (faltam > 0) { pararContagem(); return; } temporizador = temporizador == 0 ? 3 : temporizador == 3 ? 10 : 0; pintar(); }));
        aoLado(bFiltros = redondo(ic(TelaMidia.FILTROS), "Filtros", v -> abrirFiltros(fita.getVisibility() != View.VISIBLE)));
        bFormato = TelaMidia.texto(this, "9:16", 12.5f, TelaMidia.TEXTO, true); bFormato.setGravity(Gravity.CENTER); bFormato.setBackground(TelaMidia.toque(TelaMidia.forma(0x59000000, dp(22)), dp(22))); bFormato.setOnClickListener(v -> { if (gravacao != null || tirando || faltam > 0) return; emPe = !emPe; arrumar(); pintar(); ligar(); }); aoLado(bFormato);
        aoLado(bGrade = redondo(ic(TelaMidia.GRADE), "Linhas de apoio", v -> { linhas.setVisibility(linhas.getVisibility() == View.VISIBLE ? View.GONE : View.VISIBLE); pintar(); }));

        base = new LinearLayout(this); base.setOrientation(LinearLayout.VERTICAL); base.setGravity(Gravity.CENTER_HORIZONTAL); cena.addView(base, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        dica = TelaMidia.texto(this, "", 13, TelaMidia.TEXTO, true); dica.setPadding(dp(12), dp(5), dp(12), dp(5)); dica.setBackground(TelaMidia.forma(0x59000000, dp(14))); LinearLayout.LayoutParams ld = new LinearLayout.LayoutParams(-2, -2); ld.bottomMargin = dp(8); base.addView(dica, ld);
        zooms = new LinearLayout(this); zooms.setPadding(dp(3), dp(3), dp(3), dp(3)); zooms.setBackground(TelaMidia.forma(0x59000000, dp(20))); zooms.setMinimumHeight(dp(40)); zooms.setVisibility(View.INVISIBLE); /* guarda o lugar: a dica pulava para cima quando ele chegava */ base.addView(zooms, new LinearLayout.LayoutParams(-2, -2));
        fita = new Fita(this::escolherFiltro); fita.setVisibility(View.GONE); LinearLayout.LayoutParams lf = new LinearLayout.LayoutParams(-1, -2); lf.topMargin = dp(6); base.addView(fita, lf);
        LinearLayout linha = new LinearLayout(this); linha.setGravity(Gravity.CENTER_VERTICAL); linha.setPadding(dp(26), dp(8), dp(26), dp(8));
        bGaleria = redondo(ic(TelaMidia.GALERIA), "Abrir a galeria", v -> { if (gravacao == null) { pararContagem(); sair(PELA_GALERIA); } }); if (!getIntent().getBooleanExtra(GALERIA, false)) bGaleria.setVisibility(View.INVISIBLE); else ultimaFoto();
        linha.addView(bGaleria, new LinearLayout.LayoutParams(dp(48), dp(48))); linha.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        disparo = new Disparo(); linha.addView(disparo, new LinearLayout.LayoutParams(dp(84), dp(84))); linha.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        bVirar = redondo(ic(TelaMidia.VIRAR), "Virar a câmera", v -> { if (gravacao != null || tirando) return; pararContagem(); frente = !frente; if (frente && flash == ImageCapture.FLASH_MODE_AUTO) flash = ImageCapture.FLASH_MODE_OFF; v.animate().rotationBy(180).setDuration(260); ligar(); }); bVirar.setBackground(TelaMidia.toque(TelaMidia.forma(0x59000000, dp(24)), dp(24))); linha.addView(bVirar, new LinearLayout.LayoutParams(dp(48), dp(48))); base.addView(linha, new LinearLayout.LayoutParams(-1, -2));

        pe = new FrameLayout(this); cena.addView(pe, new FrameLayout.LayoutParams(-1, dp(56), Gravity.BOTTOM));
        abas = new LinearLayout(this); abas.setGravity(Gravity.CENTER); abaFoto = aba("Foto", false); abaVideo = aba("Vídeo", true); abas.addView(abaFoto); abas.addView(abaVideo); if (!(podeFoto && podeVideo)) abas.setVisibility(View.GONE);
        if (criar == null) pe.addView(abas, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        else if (Criar.FLASH.equals(criar)) { // Flash: uma fileira só, Texto · Foto · Vídeo; os rascunhos ficam no alto
            TextView tx = TelaMidia.texto(this, "Texto", 14.5f, TelaMidia.TEXTO, true); tx.setPadding(dp(18), dp(9), dp(18), dp(9)); tx.setMinHeight(dp(40)); tx.setGravity(Gravity.CENTER); tx.setBackground(TelaMidia.toque(null, dp(20))); tx.setOnClickListener(x -> trocarModo(Criar.FLASH_TEXTO)); abas.addView(tx, 0); abas.setVisibility(View.VISIBLE);
            pe.addView(abas, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
            int ras = getIntent().getIntExtra(Criar.RASCUNHOS, 0);
            if (ras > 0) { TextView r = TelaMidia.texto(this, "Rascunhos · " + ras, 13.5f, TelaMidia.TEXTO, true); r.setGravity(Gravity.CENTER); r.setPadding(dp(14), 0, dp(14), 0); r.setBackground(TelaMidia.toque(TelaMidia.forma(0x59000000, dp(18)), dp(18))); r.setOnClickListener(x -> trocarModo(Criar.ABRIR_RASCUNHOS)); topo.addView(r, new FrameLayout.LayoutParams(-2, dp(36), Gravity.CENTER)); atalhos = r; }
        }
        else { LinearLayout.LayoutParams lb = new LinearLayout.LayoutParams(-2, -2); lb.bottomMargin = dp(6); base.addView(abas, lb); barra = new Criar.Barra(this, criar, getIntent().getIntExtra(Criar.RASCUNHOS, 0), this::trocarModo); atalhos = barra.tirarAtalhos(); pe.addView(barra, new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER)); base.addView(atalhos, 0, new LinearLayout.LayoutParams(-1, -2)); ((LinearLayout) atalhos).setPadding(0, 0, 0, dp(8)); }
        setContentView(raiz); TelaMidia.preparar(this, raiz);
        // A imagem vai por baixo das barras do Android (e do recorte da câmera da frente); os botões ficam fora delas.
        if (android.os.Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams a = getWindow().getAttributes(); a.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(a); }
        if (android.os.Build.VERSION.SDK_INT < 35) { getWindow().setStatusBarColor(0); getWindow().setNavigationBarColor(0); }
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, i) -> { androidx.core.graphics.Insets b = i.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars() | androidx.core.view.WindowInsetsCompat.Type.displayCutout()); recTopo = b.top; recBase = b.bottom; if (recTopo == 0 && recBase == 0) recuosAgora(); arrumar(); return androidx.core.view.WindowInsetsCompat.CONSUMED; });
        raiz.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> { if (r - l != or - ol || b - t != ob - ot) h.post(this::arrumar); });
        // Tudo já nasce no lugar: os recuos das barras só chegavam depois do 1º desenho e os botões apareciam em cima do relógio e do Android (vídeo do dono, 27/12/2026).
        recuosAgora(); arrumar(); raiz.getViewTreeObserver().addOnPreDrawListener(new android.view.ViewTreeObserver.OnPreDrawListener() { @Override public boolean onPreDraw() { raiz.getViewTreeObserver().removeOnPreDrawListener(this); arrumar(); return false; } });
        pintar(); h.postDelayed(escondeDica, 4000);
    }
    private void recuosAgora() {
        if (recTopo > 0 || recBase > 0) return;
        if (android.os.Build.VERSION.SDK_INT >= 30) { android.graphics.Insets b = getWindowManager().getCurrentWindowMetrics().getWindowInsets().getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout()); recTopo = b.top; recBase = b.bottom; return; }
        for (String[] x : new String[][] { { "status_bar_height", "t" }, { "navigation_bar_height", "b" } }) { int id = getResources().getIdentifier(x[0], "dimen", "android"), v = id == 0 ? 0 : getResources().getDimensionPixelSize(id); if ("t".equals(x[1])) recTopo = v; else recBase = v; }
    }
    private boolean dicaVista = false; private final Runnable escondeDica = () -> { dicaVista = true; pintar(); };
    /** Onde fica a imagem: 9:16 encostada no alto; 3:4 abaixo dos botões. O resto da altura (embaixo) é das abas. */
    static int[] medidas(int w, int h, int cima, int baixo, int abas, int botoes, boolean emPe) {
        int util = h - baixo, lw = w, lh = Math.round(w * 16 / 9f); if (lh > util) { lh = util; lw = Math.round(lh * 9 / 16f); }
        int pe = Math.max(abas, util - lh), y = 0;
        if (!emPe) { int alta = Math.round(lw * 4 / 3f); int sobe = cima + botoes; y = sobe + alta <= util - pe ? sobe : Math.max(0, Math.min(sobe, util - alta)); lh = alta; }
        return new int[] { lw, lh, (w - lw) / 2, y, pe };
    }
    private boolean inteira() { return emPe || modoVideo; } // vídeo é sempre 9:16
    private void arrumar() {
        int w = raiz.getWidth(), a = raiz.getHeight();
        // Antes do 1º desenho a tela ainda não foi medida: vale o tamanho da janela, para nada aparecer empilhado embaixo (print do dono, 27/12/2026).
        if (w == 0 || a == 0) { android.graphics.Point t = new android.graphics.Point(); if (android.os.Build.VERSION.SDK_INT >= 30) { android.graphics.Rect r = getWindowManager().getCurrentWindowMetrics().getBounds(); t.set(r.width(), r.height()); } else getWindowManager().getDefaultDisplay().getRealSize(t); w = t.x; a = t.y; }
        if (w == 0 || a == 0) return;
        int[] m = medidas(w, a, recTopo, recBase, dp(56), dp(52), inteira());
        FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) palco.getLayoutParams(); p.width = m[0]; p.height = m[1]; p.leftMargin = m[2]; p.topMargin = m[3]; p.gravity = Gravity.TOP | Gravity.START; palco.setLayoutParams(p);
        FrameLayout.LayoutParams t = (FrameLayout.LayoutParams) topo.getLayoutParams(); t.setMargins(dp(10), recTopo + dp(6), dp(10), 0); topo.setLayoutParams(t);
        FrameLayout.LayoutParams l = (FrameLayout.LayoutParams) lado.getLayoutParams(); l.setMargins(0, recTopo + dp(6), dp(10), 0); lado.setLayoutParams(l);
        FrameLayout.LayoutParams e = (FrameLayout.LayoutParams) pe.getLayoutParams(); e.height = m[4]; e.bottomMargin = recBase; pe.setLayoutParams(e);
        FrameLayout.LayoutParams b = (FrameLayout.LayoutParams) base.getLayoutParams(); b.bottomMargin = recBase + m[4]; base.setLayoutParams(b);
    }
    /** O botão da galeria mostra a última foto do celular. */
    private void ultimaFoto() {
        fazer(() -> {
            Bitmap b = null; android.content.ContentResolver cr = getContentResolver(); Uri onde = android.provider.MediaStore.Files.getContentUri("external");
            String quais = podeFoto && podeVideo ? "media_type IN (1,3)" : podeVideo ? "media_type=3" : "media_type=1";
            try (android.database.Cursor c = cr.query(onde, new String[] { "_id", "media_type" }, quais, null, "date_added DESC, _id DESC")) {
                if (c != null && c.moveToFirst()) { long id = c.getLong(0); boolean v = c.getInt(1) == 3; Uri u = android.content.ContentUris.withAppendedId(v ? android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI : android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id);
                    b = android.os.Build.VERSION.SDK_INT >= 29 ? cr.loadThumbnail(u, new Size(200, 200), null) : v ? android.provider.MediaStore.Video.Thumbnails.getThumbnail(cr, id, 1, null) : android.provider.MediaStore.Images.Thumbnails.getThumbnail(cr, id, 1, null); }
            } catch (Exception | OutOfMemoryError ignored) {}
            final Bitmap x = b; if (x == null) return;
            h.post(() -> { android.graphics.drawable.GradientDrawable g = TelaMidia.forma(0xFFFFFFFF, dp(13)); bGaleria.setBackground(g); bGaleria.setPadding(dp(2), dp(2), dp(2), dp(2)); androidx.core.graphics.drawable.RoundedBitmapDrawable d = androidx.core.graphics.drawable.RoundedBitmapDrawableFactory.create(getResources(), quadradinho(x)); d.setCornerRadius(dp(13)); bGaleria.setImageDrawable(d); });
        });
    }
    private void pintarZoom(ZoomState z) {
        if (z == null) return;
        float min = z.getMinZoomRatio(), max = z.getMaxZoomRatio(), agora = z.getZoomRatio(); java.util.List<Float> v = new ArrayList<>(); if (min < .95f) v.add(min); v.add(1f); if (max >= 2) v.add(2f); if (max >= 7.9f) v.add(5f);
        zooms.setVisibility(v.size() > 1 ? View.VISIBLE : View.GONE); int qual = 0; for (int i = 0; i < v.size(); i++) if (agora >= v.get(i) - .02f) qual = i;
        if (zooms.getChildCount() != v.size()) { zooms.removeAllViews(); for (int i = 0; i < v.size(); i++) { TextView t = TelaMidia.texto(this, "", 12.5f, TelaMidia.TEXTO, true); t.setGravity(Gravity.CENTER); zooms.addView(t, new LinearLayout.LayoutParams(dp(42), dp(34))); } }
        for (int i = 0; i < v.size(); i++) { TextView t = (TextView) zooms.getChildAt(i); final float para = v.get(i); float n = i == qual ? agora : para; String x = String.format(new java.util.Locale("pt", "BR"), "%.1f", n); if (x.endsWith(",0")) x = x.substring(0, x.length() - 2);
            t.setText(i == qual ? x + "×" : x); t.setContentDescription("Zoom " + x); t.setSelected(i == qual); t.setTextColor(i == qual ? 0xFF000000 : TelaMidia.TEXTO); t.setBackground(i == qual ? TelaMidia.forma(0xFFFFFFFF, dp(17)) : TelaMidia.toque(null, dp(17))); t.setOnClickListener(k -> { if (camera != null) camera.getCameraControl().setZoomRatio(para); }); }
    }
    private TextView aba(String t, boolean v) { TextView a = TelaMidia.texto(this, t, 14.5f, TelaMidia.TEXTO, true); a.setPadding(dp(18), dp(9), dp(18), dp(9)); a.setMinHeight(dp(40)); a.setGravity(Gravity.CENTER); a.setOnClickListener(x -> { if (gravacao != null || modoVideo == v) return; pararContagem(); modoVideo = v; if (!emPe) arrumar(); if (!emPe || (v ? video : foto) == null) ligar(); if (v && !tem(Manifest.permission.RECORD_AUDIO) && !pediuMic) { pediuMic = true; requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, PEDE_MIC); } pintar(); }); return a; }
    private void pintar() {
        boolean g = gravacao != null; relogio.setVisibility(g ? View.VISIBLE : View.GONE);
        bFlash.setImageDrawable(TelaMidia.raio(flash == ImageCapture.FLASH_MODE_OFF ? 0 : flash == ImageCapture.FLASH_MODE_AUTO ? 1 : 2)); bFlash.setContentDescription(flash == ImageCapture.FLASH_MODE_OFF ? "Flash desligado" : flash == ImageCapture.FLASH_MODE_AUTO ? "Flash automático" : "Flash ligado"); acender(bFlash, flash == ImageCapture.FLASH_MODE_ON);
        boolean luz = frente ? !modoVideo : camera == null || camera.getCameraInfo().hasFlashUnit(); bFlash.setVisibility(luz ? View.VISIBLE : View.GONE); lado.setVisibility(g || conta0() ? View.INVISIBLE : View.VISIBLE);
        if (foto != null) foto.setFlashMode(frente ? ImageCapture.FLASH_MODE_OFF : flash);
        boolean conta = faltam > 0; contagem.setVisibility(conta ? View.VISIBLE : View.GONE); if (conta) contagem.setText(String.valueOf(faltam));
        bTempo.setImageDrawable(TelaMidia.relogio(temporizador)); bTempo.setContentDescription(temporizador > 0 ? "Temporizador: " + temporizador + " segundos" : "Temporizador desligado"); acender(bTempo, temporizador > 0);
        bFormato.setVisibility(modoVideo ? View.GONE : View.VISIBLE); bFormato.setText(emPe ? "9:16" : "3:4"); bFormato.setContentDescription("Formato " + (emPe ? "9 por 16, tela cheia" : "3 por 4")); acender(bGrade, linhas.getVisibility() == View.VISIBLE); acender(bFiltros, filtro > 0 || fita.getVisibility() == View.VISIBLE);
        if (barra == null && atalhos != null) atalhos.setVisibility(g || conta ? View.GONE : View.VISIBLE);
        if (barra != null) { barra.setVisibility(g ? View.INVISIBLE : View.VISIBLE); atalhos.setVisibility(!g && !conta && fita.getVisibility() != View.VISIBLE && Criar.FLASH.equals(criar) ? View.VISIBLE : View.GONE); }
        abas.setVisibility(g ? View.INVISIBLE : podeFoto && podeVideo || Criar.FLASH.equals(criar) ? View.VISIBLE : View.GONE); if (bVirar.getVisibility() == View.VISIBLE) bVirar.setAlpha(g ? .3f : 1); bGaleria.setAlpha(g ? .3f : 1);
        for (TextView a : new TextView[] { abaFoto, abaVideo }) { boolean on = (a == abaVideo) == modoVideo; a.setSelected(on); a.setTextColor(on ? 0xFF000000 : TelaMidia.TEXTO); a.setBackground(on ? TelaMidia.forma(TelaMidia.TEXTO, dp(20)) : TelaMidia.toque(null, dp(20))); }
        dica.setText(conta ? "Toque para cancelar" : g ? (gravandoToque ? "Solte para parar" : "Toque para parar") : modoVideo ? "Toque para gravar" : podeVideo ? "Toque para foto, segure para vídeo" : "Toque para tirar a foto");
        dica.setVisibility(g || conta || !dicaVista && fita.getVisibility() != View.VISIBLE ? View.VISIBLE : View.GONE);
        disparo.setContentDescription(g ? "Parar de gravar" : modoVideo ? "Gravar vídeo" : "Tirar foto"); disparo.invalidate();
    }
    private boolean conta0() { return faltam > 0; }
    private void acender(ImageButton b, boolean on) { b.setSelected(on); b.setBackground(TelaMidia.toque(TelaMidia.forma(on ? 0xE6FFFFFF : 0x59000000, dp(22)), dp(22))); b.setColorFilter(on ? 0xFF000000 : 0xFFFFFFFF); }
    private void semPermissao() { avisoBox.setVisibility(View.VISIBLE); }

    private void gestos() {
        final ScaleGestureDetector zoom = new ScaleGestureDetector(this, new ScaleGestureDetector.SimpleOnScaleGestureListener() { @Override public boolean onScale(ScaleGestureDetector d) { if (camera == null || camera.getCameraInfo().getZoomState().getValue() == null) return true; androidx.camera.core.ZoomState z = camera.getCameraInfo().getZoomState().getValue(); camera.getCameraControl().setZoomRatio(Math.max(z.getMinZoomRatio(), Math.min(z.getMaxZoomRatio(), z.getZoomRatio() * d.getScaleFactor()))); return true; } });
        final boolean[] dois = { false }, luz = { false }; final float[] de = { 0, 0 }; final int[] exp = { 0 };
        tela.setOnTouchListener((v, e) -> {
            zoom.onTouchEvent(e); int a = e.getActionMasked(); float dx = e.getX() - de[0], dy = e.getY() - de[1];
            if (a == MotionEvent.ACTION_DOWN) { dois[0] = false; luz[0] = false; de[0] = e.getX(); de[1] = e.getY(); exp[0] = camera == null ? 0 : camera.getCameraInfo().getExposureState().getExposureCompensationIndex(); return true; }
            if (e.getPointerCount() > 1) dois[0] = true; if (dois[0] || camera == null) return true;
            // Logo depois de focar, arrastar para cima ou para baixo clareia ou escurece.
            if (a == MotionEvent.ACTION_MOVE && (luz[0] || e.getEventTime() < focoAte && Math.abs(dy) > dp(12) && Math.abs(dy) > Math.abs(dx))) {
                androidx.camera.core.ExposureState x = camera.getCameraInfo().getExposureState(); if (!x.isExposureCompensationSupported()) return true;
                luz[0] = true; int lo = x.getExposureCompensationRange().getLower(), hi = x.getExposureCompensationRange().getUpper(), n = Math.max(lo, Math.min(hi, exp[0] - Math.round(dy / dp(220) * (hi - lo) / 2f)));
                if (n != x.getExposureCompensationIndex()) camera.getCameraControl().setExposureCompensationIndex(n);
                float ev = n * x.getExposureCompensationStep().floatValue(); nomeFiltro.animate().cancel(); nomeFiltro.setText(String.format(new java.util.Locale("pt", "BR"), "Luz %+.1f", ev)); nomeFiltro.setAlpha(1);
                focoAte = e.getEventTime() + 2500; guardaAnel(); return true;
            }
            if (a != MotionEvent.ACTION_UP) return true;
            if (luz[0]) { nomeFiltro.animate().alpha(0).setStartDelay(500).setDuration(300); return true; }
            if (Math.abs(dx) > dp(56) && Math.abs(dx) > Math.abs(dy) * 1.6f) { if (faltam == 0 && !tirando) { int n = Filtro.TODOS.length; escolherFiltro((filtro + (dx < 0 ? 1 : n - 1)) % n); } return true; }
            if (e.getEventTime() - e.getDownTime() < 400 && Math.hypot(dx, dy) < dp(14)) {
                if (fita.getVisibility() == View.VISIBLE) { abrirFiltros(false); return true; }
                try { camera.getCameraControl().setExposureCompensationIndex(0); camera.getCameraControl().startFocusAndMetering(new FocusMeteringAction.Builder(tela.getMeteringPointFactory().createPoint(e.getX(), e.getY())).build()); } catch (Exception ignored) {}
                foco(e.getX(), e.getY()); focoAte = e.getEventTime() + 2500; v.performClick();
            }
            return true;
        });
    }
    private final Runnable tiraAnel = () -> { if (anel != null) { palco.removeView(anel); anel = null; } };
    private void guardaAnel() { h.removeCallbacks(tiraAnel); h.postDelayed(tiraAnel, 2200); }
    private void foco(float x, float y) { tiraAnel.run(); ImageView a = new ImageView(this); a.setImageDrawable(TelaMidia.icone(TelaMidia.SOL, 0xFFFFFFFF, false)); int e = dp(23); a.setPadding(e, e, e, e); android.graphics.drawable.GradientDrawable g = TelaMidia.forma(0, dp(34)); g.setStroke(dp(1.5f), 0xFFFFFFFF); a.setBackground(g); FrameLayout.LayoutParams l = new FrameLayout.LayoutParams(dp(68), dp(68)); l.leftMargin = Math.round(x) - dp(34); l.topMargin = Math.round(y) - dp(34); palco.addView(a, l); anel = a; a.setScaleX(1.3f); a.setScaleY(1.3f); a.animate().scaleX(1).scaleY(1).setDuration(160); guardaAnel(); }
    // Botão de volume também tira a foto.
    @Override public boolean onKeyDown(int k, KeyEvent e) { if ((k == KeyEvent.KEYCODE_VOLUME_DOWN || k == KeyEvent.KEYCODE_VOLUME_UP) && previa == null) { if (e.getRepeatCount() == 0) disparar(); return true; } return super.onKeyDown(k, e); }
    @Override public boolean onKeyUp(int k, KeyEvent e) { return (k == KeyEvent.KEYCODE_VOLUME_DOWN || k == KeyEvent.KEYCODE_VOLUME_UP) && previa == null || super.onKeyUp(k, e); }
    private void disparar() { if (gravacao != null) parar(); else if (faltam > 0) pararContagem(); else if (temporizador > 0 && camera != null && previa == null && !tirando) { faltam = temporizador; pintar(); h.postDelayed(umSegundo, 1000); } else fazer(); }
    private void fazer() { if (modoVideo) gravar(); else tirar(); }
    private final Runnable umSegundo = new Runnable() { @Override public void run() { if (faltam <= 0) return; faltam--; pintar(); if (faltam > 0) h.postDelayed(this, 1000); else fazer(); } };
    private void pararContagem() { h.removeCallbacks(umSegundo); if (faltam > 0) { faltam = 0; pintar(); } }

    /** Botão grande: toque = foto (ou começa/para o vídeo); segurar no modo foto = vídeo enquanto o dedo está nele. */
    private final class Disparo extends View {
        final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG); private boolean dedo;
        final Runnable segurou = () -> { if (dedo && faltam == 0 && !modoVideo && podeVideo && video != null && gravacao == null) { esperandoSoltar = true; gravar(); if (gravacao != null) { gravandoToque = true; pintar(); } } };
        Disparo() { super(CameraActivity.this); setClickable(true); setFocusable(true); setOnClickListener(v -> disparar()); }
        @Override protected void onDraw(android.graphics.Canvas c) {
            float m = getWidth() / 2f, k = getWidth() / 84f; boolean g = gravacao != null;
            p.setStyle(android.graphics.Paint.Style.STROKE); p.setStrokeWidth(4.5f * k); p.setColor(g ? 0x66FFFFFF : 0xFFFFFFFF); c.drawCircle(m, m, 38 * k, p);
            // Gravando: o anel vai enchendo até o tempo máximo.
            if (g) { p.setColor(0xFFE5484D); p.setStrokeCap(android.graphics.Paint.Cap.ROUND); c.drawArc(m - 38 * k, m - 38 * k, m + 38 * k, m + 38 * k, -90, Math.min(360, 360f * (System.currentTimeMillis() - comecou) / MAX_MS), false, p); }
            p.setStyle(android.graphics.Paint.Style.FILL); p.setColor(modoVideo || g ? 0xFFE5484D : 0xFFFFFFFF); float r = (dedo ? 28 : 31.5f) * k;
            if (g) c.drawRoundRect(m - 14 * k, m - 14 * k, m + 14 * k, m + 14 * k, 6 * k, 6 * k, p); else c.drawCircle(m, m, r, p);
        }
        @Override public boolean onTouchEvent(MotionEvent e) {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN: if (!isEnabled()) return true; dedo = true; esperandoSoltar = false; invalidate(); h.postDelayed(segurou, 380); return true;
                case MotionEvent.ACTION_UP: { boolean era = dedo; dedo = false; h.removeCallbacks(segurou); invalidate(); if (gravandoToque) parar(); else if (era && !esperandoSoltar) performClick(); esperandoSoltar = false; return true; }
                case MotionEvent.ACTION_CANCEL: dedo = false; h.removeCallbacks(segurou); if (gravandoToque) parar(); esperandoSoltar = false; invalidate(); return true;
                default: return true;
            }
        }
    }
}
