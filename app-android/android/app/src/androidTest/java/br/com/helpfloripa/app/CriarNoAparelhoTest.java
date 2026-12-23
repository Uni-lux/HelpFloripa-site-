package br.com.helpfloripa.app;

import static org.junit.Assert.*;

import android.content.Context;
import android.net.Uri;
import androidx.core.content.FileProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.nio.file.Files;
import java.util.Arrays;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/** A foto tirada na câmera do app vai para a pasta que a página lê, e a de antes some (Recebido.copiarNossos). Roda num Android. */
@RunWith(AndroidJUnit4.class)
public class CriarNoAparelhoTest {
    private final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();

    private File foto(byte[] b) throws Exception {
        File d = new File(new File(c.getCacheDir(), EscolhaMidia.PASTA), java.util.UUID.randomUUID().toString()); assertTrue(d.mkdirs());
        File f = new File(d, "foto.jpg"); Files.write(f.toPath(), b); return f;
    }
    private Uri uri(File f) { return FileProvider.getUriForFile(c, c.getPackageName() + ".fileprovider", f); }

    @Test public void fotoDaCamera() throws Exception {
        android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(40, 60, android.graphics.Bitmap.Config.ARGB_8888);
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); b.compress(android.graphics.Bitmap.CompressFormat.JPEG, 90, o);
        File f = foto(o.toByteArray()), g = foto(o.toByteArray());
        Recebido.Resultado r = Recebido.copiarNossos(c, Arrays.asList(uri(f), uri(g)));
        assertEquals(2, r.entraram); assertFalse(r.vazio()); assertTrue(Recebido.idValido(r.id));
        File p = Recebido.pasta(c, r.id);
        assertArrayEquals(o.toByteArray(), Files.readAllBytes(new File(p, "1").toPath()));
        assertEquals("image/jpeg", new JSONObject(new String(Files.readAllBytes(new File(p, "info.json").toPath()))).getJSONArray("itens").getJSONObject(0).getString("mime"));
        assertFalse(f.exists()); assertFalse(g.exists());
        Recebido.apagar(p);
    }
    @Test public void arquivoNossoPeloCompartilharContinuaRecusado() throws Exception {
        File f = foto(new byte[] { 1, 2, 3 });
        Recebido.Resultado r = Recebido.copiar(c, Arrays.asList(uri(f)), "", () -> false);
        assertEquals(0, r.entraram); assertTrue(f.exists()); f.delete();
    }
    @Test public void arquivoQueSumiuNaoTrava() throws Exception {
        File f = foto(new byte[] { 1 }); Uri u = uri(f); assertTrue(f.delete());
        assertTrue(Recebido.copiarNossos(c, Arrays.asList(u)).vazio());
    }
}
