package br.com.helpfloripa.app;

/** Contas da saída do som da ligação (LigacaoNativa), separadas para o teste. Saídas: "alto", "fone" (ouvido), "bluetooth", "fio". */
final class SaidaDoSom {
    private SaidaDoSom() {}
    /** O que o sistema diz combina com a escolha da pessoa? (sem alto-falante, qualquer fone serve) */
    static boolean confere(boolean alto, String real) { return alto == "alto".equals(real); }
    /** Não combinou: logo depois de um pedido nosso, pede de novo (até 3 vezes); senão foi alguém de fora e aceita. */
    static boolean pedirDeNovo(long desdeOPedidoMs, int refeitas) { return desdeOPedidoMs < 8000 && refeitas < 3; }
}
