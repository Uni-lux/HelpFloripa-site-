package br.com.helpfloripa.app;

import static org.junit.Assert.*;
import org.junit.Test;

/** Onde fica a imagem da câmera em cada tamanho de tela (px): { largura, altura, x, y, altura das abas }. */
public class CameraTest {
    @Test public void celularComprido() { // 720 × 1612 (o do dono): de ponta a ponta, encostada no alto
        assertArrayEquals(new int[] { 720, 1280, 0, 0, 236 }, CameraActivity.medidas(720, 1612, 80, 96, 112, 104, true));
        assertArrayEquals(new int[] { 720, 960, 0, 184, 236 }, CameraActivity.medidas(720, 1612, 80, 96, 112, 104, false));
    }
    @Test public void celularCurtoETablet() {
        assertArrayEquals(new int[] { 720, 1280, 0, 0, 112 }, CameraActivity.medidas(720, 1280, 48, 0, 112, 104, true)); // 9:16: as abas ficam por cima
        int[] t = CameraActivity.medidas(1600, 2000, 48, 0, 112, 104, true); assertEquals(2000, t[1]); assertEquals(1125, t[0]); assertEquals(237, t[2]);
        for (int[] w : new int[][] { { 720, 1280 }, { 1080, 2400 }, { 1600, 2000 }, { 720, 1600 } }) for (boolean emPe : new boolean[] { true, false }) { int[] m = CameraActivity.medidas(w[0], w[1], 60, 60, 112, 104, emPe); assertTrue(m[3] >= 0 && m[3] + m[1] <= w[1] - 60 && m[0] <= w[0]); }
    }
    @Test public void filtrosDoFlash() { assertEquals(10, Filtro.TODOS.length); assertEquals("Original", Filtro.TODOS[0].nome); assertEquals("P&B", Filtro.TODOS[9].nome); }
}
