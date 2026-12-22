package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import org.junit.Test;

/** Foto de perfil nas notificações e nas telas de ligação: nunca abre uma imagem gigante. */
public class NotificadorTest {
    @Test public void fotoNormalReduzida() {
        assertEquals(1, Notificador.reducao(300, 300));
        assertEquals(2, Notificador.reducao(640, 640));
        assertEquals(4, Notificador.reducao(1080, 1350));
        assertEquals(8, Notificador.reducao(4000, 3000));
    }
    @Test public void fotoGiganteNaoAbre() {
        assertEquals(0, Notificador.reducao(20000, 20000));
        assertEquals(0, Notificador.reducao(60000, 60000)); // passa do limite dos números inteiros
        assertEquals(0, Notificador.reducao(-1, -1));       // não é imagem
    }
}
