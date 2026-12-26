package br.com.helpfloripa.app;

import static org.junit.Assert.*;
import org.junit.Test;

public class EditorContasTest {
    @Test public void cartaoCabeNaTela() {
        assertArrayEquals(new int[]{0, 0, 360, 640}, EditorContas.cartao(360, 780, 64)); // celular comprido: de ponta a ponta
        int[] c = EditorContas.cartao(360, 600, 64); assertEquals(536, c[3]); assertEquals(301, c[2]); assertEquals(29, c[0]);
        c = EditorContas.cartao(800, 1200, 64); assertTrue(c[2] < 800 && c[3] == 1136); // tablet
    }
    @Test public void figurinhaNaoSaiDoCartao() {
        float[] p = EditorContas.limitar("fig", -1, 2, 100, 40, 360, 640, 1); assertEquals((50 + 6) / 360f, p[0], .001); assertEquals(1 - 26 / 640f, p[1], .001);
        p = EditorContas.limitar("in", .5f, 0, 260, 200, 360, 640, 1); assertEquals(.11f + 100 / 640f, p[1], .001);
        p = EditorContas.limitar("in", 0, .5f, 500, 200, 360, 640, 1); assertEquals(.5f, p[0], .001); // maior que o cartão: no meio
        p = EditorContas.limitar("tx", 5, .5f, 300, 40, 360, 640, 1); assertTrue(p[0] < 1 && p[0] > .8f);
    }
    @Test public void fotoNaoDeixaFundo() { assertArrayEquals(new float[]{0, 0}, EditorContas.foto(50, 50, 1, 900, 1600, 360, 640), .01f); assertArrayEquals(new float[]{180, -320}, EditorContas.foto(900, -900, 2, 900, 1600, 360, 640), .01f); }
    @Test public void giro() { assertEquals(0, EditorContas.giro(3), 0); assertEquals(-170, EditorContas.giro(190), .1); assertEquals(170, EditorContas.giro(-190), .1); assertEquals(-90, EditorContas.giro(-90), .1); }
    @Test public void toqueNaFigurinhaGirada() { assertTrue(EditorContas.dentro(100, 140, 100, 100, 100, 20, 90, 0)); assertFalse(EditorContas.dentro(140, 100, 100, 100, 100, 20, 90, 0)); assertTrue(EditorContas.dentro(100, 115, 100, 100, 100, 20, 0, 6)); }
    @Test public void arroba() { assertEquals("bru", EditorContas.arroba("oi @bru", 7)); assertEquals("", EditorContas.arroba("@", 1)); assertNull(EditorContas.arroba("ana@bru", 7)); assertNull(EditorContas.arroba("@bru tudo", 9)); assertEquals("b", EditorContas.arroba("@bru", 2)); }
}
