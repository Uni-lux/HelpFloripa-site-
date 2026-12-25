package br.com.helpfloripa.app;

import static org.junit.Assert.*;
import java.util.Calendar;
import org.junit.Test;

public class MsgTextosTest {
    private static long em(int a, int m, int d, int h, int min) { Calendar c = Calendar.getInstance(); c.clear(); c.set(a, m - 1, d, h, min); return c.getTimeInMillis(); }
    @Test public void nomes() {
        assertEquals("Bianca Dantas", MsgTextos.nomeCurto("Bianca suelane da Silva Dantas"));
        assertEquals("Ana Souza", MsgTextos.nomeCurto(" Ana  maria souza "));
        assertEquals("Usuário", MsgTextos.nomeCurto(null)); assertEquals("Usuário", MsgTextos.nomeCurto("\u202E\u200B"));
        assertEquals("joao", MsgTextos.semAcento("João"));
    }
    @Test public void horas() {
        long agora = em(2026, 12, 23, 15, 0);
        assertEquals("09:05", MsgTextos.quando(em(2026, 12, 23, 9, 5), agora)); assertEquals("Ontem", MsgTextos.quando(em(2026, 12, 22, 23, 59), agora));
        assertEquals("sáb", MsgTextos.quando(em(2026, 12, 19, 10, 0), agora)); assertEquals("01/12/26", MsgTextos.quando(em(2026, 12, 1, 10, 0), agora));
        assertEquals("Ontem", MsgTextos.quando(em(2025, 12, 31, 10, 0), em(2026, 1, 1, 8, 0))); assertEquals("", MsgTextos.quando(0, agora));
    }
    private static void previa(String t, String ic, String tx, String tom) { MsgTextos.Previa p = MsgTextos.previa(t); assertEquals(t, ic, p.icone); assertEquals(t, tx, p.texto); assertEquals(t, tom, p.tom); }
    private static void minha(String t, String a, String x) { String[] m = MsgTextos.minha(t); assertEquals(t, a, m[0]); assertEquals(t, x, m[1]); }
    @Test public void quemMandou() {
        minha("oi", "Você: ", "oi"); minha("Foto", "Você: ", "Foto"); minha("Respondeu ao seu flash: kkk", "", "Você respondeu ao flash: kkk"); minha("Reagiu ao seu flash: 🔥", "", "Você reagiu ao flash: 🔥");
        minha("Repostou seu flash", "", "Você repostou o flash"); minha("Mencionou você no flash", "", "Você mencionou no flash"); minha("Respondeu tudo", "Você: ", "Respondeu tudo");
    }
    @Test public void previas() {
        previa("Foto", "imagem", "Foto", ""); previa("Foto nova da casa", "", "Foto nova da casa", ""); previa("📞 Chamada de voz perdida", "telefone", "Chamada de voz perdida", "perdida");
        previa("Mensagem de voz (0:12)", "mic", "Mensagem de voz (0:12)", ""); previa("Pix: R$ 50,00", "pix", "Pix: R$ 50,00", ""); previa("Pixinguinha", "", "Pixinguinha", "");
        previa("Mensagem apagada", "bloquear", "Mensagem apagada", "apagada"); previa("  ", "", "Nova conversa", "nova"); previa("Pedido de avaliação", "estrela", "Pedido de avaliação", ""); previa("Pedido: Entregue", "pedido", "Pedido: Entregue", "");
        StringBuilder z = new StringBuilder("a"); for (int i = 0; i < 5000; i++) z.append('\u0301'); assertTrue(MsgTextos.previa(z.toString()).texto.length() < 6);
    }
    @Test public void arquivadas() {
        assertTrue(MsgTextos.arquivada(100, false, 90)); assertFalse("chegou mensagem depois: volta", MsgTextos.arquivada(100, false, 110));
        assertTrue("silenciada continua guardada", MsgTextos.arquivada(100, true, 110)); assertFalse(MsgTextos.arquivada(0, true, 110));
    }
    @Test public void chamadas() {
        assertEquals("2 min 05 s", MsgTextos.situacao(true, "encerrada", 1000, 126000).estado); assertEquals("1 h", MsgTextos.duracao(3600)); assertEquals("2 min", MsgTextos.duracao(120));
        assertTrue(MsgTextos.situacao(false, "chamando", 0, 0).perdida); assertTrue(MsgTextos.situacao(false, "cancelada", 0, 0).perdida); assertFalse(MsgTextos.situacao(false, "recusada", 0, 0).perdida);
        assertEquals("Sem resposta", MsgTextos.situacao(true, "perdida", 0, 0).estado); assertEquals("Não conectou", MsgTextos.situacao(true, "encerrada", 0, 0).estado);
    }
    @Test public void icones() { for (String[] t : MsgTextos.TIPOS) assertTrue(t[3], IconesMsg.TODOS.containsKey(t[3])); }
}
