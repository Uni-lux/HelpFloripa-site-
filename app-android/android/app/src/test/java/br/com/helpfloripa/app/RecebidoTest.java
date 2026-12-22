package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

/** O que o app aceita do "Compartilhar" de outros apps (./gradlew testDebugUnitTest). */
public class RecebidoTest {
    private static final String P = "br.com.helpfloripa.app";

    @Test public void soArquivoDeOutroApp() {
        assertTrue(Recebido.aceita("content", "media", P));
        assertTrue(Recebido.aceita("content", "10@media", P));
        assertFalse(Recebido.aceita("file", "", P));
        assertFalse(Recebido.aceita("file", "media", P));
        assertFalse(Recebido.aceita("https", "site.com", P));
        assertFalse(Recebido.aceita(null, null, P));
        // Um app mal-intencionado apontando para os nossos arquivos.
        assertFalse(Recebido.aceita("content", P + ".fileprovider", P));
        assertFalse(Recebido.aceita("content", "0@" + P + ".fileprovider", P));
        assertFalse(Recebido.aceita("content", "BR.com.helpfloripa.app.fileprovider", P));
    }

    @Test public void soFotoVideoEDocumento() {
        assertEquals(1, Recebido.tipo("image/jpeg"));
        assertEquals(1, Recebido.tipo("IMAGE/HEIC"));
        assertEquals(2, Recebido.tipo("video/mp4"));
        assertEquals(0, Recebido.tipo("image/svg+xml"));
        assertEquals(3, Recebido.tipo("application/pdf"));
        assertEquals(3, Recebido.tipo("application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
        for (String m : new String[] { "application/vnd.android.package-archive", "application/zip", "text/html", "application/msword", "application/vnd.ms-excel.sheet.macroEnabled.12", "application/x-msdownload" })
            assertEquals(m, 0, Recebido.tipo(m));
        assertEquals("a.pdf", Recebido.nomeDoc("a.pdf", "application/pdf"));
        assertEquals("a.exe.pdf", Recebido.nomeDoc("a.exe", "application/pdf"));
        assertEquals("arquivo.docx", Recebido.nomeDoc("", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
        assertEquals("application/pdf", Recebido.pelaExtensao("X.PDF"));
        assertEquals(null, Recebido.pelaExtensao("x.apk"));
        assertEquals(0, Recebido.tipo(null));
        assertTrue(Recebido.fotoComum("image/PNG"));
        assertFalse(Recebido.fotoComum("image/heic"));
    }

    @Test public void textoELink() {
        assertEquals("Receita\nhttps://a.com/x", Recebido.juntarTexto("Receita", "https://a.com/x"));
        assertEquals("Veja https://a.com", Recebido.juntarTexto("Receita", "Veja https://a.com"));
        assertEquals("Só o título", Recebido.juntarTexto("Só o título", null));
        assertEquals("", Recebido.juntarTexto(null, "  "));
        String longo = new String(new char[Recebido.MAX_TEXTO - 1]).replace('\0', 'a') + "\uD83D\uDE00fim";
        assertEquals(Recebido.MAX_TEXTO - 1, Recebido.juntarTexto(null, longo).length());
    }

    @Test public void nomeEId() {
        assertEquals(".._.._x.jpg", Recebido.nomeLimpo("../../x.jpg", "f"));
        assertEquals("f", Recebido.nomeLimpo(null, "f"));
        assertTrue(Recebido.idValido("123e4567-e89b-12d3-a456-426614174000"));
        assertFalse(Recebido.idValido("../escolhidas"));
        assertFalse(Recebido.idValido(null));
    }
}
