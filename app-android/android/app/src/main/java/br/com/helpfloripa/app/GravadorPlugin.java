package br.com.helpfloripa.app;

import android.Manifest;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.List;

/**
 * Mensagem de voz gravada pelo próprio celular (22/12/2026, pedido do dono). Gravada pela página, a gravação cortava com a
 * tela apagada ou indo para outro app. Aqui grava em AAC (.m4a, abre em qualquer celular e navegador) e, travada, continua
 * com o app no fundo (GravacaoServico). A gavetinha é desenhada pela página (gravador-nativo.js + mensagens-app.js).
 *
 *   iniciar({limiteMs}) · fundo() · pausar() · continuar() · previa() · parar() · cancelar()
 *   eventos: "nivel" {n: 0–1} e "pausou" {ms, motivo: limite|som}
 *
 * Cada pausa fecha um pedaço (só assim dá para ouvir antes de enviar); no fim os pedaços viram um arquivo só.
 */
@CapacitorPlugin(name = "Gravador", permissions = @Permission(alias = "microfone", strings = { Manifest.permission.RECORD_AUDIO }))
public class GravadorPlugin extends Plugin {
    private final List<File> partes = new ArrayList<>();
    private final Handler relogio = new Handler(Looper.getMainLooper());
    private MediaRecorder rec;
    private File atual;
    private long acumulado, desde, limite;
    private boolean aberto;
    private AudioFocusRequest foco;

    @PluginMethod
    public void iniciar(PluginCall call) {
        if (getPermissionState("microfone") != PermissionState.GRANTED) { requestPermissionForAlias("microfone", call, "depoisDaPermissao"); return; }
        comecar(call);
    }
    @PermissionCallback
    private void depoisDaPermissao(PluginCall call) {
        if (call == null) return;
        if (getPermissionState("microfone") == PermissionState.GRANTED) comecar(call); else call.reject("sem permissão", "permissao");
    }
    private synchronized void comecar(PluginCall call) {
        if (LigacaoNativa.ocupado()) { call.reject("em ligação", "ligacao"); return; }
        limpar(); // uma gravação que ficou de uma página que fechou
        limite = Math.max(10000, call.getInt("limiteMs", 300000));
        aberto = true;
        if (!abrirPedaco()) { limpar(); call.reject("não gravou", "falhou"); return; }
        call.resolve();
    }

    private boolean abrirPedaco() {
        try {
            atual = File.createTempFile("voz", ".m4a", pasta());
            rec = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(getContext()) : new MediaRecorder();
            rec.setAudioSource(MediaRecorder.AudioSource.MIC);
            rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            rec.setAudioChannels(1);
            rec.setAudioSamplingRate(44100);
            rec.setAudioEncodingBitRate(64000);
            rec.setOutputFile(atual.getAbsolutePath());
            pedirFoco();
            rec.prepare();
            rec.start();
            desde = SystemClock.elapsedRealtime();
            relogio.post(tique);
            return true;
        } catch (Exception e) {
            soltarRec();
            if (atual != null) { atual.delete(); atual = null; }
            largarFoco();
            return false;
        }
    }
    private void soltarRec() { if (rec != null) { try { rec.release(); } catch (Exception ignored) {} rec = null; } }

    private void fecharPedaco() {
        relogio.removeCallbacks(tique);
        if (rec == null) return;
        acumulado += SystemClock.elapsedRealtime() - desde;
        boolean ok = true;
        try { rec.stop(); } catch (RuntimeException e) { ok = false; } // curto demais: o Android não tem o que gravar
        soltarRec();
        if (atual != null) { if (ok && atual.length() > 0) partes.add(atual); else atual.delete(); atual = null; }
        largarFoco();
    }

    /** O nível da voz (onda da gavetinha) e o limite de tempo, que vale também com a tela apagada. */
    private final Runnable tique = new Runnable() {
        @Override public void run() {
            synchronized (GravadorPlugin.this) {
                if (rec == null) return;
                int a = 0; try { a = rec.getMaxAmplitude(); } catch (Exception ignored) {}
                JSObject o = new JSObject(); o.put("n", Math.min(1.0, Math.sqrt(a / 32767.0) * 1.15)); notifyListeners("nivel", o);
                if (acumulado + SystemClock.elapsedRealtime() - desde >= limite) { pausarSozinho("limite"); return; }
            }
            relogio.postDelayed(this, 70);
        }
    };
    private synchronized void pausarSozinho(String motivo) {
        if (rec == null) return;
        fecharPedaco();
        GravacaoServico.desligar(getContext());
        JSObject o = new JSObject(); o.put("ms", acumulado); o.put("motivo", motivo); notifyListeners("pausou", o);
    }

