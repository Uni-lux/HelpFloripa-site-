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

    @Test public void toqueDeQuemChama() {
        short[] s = SomChamando.onda(true), m = SomChamando.onda(false);
        assertEquals("5 segundos: 1 tocando e 4 calado", 80000, s.length);
        int pico = 0; for (int i = 0; i < 16000; i++) pico = Math.max(pico, Math.abs(s[i]));
        assertTrue(pico > 9000 && pico < 14000);
        assertTrue("começa e termina sem estalo", Math.abs(s[1]) < 200 && Math.abs(s[15999]) < 200);
        for (int i = 16000; i < s.length; i++) assertEquals(0, s[i]);
        for (short x : m) assertEquals(0, x);
    }
    @Test public void recusarBalancaEPara() {
        assertEquals(0, ChamadaActivity.balanco(.1f, .25f, .47f), 0); assertEquals(0, ChamadaActivity.balanco(.6f, .25f, .47f), 0);
        float maior = 0; for (float g = .25f; g < .47f; g += .001f) maior = Math.max(maior, Math.abs(ChamadaActivity.balanco(g, .25f, .47f)));
        assertTrue(maior > .7f && maior <= 1);
    }
    /** Arrastar para desligar: mais da metade do caminho; toque ou arrasto curto, não. */
    @org.junit.Test public void arrastarParaDesligar() {
        org.junit.Assert.assertFalse(EstiloLigacao.desliga(0, 300)); org.junit.Assert.assertFalse(EstiloLigacao.desliga(150, 300));
        org.junit.Assert.assertTrue(EstiloLigacao.desliga(170, 300)); org.junit.Assert.assertFalse(EstiloLigacao.desliga(50, 0));
    }
}
