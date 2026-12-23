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
import androidx.camera.core.CameraSelector;
import androidx.camera.core.FocusMeteringAction;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.Preview;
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
 * botão (ou na aba Vídeo), virar, flash, zoom com dois dedos, foco no toque e prévia "Usar" / "Tirar outra".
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
    private FrameLayout raiz, palco; private PreviewView tela; private LinearLayout avisoBox; private TextView relogio, dica, abaFoto, abaVideo; private ImageButton bFlash, bVirar, bGaleria, bFechar; private Disparo disparo; private LinearLayout abas; private View clarao;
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
        desenhar();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) { @Override public void handleOnBackPressed() { if (previa != null) tirarOutra(); else if (faltam > 0) pararContagem(); else if (gravacao != null) parar(); else sair(RESULT_CANCELED); } });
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
    @Override protected void onDestroy() { h.removeCallbacksAndMessages(null); if (gravacao != null) { gravacao.stop(); gravacao = null; } if (isFinishing() && !entregue) apagar(arquivo); super.onDestroy(); }
    private boolean entregue = false;

    private boolean tem(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    @Override
    public void onRequestPermissionsResult(int cod, String[] p, int[] r) {
        super.onRequestPermissionsResult(cod, p, r);
        if (cod == PEDE_CAMERA) { if (tem(Manifest.permission.CAMERA)) abrir(); else semPermissao(); }
        else if (cod == PEDE_MIC) { if (!tem(Manifest.permission.RECORD_AUDIO)) avisar("Sem o microfone, o vídeo sai sem som."); }
    }
    private void sair(int cod) { if (criar != null) setResult(cod, Criar.resposta(criar)); else setResult(cod); finish(); }
    private void trocarModo(String m) {
        if (gravacao != null || tirando) return;
        pararContagem();
        if (!Criar.comFoto(m)) { criar = m; sair(Criar.SEM_MIDIA); return; }
        criar = m; barra.pintar(m); ligar(); // o Flash é em pé (9:16); a publicação, 4:3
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
            boolean emPe = Criar.FLASH.equals(criar);
            AspectRatioStrategy forma = emPe ? AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY : AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY;
            ResolutionSelector r43 = new ResolutionSelector.Builder().setAspectRatioStrategy(forma).build();
            Preview p = new Preview.Builder().setResolutionSelector(r43).build(); p.setSurfaceProvider(tela.getSurfaceProvider());
            // Até 12 MP: sobra qualidade e a página abre sem engasgar (celulares de 50/108 MP).
            foto = new ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).setFlashMode(flash).setJpegQuality(92)
                .setResolutionSelector(new ResolutionSelector.Builder().setAspectRatioStrategy(forma).setResolutionStrategy(new ResolutionStrategy(emPe ? new Size(3840, 2160) : new Size(4000, 3000), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)).build()).build();
            Recorder rec = new Recorder.Builder().setAspectRatio(AspectRatio.RATIO_16_9).setQualitySelector(QualitySelector.from(Quality.HD, FallbackStrategy.lowerQualityOrHigherThan(Quality.HD))).setTargetVideoEncodingBitRate(3_500_000).build(); // ~25 MB por minuto: sobe rápido no 4G
            video = podeVideo ? VideoCapture.withOutput(rec) : null;
            provedor.unbindAll();
            // Nem todo celular aguenta prévia + foto + vídeo juntos: aí vale só o modo de agora.
            if (podeVideo && podeFoto) { try { camera = provedor.bindToLifecycle(this, qual, p, foto, video); } catch (IllegalArgumentException e) { provedor.unbindAll(); camera = modoVideo ? provedor.bindToLifecycle(this, qual, p, video) : provedor.bindToLifecycle(this, qual, p, foto); if (modoVideo) foto = null; else video = null; } }
            else camera = podeVideo ? provedor.bindToLifecycle(this, qual, p, video) : provedor.bindToLifecycle(this, qual, p, foto);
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
                if (ev instanceof VideoRecordEvent.Status) relogio.setText(TelaMidia.duracao(ev.getRecordingStats().getRecordedDurationNanos() / 1000000));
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
        arquivo = f; arquivoVideo = ehVideo;
        previa = new FrameLayout(this); previa.setBackgroundColor(TelaMidia.FUNDO); previa.setClickable(true);
        if (ehVideo) { VideoView v = new VideoView(this); v.setVideoURI(Uri.fromFile(f)); v.setOnPreparedListener(m -> { m.setLooping(true); v.start(); }); v.setOnErrorListener((m, a, b) -> true); v.setOnClickListener(x -> { if (v.isPlaying()) v.pause(); else v.start(); }); previa.addView(v, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER)); }
        else { ImageView i = new ImageView(this); i.setScaleType(ImageView.ScaleType.FIT_CENTER); i.setContentDescription("Foto tirada"); previa.addView(i, new FrameLayout.LayoutParams(-1, -1)); new Thread(() -> { Bitmap b = ler(f); h.post(() -> { if (previa != null && b != null) i.setImageBitmap(b); }); }).start(); }
        LinearLayout pe = new LinearLayout(this); pe.setGravity(Gravity.CENTER); pe.setPadding(dp(16), dp(14), dp(16), dp(20));
        pe.addView(TelaMidia.botaoTexto(this, ehVideo ? "Gravar outro" : "Tirar outra", false, v -> tirarOutra()), new LinearLayout.LayoutParams(0, dp(50), 1));
        View s = new View(this); pe.addView(s, new LinearLayout.LayoutParams(dp(12), 1));
        pe.addView(TelaMidia.botaoTexto(this, criar != null ? "Avançar" : ehVideo ? "Usar vídeo" : "Usar foto", true, v -> { v.setEnabled(false); entregar(); }), new LinearLayout.LayoutParams(0, dp(50), 1));
        previa.addView(pe, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM)); raiz.addView(previa, new FrameLayout.LayoutParams(-1, -1)); raiz.getChildAt(0).setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        try { provedor.unbindAll(); } catch (Exception ignored) {} // desliga a câmera enquanto a pessoa olha
    }
    private void tirarOutra() { if (previa == null) return; raiz.removeView(previa); previa = null; raiz.getChildAt(0).setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO); apagar(arquivo); arquivo = null; ligar(); }
    private void entregar() {
        try {
            Uri u = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", arquivo);
            ArrayList<Uri> l = new ArrayList<>(); l.add(u); entregue = true;
            setResult(RESULT_OK, (criar != null ? Criar.resposta(criar) : new Intent()).putParcelableArrayListExtra(GaleriaActivity.URIS, l)); finish();
        } catch (Exception e) { avisar("Não deu para usar agora. Tente de novo."); tirarOutra(); }
    }
    private Bitmap ler(File f) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), o);
            o.inSampleSize = 1; while (Math.max(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= 1600) o.inSampleSize *= 2; o.inJustDecodeBounds = false;
            Bitmap b = BitmapFactory.decodeFile(f.getPath(), o); if (b == null) return null;
            ExifInterface x = new ExifInterface(f); int g = x.getRotationDegrees(); boolean e = x.isFlipped(); if (g == 0 && !e) return b;
            Matrix m = new Matrix(); if (e) m.postScale(-1, 1); m.postRotate(g); return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        } catch (Exception | OutOfMemoryError e) { return null; }
    }

    // ---------- desenho ----------
    private int dp(float v) { return TelaMidia.dp(this, v); }
    private void desenhar() {
        raiz = new FrameLayout(this); LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL); raiz.addView(col, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout topo = new LinearLayout(this); topo.setGravity(Gravity.CENTER_VERTICAL); topo.setPadding(dp(6), dp(4), dp(6), dp(4));
        bFechar = TelaMidia.botao(this, TelaMidia.FECHAR, "Fechar a câmera", v -> { if (gravacao != null) parar(); else sair(RESULT_CANCELED); }); topo.addView(bFechar, new LinearLayout.LayoutParams(dp(48), dp(48)));
        FrameLayout meio = new FrameLayout(this); relogio = TelaMidia.texto(this, "0:00", 15, TelaMidia.TEXTO, true); relogio.setPadding(dp(12), dp(5), dp(12), dp(5)); relogio.setBackground(TelaMidia.forma(0xFFE5484D, dp(14))); relogio.setVisibility(View.GONE); meio.addView(relogio, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER)); topo.addView(meio, new LinearLayout.LayoutParams(0, dp(48), 1));
        bTempo = TelaMidia.botao(this, TelaMidia.RELOGIO, "Temporizador desligado", v -> { if (faltam > 0) { pararContagem(); return; } temporizador = temporizador == 0 ? 3 : temporizador == 3 ? 10 : 0; pintar(); avisar(temporizador == 0 ? "Temporizador desligado" : "Temporizador: " + temporizador + " segundos"); }); topo.addView(bTempo, new LinearLayout.LayoutParams(dp(48), dp(48)));
        bFlash = TelaMidia.botao(this, TelaMidia.RAIO_OFF, "Flash desligado", v -> { flash = flash == ImageCapture.FLASH_MODE_OFF ? ImageCapture.FLASH_MODE_AUTO : flash == ImageCapture.FLASH_MODE_AUTO ? ImageCapture.FLASH_MODE_ON : ImageCapture.FLASH_MODE_OFF; if (frente && flash == ImageCapture.FLASH_MODE_AUTO) flash = ImageCapture.FLASH_MODE_ON; if (foto != null) foto.setFlashMode(frente ? ImageCapture.FLASH_MODE_OFF : flash); pintar(); }); topo.addView(bFlash, new LinearLayout.LayoutParams(dp(48), dp(48)));
        col.addView(topo);
        palco = new FrameLayout(this); palco.setBackground(TelaMidia.forma(TelaMidia.PAINEL, dp(18))); palco.setClipToOutline(true);
        tela = new PreviewView(this); tela.setImplementationMode(PreviewView.ImplementationMode.PERFORMANCE); tela.setScaleType(PreviewView.ScaleType.FILL_CENTER); palco.addView(tela, new FrameLayout.LayoutParams(-1, -1));
        clarao = new View(this); clarao.setBackgroundColor(0xFFFFFFFF); clarao.setAlpha(0); palco.addView(clarao, new FrameLayout.LayoutParams(-1, -1));
        contagem = TelaMidia.texto(this, "", 96, TelaMidia.TEXTO, true); contagem.setShadowLayer(dp(8), 0, 0, 0x99000000); contagem.setVisibility(View.GONE); contagem.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE); palco.addView(contagem, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        avisoBox = new LinearLayout(this); avisoBox.setOrientation(LinearLayout.VERTICAL); avisoBox.setGravity(Gravity.CENTER); avisoBox.setPadding(dp(28), 0, dp(28), 0); avisoBox.setBackgroundColor(TelaMidia.PAINEL); avisoBox.setVisibility(View.GONE);
        TextView av = TelaMidia.texto(this, "Para usar a câmera aqui, libere a permissão de câmera do Help Floripa.", 16, TelaMidia.TEXTO, false); av.setGravity(Gravity.CENTER); avisoBox.addView(av);
        TextView bAj = TelaMidia.botaoTexto(this, "Abrir as permissões", true, v -> { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); } catch (Exception e) { sair(RESULT_CANCELED); } }); LinearLayout.LayoutParams la = new LinearLayout.LayoutParams(-2, -2); la.topMargin = dp(18); avisoBox.addView(bAj, la);
        palco.addView(avisoBox, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, 0, 1); lp.setMargins(dp(4), 0, dp(4), 0); col.addView(palco, lp); gestos();
        dica = TelaMidia.texto(this, "", 13, TelaMidia.FRACO, false); dica.setGravity(Gravity.CENTER); dica.setPadding(0, dp(10), 0, 0); col.addView(dica, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout pe = new LinearLayout(this); pe.setGravity(Gravity.CENTER_VERTICAL); pe.setPadding(dp(18), dp(8), dp(18), dp(8));
        bGaleria = TelaMidia.botao(this, TelaMidia.GALERIA, "Abrir a galeria", v -> { if (gravacao == null) { pararContagem(); sair(PELA_GALERIA); } }); bGaleria.setBackground(TelaMidia.toque(TelaMidia.forma(TelaMidia.PAINEL, dp(26)), dp(26))); if (!getIntent().getBooleanExtra(GALERIA, false)) bGaleria.setVisibility(View.INVISIBLE);
        pe.addView(bGaleria, new LinearLayout.LayoutParams(dp(52), dp(52))); pe.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        disparo = new Disparo(); pe.addView(disparo, new LinearLayout.LayoutParams(dp(84), dp(84))); pe.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        bVirar = TelaMidia.botao(this, TelaMidia.VIRAR, "Virar a câmera", v -> { if (gravacao != null || tirando) return; pararContagem(); frente = !frente; if (frente && flash == ImageCapture.FLASH_MODE_AUTO) flash = ImageCapture.FLASH_MODE_OFF; ligar(); }); bVirar.setBackground(TelaMidia.toque(TelaMidia.forma(TelaMidia.PAINEL, dp(26)), dp(26))); pe.addView(bVirar, new LinearLayout.LayoutParams(dp(52), dp(52)));
        col.addView(pe);
        abas = new LinearLayout(this); abas.setGravity(Gravity.CENTER); abas.setPadding(0, 0, 0, dp(10)); abaFoto = aba("Foto", false); abaVideo = aba("Vídeo", true); abas.addView(abaFoto); abas.addView(abaVideo); if (!(podeFoto && podeVideo)) abas.setVisibility(View.GONE); col.addView(abas);
        if (criar != null) { abas.setPadding(0, 0, 0, 0); barra = new Criar.Barra(this, criar, getIntent().getIntExtra(Criar.RASCUNHOS, 0), this::trocarModo); col.addView(barra, new LinearLayout.LayoutParams(-1, -2)); atalhos = barra.tirarAtalhos(); FrameLayout.LayoutParams lt = new FrameLayout.LayoutParams(-1, -2, Gravity.TOP); lt.topMargin = dp(4); palco.addView(atalhos, lt); }
        setContentView(raiz); TelaMidia.preparar(this, raiz); pintar();
    }
    private TextView aba(String t, boolean v) { TextView a = TelaMidia.texto(this, t, 14.5f, TelaMidia.TEXTO, true); a.setPadding(dp(18), dp(9), dp(18), dp(9)); a.setMinHeight(dp(40)); a.setGravity(Gravity.CENTER); a.setOnClickListener(x -> { if (gravacao != null || modoVideo == v) return; pararContagem(); modoVideo = v; if ((v ? video : foto) == null) ligar(); if (v && !tem(Manifest.permission.RECORD_AUDIO) && !pediuMic) { pediuMic = true; requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, PEDE_MIC); } pintar(); }); return a; }
    private void pintar() {
        boolean g = gravacao != null; relogio.setVisibility(g ? View.VISIBLE : View.GONE);
        bFlash.setImageDrawable(TelaMidia.icone(flash == ImageCapture.FLASH_MODE_OFF ? TelaMidia.RAIO_OFF : flash == ImageCapture.FLASH_MODE_AUTO ? TelaMidia.RAIO_AUTO : TelaMidia.RAIO, flash == ImageCapture.FLASH_MODE_OFF ? TelaMidia.TEXTO : 0xFFFFD54A, flash == ImageCapture.FLASH_MODE_ON)); bFlash.setContentDescription(flash == ImageCapture.FLASH_MODE_OFF ? "Flash desligado" : flash == ImageCapture.FLASH_MODE_AUTO ? "Flash automático" : "Flash ligado");
        boolean luz = frente ? !modoVideo : camera == null || camera.getCameraInfo().hasFlashUnit(); bFlash.setVisibility(luz && !g ? View.VISIBLE : View.INVISIBLE);
        if (foto != null) foto.setFlashMode(frente ? ImageCapture.FLASH_MODE_OFF : flash);
        boolean conta = faltam > 0; contagem.setVisibility(conta ? View.VISIBLE : View.GONE); if (conta) contagem.setText(String.valueOf(faltam));
        bTempo.setVisibility(g ? View.INVISIBLE : View.VISIBLE); bTempo.setImageDrawable(TelaMidia.icone(TelaMidia.RELOGIO, temporizador > 0 ? 0xFFFFD54A : TelaMidia.TEXTO, false)); bTempo.setContentDescription(temporizador > 0 ? "Temporizador: " + temporizador + " segundos" : "Temporizador desligado");
        if (barra != null) { barra.setVisibility(g ? View.INVISIBLE : View.VISIBLE); atalhos.setVisibility(!g && !conta && Criar.FLASH.equals(criar) ? View.VISIBLE : View.GONE); }
        abas.setAlpha(g ? 0 : 1); if (bVirar.getVisibility() == View.VISIBLE) bVirar.setAlpha(g ? .3f : 1); bGaleria.setAlpha(g ? .3f : 1);
        for (TextView a : new TextView[] { abaFoto, abaVideo }) { boolean on = (a == abaVideo) == modoVideo; a.setSelected(on); a.setTextColor(on ? 0xFF000000 : TelaMidia.FRACO); a.setBackground(on ? TelaMidia.forma(TelaMidia.TEXTO, dp(20)) : TelaMidia.toque(null, dp(20))); }
        dica.setText(conta ? "Toque para cancelar" : g ? (gravandoToque ? "Solte para parar" : "Toque para parar") : modoVideo ? "Toque para gravar" : podeVideo ? "Toque para foto, segure para vídeo" : "Toque para tirar a foto");
        disparo.setContentDescription(g ? "Parar de gravar" : modoVideo ? "Gravar vídeo" : "Tirar foto"); disparo.invalidate();
    }
    private void semPermissao() { avisoBox.setVisibility(View.VISIBLE); }

    private void gestos() {
        final ScaleGestureDetector zoom = new ScaleGestureDetector(this, new ScaleGestureDetector.SimpleOnScaleGestureListener() { @Override public boolean onScale(ScaleGestureDetector d) { if (camera == null || camera.getCameraInfo().getZoomState().getValue() == null) return true; androidx.camera.core.ZoomState z = camera.getCameraInfo().getZoomState().getValue(); camera.getCameraControl().setZoomRatio(Math.max(z.getMinZoomRatio(), Math.min(z.getMaxZoomRatio(), z.getZoomRatio() * d.getScaleFactor()))); return true; } });
        final boolean[] dois = { false };
        tela.setOnTouchListener((v, e) -> {
            zoom.onTouchEvent(e); if (e.getActionMasked() == MotionEvent.ACTION_DOWN) dois[0] = false; if (e.getPointerCount() > 1) dois[0] = true;
            if (e.getActionMasked() == MotionEvent.ACTION_UP && !dois[0] && camera != null && e.getEventTime() - e.getDownTime() < 400) { try { camera.getCameraControl().startFocusAndMetering(new FocusMeteringAction.Builder(tela.getMeteringPointFactory().createPoint(e.getX(), e.getY())).build()); } catch (Exception ignored) {} foco(e.getX(), e.getY()); v.performClick(); }
            return true;
        });
    }
    private void foco(float x, float y) { View a = new View(this); android.graphics.drawable.GradientDrawable g = TelaMidia.forma(0, dp(32)); g.setStroke(dp(1.5f), 0xFFFFFFFF); a.setBackground(g); FrameLayout.LayoutParams l = new FrameLayout.LayoutParams(dp(64), dp(64)); l.leftMargin = Math.round(x) - dp(32); l.topMargin = Math.round(y) - dp(32); palco.addView(a, l); h.postDelayed(() -> palco.removeView(a), 700); }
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
            p.setStyle(android.graphics.Paint.Style.STROKE); p.setStrokeWidth(4 * k); p.setColor(0xFFFFFFFF); c.drawCircle(m, m, 38 * k, p);
            p.setStyle(android.graphics.Paint.Style.FILL); p.setColor(modoVideo || g ? 0xFFE5484D : 0xFFFFFFFF); float r = (dedo ? 28 : 31) * k;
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
