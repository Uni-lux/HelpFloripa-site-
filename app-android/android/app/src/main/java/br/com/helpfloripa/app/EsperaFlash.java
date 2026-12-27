package br.com.helpfloripa.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import java.io.InputStream;

/**
 * Da câmera (ou da galeria) direto para o editor do Flash, como nos stories (26/12/2026, vídeo do dono: "passa primeiro pelo Diário para depois ir
 * para editar"): a foto escolhida fica na tela, no mesmo lugar em que o editor vai desenhá-la, desde que a câmera fecha até o editor estar com ela.
 * Quem tira: o EditorFlash quando mostra a foto, a página (CriarPlugin.pronto) quando o editor é o dela, o voltar do celular ou o prazo.
 */
final class EsperaFlash extends FrameLayout {
    @SuppressLint("StaticFieldLeak") private static EsperaFlash atual; // sai da tela (e daqui) em tirar()
    private static Bitmap guardada; private static boolean video; private static int quantas = 1;
    private static final Handler H = new Handler(Looper.getMainLooper());

    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG); private final Matrix m = new Matrix(); private Bitmap foto; private final int baixo; private final ProgressBar roda;
    EsperaFlash(Context c, Bitmap b, int n) {
        super(c); foto = b; float dp = getResources().getDisplayMetrics().density; baixo = Math.round((n > 1 ? 132 : 64) * dp); // com várias fotos o editor tem a fileira delas embaixo
        setBackgroundColor(0xFF000000); setWillNotDraw(false); setClickable(true); setOutlineProvider(null); setContentDescription("Abrindo o editor do flash");
        roda = new ProgressBar(c); roda.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(0xCCFFFFFF)); roda.setVisibility(INVISIBLE); int l = Math.round(34 * dp); addView(roda, new LayoutParams(l, l, Gravity.CENTER));
        postDelayed(() -> roda.setVisibility(VISIBLE), 900); // só se demorar (vídeo grande)
    }
    void foto(Bitmap b) { foto = b; invalidate(); }
    /** O mesmo enquadramento do EditorPalco (a foto cobre o cartão, no meio). */
    @Override protected void onDraw(Canvas c) {
        super.onDraw(c); Bitmap b = foto; if (b == null || b.isRecycled()) return; int[] r = EditorContas.cartao(getWidth(), getHeight(), baixo);
        float s = Math.max(r[2] / (float) b.getWidth(), r[3] / (float) b.getHeight()); m.setScale(s, s); m.postTranslate(r[0] + (r[2] - b.getWidth() * s) / 2, r[1] + (r[3] - b.getHeight() * s) / 2);
        c.save(); c.clipRect(r[0], r[1], r[0] + r[2], r[1] + r[3]); c.drawBitmap(b, m, p); c.restore();
    }

    /** A câmera ou a galeria está fechando: o que mostrar enquanto isso (null = tela preta). */
    static void guardar(Bitmap b, boolean ehVideo, int n) { guardada = b; video = ehVideo; quantas = n; }
    /** Antes de a tela do app aparecer de novo. */
    static void abrir(Activity a) {
        tirar(false); ViewGroup raiz = a.findViewById(android.R.id.content); if (raiz == null) return;
        EsperaFlash e = atual = new EsperaFlash(a, guardada, quantas); guardada = null; e.setTranslationZ(2 * a.getResources().getDisplayMetrics().density);
        raiz.addView(e, new FrameLayout.LayoutParams(-1, -1)); H.postDelayed(PRAZO, video ? 45000 : 12000);
    }
    private static final Runnable PRAZO = () -> tirar(true);
    /** O editor já tem a foto; no vídeo, um instante a mais (quem toca é a página, embaixo). */
    static void pronto(boolean ehVideo) { EsperaFlash e = atual; if (e != null) e.postDelayed(() -> { if (atual == e) tirar(true); }, ehVideo ? 350 : 32); }
    static boolean aberta() { return atual != null; }
    static void tirar(boolean aosPoucos) {
        H.removeCallbacks(PRAZO); EsperaFlash e = atual; atual = null; if (e == null) return; e.setClickable(false);
        Runnable fim = () -> { if (e.getParent() != null) ((ViewGroup) e.getParent()).removeView(e); e.foto = null; };
        if (aosPoucos) { e.animate().alpha(0).setDuration(120).start(); e.postDelayed(fim, 140); } else fim.run();
    }

    /** A foto já de pé, ou um quadro do vídeo, até este tamanho. Fora da linha da tela. */
    static Bitmap ler(Context c, Uri u, boolean ehVideo, int lado) {
        try {
            if (ehVideo) {
                MediaMetadataRetriever r = new MediaMetadataRetriever();
                try { r.setDataSource(c, u); return Build.VERSION.SDK_INT >= 27 ? r.getScaledFrameAtTime(0, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, lado, lado) : r.getFrameAtTime(0); } finally { r.release(); }
            }
            if (Build.VERSION.SDK_INT >= 28) return ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.getContentResolver(), u), (d, info, s) -> { d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE); float k = lado / (float) Math.max(info.getSize().getWidth(), info.getSize().getHeight()); if (k < 1) d.setTargetSize(Math.max(1, Math.round(info.getSize().getWidth() * k)), Math.max(1, Math.round(info.getSize().getHeight() * k))); });
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; try (InputStream i = c.getContentResolver().openInputStream(u)) { BitmapFactory.decodeStream(i, null, o); }
            o.inSampleSize = 1; while (Math.max(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= lado) o.inSampleSize *= 2; o.inJustDecodeBounds = false; try (InputStream i = c.getContentResolver().openInputStream(u)) { return BitmapFactory.decodeStream(i, null, o); }
        } catch (Exception | OutOfMemoryError e) { return null; }
    }
}
