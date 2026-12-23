package br.com.helpfloripa.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

public class SaidaDoSomTest {
    @Test public void confere() {
        assertTrue(SaidaDoSom.confere(true, "alto"));
        for (String s : new String[]{"fone", "bluetooth", "fio"}) { assertTrue(SaidaDoSom.confere(false, s)); assertFalse(SaidaDoSom.confere(true, s)); }
        assertFalse(SaidaDoSom.confere(false, "alto"));
    }
    @Test public void insisteSoLogoDepoisDoPedido() {
        assertTrue(SaidaDoSom.pedirDeNovo(900, 0));   // aviso de passagem do sistema: não desfaz a escolha
        assertFalse(SaidaDoSom.pedirDeNovo(900, 3));  // não insiste para sempre: mostra a saída de verdade
        assertFalse(SaidaDoSom.pedirDeNovo(60000, 0)); // o carro/relógio trocou no meio da conversa: aceita
    }
}
