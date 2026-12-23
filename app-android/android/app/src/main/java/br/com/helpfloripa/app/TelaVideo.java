package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Outline;
import android.graphics.SurfaceTexture;
import android.view.TextureView;
import android.view.View;
import android.view.ViewOutlineProvider;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.webrtc.EglBase;
import org.webrtc.EglRenderer;
import org.webrtc.GlRectDrawer;
import org.webrtc.VideoFrame;
import org.webrtc.VideoSink;

/**
 * Vídeo da ligação numa TextureView (23/12/2026): enche o espaço sem esticar, tem cantos arredondados, anda e troca de lugar com
 * animação e fica embaixo dos botões como qualquer outra peça. A tela pronta do WebRTC (SurfaceViewRenderer) é uma janela à
 * parte: cantos retos, disputa de quem fica por cima e um quadro preto ao mudar de tamanho.
 */
final class TelaVideo extends TextureView implements VideoSink, TextureView.SurfaceTextureListener {
    private final EglRenderer desenho = new EglRenderer("hf-video");
    private boolean solta;

    TelaVideo(Context c, EglBase.Context egl) {
        super(c);
        desenho.init(egl, EglBase.CONFIG_PLAIN, new GlRectDrawer());
        setSurfaceTextureListener(this);
    }
    void cantos(float raio) {
        setOutlineProvider(new ViewOutlineProvider() { @Override public void getOutline(View v, Outline o) { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), raio); } });
        setClipToOutline(raio > 0);
    }
    void espelho(boolean sim) { desenho.setMirror(sim); }
    /** Tira o último quadro (trocou quem aparece aqui: não mostra a outra pessoa por um instante). */
    void limpar() { try { desenho.clearImage(); } catch (Exception ignored) {} }
    void soltar() { if (solta) return; solta = true; desenho.release(); }

    @Override public void onFrame(VideoFrame f) { desenho.onFrame(f); }
    @Override protected void onLayout(boolean mudou, int l, int t, int r, int b) { if (b > t) desenho.setLayoutAspectRatio((r - l) / (float) (b - t)); }
    @Override public void onSurfaceTextureAvailable(SurfaceTexture s, int w, int h) { if (!solta) desenho.createEglSurface(s); }
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture s, int w, int h) {}
    @Override public void onSurfaceTextureUpdated(SurfaceTexture s) {}
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture s) {
        if (solta) return true;
        final CountDownLatch pronto = new CountDownLatch(1);
        desenho.releaseEglSurface(pronto::countDown);
        try { pronto.await(500, TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) {}
        return true;
    }
}
