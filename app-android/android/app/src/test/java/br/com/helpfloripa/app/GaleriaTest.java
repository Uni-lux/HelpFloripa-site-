package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import org.junit.Test;

/** Galeria do app: nome dos álbuns em português e duração dos vídeos. */
public class GaleriaTest {
    @Test public void nomesDosAlbuns() {
        assertEquals("Câmera", GaleriaActivity.nomeAlbum("Camera")); assertEquals("Capturas de tela", GaleriaActivity.nomeAlbum("Screenshots"));
        assertEquals("Praia 2026", GaleriaActivity.nomeAlbum("Praia 2026")); assertEquals("Outras", GaleriaActivity.nomeAlbum(null)); assertEquals("Outras", GaleriaActivity.nomeAlbum(" ")); assertEquals("Outras", GaleriaActivity.nomeAlbum("0"));
    }
    @Test public void duracao() { assertEquals("0:07", TelaMidia.duracao(7000)); assertEquals("1:05", TelaMidia.duracao(65000)); assertEquals("1:02:03", TelaMidia.duracao(3723000)); assertEquals("0:00", TelaMidia.duracao(-5)); }
}
