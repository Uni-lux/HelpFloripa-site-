package br.com.helpfloripa.app;

import static org.junit.Assert.*;
import org.junit.Test;

/** O que entra numa publicação e num flash começados pelo app (Criar.java). */
public class CriarTest {
    @Test public void modoDaPagina() {
        assertEquals("flash", Criar.modoValido("flash"));
        for (String m : new String[] { null, "", "texto", "rascunhos", "../x" }) assertEquals("diario", Criar.modoValido(m));
    }
    @Test public void limites() {
        assertNull(Criar.porQueNao("diario", 19, 0, false)); assertNotNull(Criar.porQueNao("diario", 20, 0, false));
        assertNull(Criar.porQueNao("flash", 9, 0, false)); assertNotNull(Criar.porQueNao("flash", 10, 0, false));
        assertNull(Criar.porQueNao("flash", 0, 0, true));
    }
    @Test public void videoVaiSozinho() {
        for (String m : new String[] { "diario", "flash" }) {
            assertNotNull(Criar.porQueNao(m, 1, 0, true)); assertNotNull(Criar.porQueNao(m, 0, 1, true)); assertNotNull(Criar.porQueNao(m, 0, 1, false));
        }
    }
    @Test public void soFotoOuVideoFicaNaTela() {
        assertTrue(Criar.comFoto("diario")); assertTrue(Criar.comFoto("flash")); assertFalse(Criar.comFoto("texto")); assertFalse(Criar.comFoto("flashtexto")); assertFalse(Criar.comFoto("rascunhos"));
    }
}