    /** Travou a gravação: daqui em diante ela continua com a tela apagada ou em outro app. */
    @PluginMethod
    public synchronized void fundo(PluginCall call) { if (rec != null) GravacaoServico.ligar(getContext()); call.resolve(); }

    @PluginMethod
    public synchronized void pausar(PluginCall call) {
        fecharPedaco();
        GravacaoServico.desligar(getContext());
        JSObject o = new JSObject(); o.put("ms", acumulado); call.resolve(o);
    }
    @PluginMethod
    public synchronized void continuar(PluginCall call) {
        if (!aberto || LigacaoNativa.ocupado()) { call.reject("fechado"); return; }
        if (rec == null && !abrirPedaco()) { call.reject("não gravou"); return; }
        GravacaoServico.ligar(getContext());
        call.resolve();
    }
    @PluginMethod
    public synchronized void previa(PluginCall call) { responder(call, false); }
    @PluginMethod
    public synchronized void parar(PluginCall call) {
        fecharPedaco();
        GravacaoServico.desligar(getContext());
        responder(call, true);
    }
    @PluginMethod
    public synchronized void cancelar(PluginCall call) { limpar(); call.resolve(); }

    private void responder(PluginCall call, boolean acabou) {
        File junto = null;
        try {
            if (partes.isEmpty()) { call.reject("vazio", "vazio"); return; }
            File f = partes.get(0);
            if (partes.size() > 1) { junto = File.createTempFile("voz", ".m4a", pasta()); juntar(partes, junto); f = junto; }
            JSObject o = new JSObject();
            o.put("tipo", "audio/mp4"); o.put("ms", acumulado); o.put("dados", Base64.encodeToString(ler(f), Base64.NO_WRAP));
            call.resolve(o);
        } catch (Exception e) { call.reject("não leu", "falhou", e); }
        finally { if (junto != null) junto.delete(); if (acabou) limpar(); }
    }
    private static byte[] ler(File f) throws java.io.IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream((int) f.length());
        try (FileInputStream i = new FileInputStream(f)) { byte[] b = new byte[16384]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); }
        return o.toByteArray();
    }

    /** Os pedaços (mesmo formato) num arquivo só, sem gravar de novo: um depois do outro. */
    static void juntar(List<File> partes, File saida) throws java.io.IOException {
        MediaMuxer m = new MediaMuxer(saida.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        ByteBuffer b = ByteBuffer.allocate(256 * 1024);
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        int trilha = -1; long inicio = 0;
        try {
            for (File f : partes) {
                MediaExtractor x = new MediaExtractor();
                try {
                    x.setDataSource(f.getAbsolutePath());
                    int t = -1; for (int i = 0; i < x.getTrackCount(); i++) { String mime = x.getTrackFormat(i).getString(MediaFormat.KEY_MIME); if (mime != null && mime.startsWith("audio/")) { t = i; break; } }
                    if (t < 0) continue;
                    x.selectTrack(t);
                    if (trilha < 0) { trilha = m.addTrack(x.getTrackFormat(t)); m.start(); }
                    long ultimo = inicio;
                    while (true) {
                        int n = x.readSampleData(b, 0);
                        if (n < 0) break;
                        ultimo = inicio + Math.max(0, x.getSampleTime());
                        info.set(0, n, ultimo, MediaCodec.BUFFER_FLAG_KEY_FRAME);
                        m.writeSampleData(trilha, b, info);
                        x.advance();
                    }
                    inicio = ultimo + 1024 * 1000000L / 44100;
                } finally { x.release(); }
            }
            if (trilha < 0) throw new java.io.IOException("sem som");
            m.stop();
        } finally { m.release(); }
    }

    private File pasta() { File p = new File(getContext().getCacheDir(), "gravacao"); if (!p.exists()) p.mkdirs(); return p; }
    private void limpar() {
        relogio.removeCallbacks(tique);
        if (rec != null) { try { rec.stop(); } catch (RuntimeException ignored) {} soltarRec(); largarFoco(); }
        partes.clear(); atual = null; acumulado = 0; aberto = false;
        File[] sobra = pasta().listFiles(); if (sobra != null) for (File f : sobra) f.delete();
        GravacaoServico.desligar(getContext());
    }

    // A música de outro app para enquanto grava e volta depois; uma ligação chegando pausa a gravação (nada se perde).
    private void pedirFoco() {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setOnAudioFocusChangeListener(m -> { if (m == AudioManager.AUDIOFOCUS_LOSS || m == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) pausarSozinho("som"); }, relogio)
            .build();
        try { am.requestAudioFocus(foco); } catch (Exception ignored) {}
    }
    private void largarFoco() {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am != null && foco != null) try { am.abandonAudioFocusRequest(foco); } catch (Exception ignored) {}
        foco = null;
    }

    @Override
    protected synchronized void handleOnDestroy() { limpar(); super.handleOnDestroy(); }
}
