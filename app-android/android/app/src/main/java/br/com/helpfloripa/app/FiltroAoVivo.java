package br.com.helpfloripa.app;

import android.graphics.SurfaceTexture;
import android.opengl.EGL14;
import android.opengl.EGLExt;
import android.opengl.EGLSurface;
import android.os.Handler;
import android.os.HandlerThread;
import android.view.Surface;
import androidx.camera.core.CameraEffect;
import androidx.camera.core.SurfaceOutput;
import androidx.camera.core.SurfaceProcessor;
import androidx.camera.core.SurfaceRequest;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;

/**
 * O filtro na imagem da câmera ao vivo E no vídeo gravado: a CameraX manda cada quadro para cá (SurfaceProcessor) e recebe ele
 * pintado de volta. Trocar de filtro é instantâneo (só muda `filtro`). Qualquer falha chama `falhou` uma vez: a câmera
 * continua sem os filtros ao vivo.
 */
final class FiltroAoVivo implements SurfaceProcessor {
    static final class Efeito extends CameraEffect { Efeito(int alvos, FiltroAoVivo f) { super(alvos, f.fila, f, e -> f.erro(e)); } }

    volatile Filtro filtro = Filtro.TODOS[0];
    private final HandlerThread linha = new HandlerThread("hf-filtro"); private final Handler h; final Executor fila; private final Runnable falhou;
    private Filtro.Placa placa; private Filtro.Pintor pintor; private final Map<SurfaceOutput, EGLSurface> saidas = new HashMap<>(); private SurfaceTexture atual; private boolean fim, caiu;

    FiltroAoVivo(Runnable falhou) {
        this.falhou = falhou; linha.start(); h = new Handler(linha.getLooper()); fila = r -> { if (!h.post(r)) throw new RejectedExecutionException("filtro"); };
        h.post(() -> { try { placa = new Filtro.Placa(1, 1); pintor = new Filtro.Pintor(true); } catch (RuntimeException e) { erro(e); } });
    }
    private void erro(Throwable e) { android.util.Log.w("HFCamera", "filtro ao vivo", e); if (!caiu) { caiu = true; falhou.run(); } }

    @Override public void onInputSurface(SurfaceRequest q) {
        if (fim || caiu || pintor == null) { q.willNotProvideSurface(); return; }
        placa.usar(placa.nada); final int t = pintor.textura(); final SurfaceTexture st = new SurfaceTexture(t); final float[] m = new float[16], sai = new float[16];
        st.setDefaultBufferSize(q.getResolution().getWidth(), q.getResolution().getHeight()); final Surface s = new Surface(st); atual = st;
        q.provideSurface(s, fila, r -> { st.setOnFrameAvailableListener(null); st.release(); s.release(); if (atual == st) atual = null; if (!fim) { placa.usar(placa.nada); android.opengl.GLES20.glDeleteTextures(1, new int[] { t }, 0); } });
        st.setOnFrameAvailableListener(x -> {
            if (fim || caiu || atual != st) return;
            try {
                placa.usar(placa.nada); st.updateTexImage(); st.getTransformMatrix(m);
                for (Map.Entry<SurfaceOutput, EGLSurface> o : saidas.entrySet()) {
                    o.getKey().updateTransformMatrix(sai, m); if (!placa.usar(o.getValue())) continue; // a tela fechou neste instante
                    pintor.pintar(filtro, t, sai, o.getKey().getSize().getWidth(), o.getKey().getSize().getHeight());
                    EGLExt.eglPresentationTimeANDROID(placa.d, o.getValue(), st.getTimestamp()); EGL14.eglSwapBuffers(placa.d, o.getValue());
                }
            } catch (RuntimeException e) { erro(e); }
        }, h);
    }
    @Override public void onOutputSurface(SurfaceOutput o) {
        if (fim || caiu || pintor == null) { o.close(); return; }
        Surface s = o.getSurface(fila, ev -> { EGLSurface e = saidas.remove(o); if (e != null && !fim) { placa.usar(placa.nada); EGL14.eglDestroySurface(placa.d, e); } o.close(); });
        EGLSurface e = EGL14.eglCreateWindowSurface(placa.d, placa.cfg, s, new int[] { EGL14.EGL_NONE }, 0);
        if (e == null || e == EGL14.EGL_NO_SURFACE) { o.close(); erro(new IllegalStateException("superfície")); return; }
        saidas.put(o, e);
    }
    /** Depois de soltar a câmera (unbindAll). A linha espera os últimos avisos da CameraX antes de fechar. */
    void soltar() {
        h.postDelayed(() -> {
            fim = true; for (Map.Entry<SurfaceOutput, EGLSurface> o : saidas.entrySet()) { EGL14.eglDestroySurface(placa.d, o.getValue()); o.getKey().close(); } saidas.clear();
            if (placa != null) placa.soltar(); h.postDelayed(linha::quitSafely, 3000);
        }, 1000);
    }
}
