package br.com.helpfloripa.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Matrix;
import android.graphics.SurfaceTexture;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.view.Surface;
import android.view.TextureView;

/**
 * Vídeo de uma publicação no Diário desenhado pelo app (26/12/2026). Fica POR BAIXO do cartão, que abre um buraco no lugar dele quando o primeiro
 * quadro aparece (assim os botões de som e de tela cheia continuam por cima). Toca em repetição, um por vez; quem escolhe é a TelaRetrato.
 */
@SuppressLint("ViewConstructor")
final class VideoDiario extends TextureView implements TextureView.SurfaceTextureListener {
    final String url; private final boolean cobre; private final Runnable mudou;
    private MediaPlayer mp; private Surface sup; private boolean quer, pronto, quadro, mudo = true, parado, falhou; private AudioFocusRequest foco;

    VideoDiario(Context c, String url, boolean cobre, Runnable mudou) { super(c); this.url = url; this.cobre = cobre; this.mudou = mudou; setSurfaceTextureListener(this); setOpaque(false); }
    /** Já há imagem para mostrar no buraco do cartão? */
    boolean aparece() { return quadro && !falhou; }
    void som(boolean semSom) { if (mudo == semSom && mp != null) return; mudo = semSom; volume(); }
    void tocar(boolean sim) { if (quer == sim) return; quer = sim; if (sim) { parado = false; abrir(); } else soltar(); }
    /** Um toque no vídeo: para e continua. */
    void alternar() { if (mp == null || !pronto) return; parado = !parado; try { if (parado) mp.pause(); else mp.start(); } catch (IllegalStateException ignored) {} }

    private void abrir() {
        if (!quer || mp != null || sup == null || falhou) return;
        MediaPlayer m = mp = new MediaPlayer();
        try {
            m.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MOVIE).build());
            m.setSurface(sup); m.setLooping(true); m.setDataSource(getContext(), Uri.parse(url));
            m.setOnVideoSizeChangedListener((x, w, h) -> ajustar(w, h));
            m.setOnPreparedListener(x -> { if (x != mp) return; pronto = true; volume(); if (quer && !parado) x.start(); });
            m.setOnErrorListener((x, a, b) -> { if (x == mp) { falhou = true; soltar(); } return true; }); // fica a capa
            m.prepareAsync();
        } catch (java.io.IOException | RuntimeException e) { falhou = true; soltar(); }
    }
    private void volume() {
        if (mp == null) return; try { mp.setVolume(mudo ? 0 : 1, mudo ? 0 : 1); } catch (IllegalStateException ignored) {}
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE); if (am == null) return;
        if (!mudo && foco == null) { foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setOnAudioFocusChangeListener(g -> { if (g < 0 && mp != null) try { mp.setVolume(0, 0); } catch (IllegalStateException ignored) {} }).build(); am.requestAudioFocus(foco); }
        else if (mudo) largarFoco();
    }
    private void largarFoco() { AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE); if (foco != null && am != null) am.abandonAudioFocusRequest(foco); foco = null; }
    void soltar() {
        quer = false; pronto = false; boolean tinha = quadro; quadro = false; MediaPlayer m = mp; mp = null; largarFoco();
        if (m != null) { m.setOnPreparedListener(null); m.setOnErrorListener(null); try { m.setSurface(null); } catch (IllegalStateException ignored) {} m.release(); }
        if (tinha) mudou.run();
    }
    private void ajustar(int w, int h) {
        if (w <= 0 || h <= 0 || getWidth() <= 0) return; float a = getWidth() / (float) w, b = getHeight() / (float) h, k = cobre ? Math.max(a, b) : Math.min(a, b);
        Matrix m = new Matrix(); m.setScale(w * k / getWidth(), h * k / getHeight(), getWidth() / 2f, getHeight() / 2f); setTransform(m);
    }
    @Override public void onSurfaceTextureAvailable(SurfaceTexture s, int w, int h) { sup = new Surface(s); abrir(); }
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture s, int w, int h) { if (mp != null && pronto) ajustar(mp.getVideoWidth(), mp.getVideoHeight()); }
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture s) { soltar(); if (sup != null) sup.release(); sup = null; return true; }
    @Override public void onSurfaceTextureUpdated(SurfaceTexture s) { if (!quadro && mp != null && pronto) { quadro = true; mudou.run(); } }
}
