package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

public class SaidaDoSomTest {
    private static final List<String> SEM_FONE = Arrays.asList("alto", "fone"), COM_BT = Arrays.asList("alto", "fone", "bluetooth"), COM_FIO = Arrays.asList("alto", "fio");
    @Test public void comeco() {
        assertEquals("fone", SaidaDoSom.inicial(false, SEM_FONE)); // voz: no ouvido
        assertEquals("alto", SaidaDoSom.inicial(true, SEM_FONE));  // vídeo: alto-falante
        assertEquals("bluetooth", SaidaDoSom.inicial(true, COM_BT)); // fone conectado ganha, também no vídeo
        assertEquals("fio", SaidaDoSom.inicial(false, COM_FIO));
        assertEquals("alto", SaidaDoSom.inicial(false, Arrays.asList("alto"))); // tablet
    }
    @Test public void escolhaDaPessoaFica() {
        assertEquals("alto", SaidaDoSom.vale("alto", false, COM_BT)); // escolheu o alto-falante com o fone conectado
        assertEquals("fone", SaidaDoSom.vale("fone", true, SEM_FONE));
        assertEquals("fone", SaidaDoSom.vale("bluetooth", false, SEM_FONE)); // o fone saiu no meio
        assertEquals("alto", SaidaDoSom.vale("bluetooth", true, SEM_FONE));
    }
    @Test public void botao() {
        assertEquals("alto", SaidaDoSom.alternar("fone")); assertEquals("fone", SaidaDoSom.alternar("alto"));
        assertTrue(SaidaDoSom.precisaLista(COM_BT)); assertFalse(SaidaDoSom.precisaLista(SEM_FONE));
    }
}
