package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import android.app.Instrumentation;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.view.View;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;
import org.junit.runner.RunWith;

/** A abertura parada (já entrado): a ponte no meio, igual à da abertura do sistema, e o nome embaixo. Fotos em files/telas. */
@RunWith(AndroidJUnit4.class)
public class AberturaNoAparelhoTest {
    private final Instrumentation ins = InstrumentationRegistry.getInstrumentation();

    private void guardar(Bitmap b, String nome) throws Exception {
        File p = new File(ins.getTargetContext().getFilesDir(), "telas"); p.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(p, nome + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    /** Caixa (esquerda, topo, direita, base) do que não é fundo entre as linhas a e b. */
    private int[] caixa(Bitmap b, int a, int z, int fundo) {
        int[] r = { b.getWidth(), b.getHeight(), 0, 0 };
        for (int y = a; y < z; y += 2) for (int x = 0; x < b.getWidth(); x += 2) if (b.getPixel(x, y) != fundo) { r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); }
        return r;
    }

    @Test public void parada() throws Exception {
        android.app.Activity act = ins.startActivitySync(new Intent(ins.getTargetContext(), GaleriaActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        int w = 720, h = 1600; float d = act.getResources().getDisplayMetrics().density;
        int fundo = Abertura.temaEscuro(act) ? Color.BLACK : Color.WHITE;
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Abertura[] v = { null };
        ins.runOnMainSync(() -> { v[0] = new Abertura(act, true); v[0].measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v[0].layout(0, 0, w, h); v[0].doFrame(0); });
        Thread.sleep(600);
        ins.runOnMainSync(() -> v[0].draw(new Canvas(b)));
        guardar(b, "abertura-parada");
        int[] p = caixa(b, 0, h * 3 / 4, fundo), n = caixa(b, h * 3 / 4, h, fundo);
        assertTrue("ponte no meio e do tamanho certo", Math.abs((p[0] + p[2]) / 2 - w / 2) <= 4 && Math.abs((p[1] + p[3]) / 2 - h / 2) <= 6 && Math.abs((p[2] - p[0]) - Abertura.LARGURA_PARADA * d) <= 14);
        assertTrue("nome embaixo, no meio", n[2] > n[0] && Math.abs((n[0] + n[2]) / 2 - w / 2) <= 6);
        // O ícone da abertura do sistema (288 dp) tem a ponte com a mesma largura: a troca de uma para a outra não pula.
        int lado = Math.round(288 * d); Bitmap s = Bitmap.createBitmap(lado, lado, Bitmap.Config.ARGB_8888); s.eraseColor(fundo);
        Drawable m = act.getDrawable(R.drawable.abertura_marca); m.setBounds(0, 0, lado, lado); m.draw(new Canvas(s)); guardar(s, "abertura-sistema");
        int[] q = caixa(s, 0, lado, fundo);
        assertEquals("mesma largura da ponte", p[2] - p[0], q[2] - q[0], 8);
        ins.runOnMainSync(act::finish);
    }
}
