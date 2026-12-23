package br.com.helpfloripa.app;

import java.util.Collection;

/**
 * Saída do som da ligação: "alto" (alto-falante), "fone" (telefone no ouvido), "bluetooth" e "fio". Contas separadas para o
 * teste. A escolha é sempre da pessoa: o botão mostra o que ela escolheu, e só muda sozinho quando um fone entra ou sai.
 */
final class SaidaDoSom {
    private SaidaDoSom() {}
    /** Ao começar: um fone conectado ganha; senão alto-falante no vídeo e telefone na voz. */
    static String inicial(boolean video, Collection<String> tem) {
        if (tem.contains("bluetooth")) return "bluetooth";
        if (tem.contains("fio")) return "fio";
        return video || !tem.contains("fone") ? "alto" : "fone"; // tablet não tem o telefone do ouvido
    }
    /** A escolha ainda existe? O fone que saiu devolve o som para o lugar de antes. */
    static String vale(String escolha, boolean comCamera, Collection<String> tem) {
        return escolha != null && tem.contains(escolha) ? escolha : inicial(comCamera, tem);
    }
    /** Toque no botão sem nenhum fone: alterna alto-falante e telefone. */
    static String alternar(String agora) { return "alto".equals(agora) ? "fone" : "alto"; }
    /** Com fone conectado são três ou mais saídas: o botão abre a lista. */
    static boolean precisaLista(Collection<String> tem) { return tem.contains("bluetooth") || tem.contains("fio"); }
    static String nome(String s) {
        return "alto".equals(s) ? "Alto-falante" : "bluetooth".equals(s) ? "Bluetooth" : "fio".equals(s) ? "Fone" : "Telefone";
    }
}
