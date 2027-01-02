package br.com.helpfloripa.app;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

/**
 * Contas da espera de pedidos (LocalVivoServico), iguais às de corridas-base.js e entregador.js: mudou uma, mudar a outra.
 * Sem nada do Android, para o teste comparar com a página (_testes/t-espera-app.mjs).
 */
final class EsperaCorridas {
    private EsperaCorridas() {}
    static final long VALIDADE = 40 * 60000L;
    private static final String B32 = "0123456789bcdefghjkmnpqrstuvwxyz";

    static String geohash(double lat, double lng, int prec) {
        double a0 = -90, a1 = 90, o0 = -180, o1 = 180; int bit = 0, ch = 0; boolean par = true;
        StringBuilder s = new StringBuilder();
        while (s.length() < prec) {
            if (par) { double m = (o0 + o1) / 2; if (lng >= m) { ch = (ch << 1) | 1; o0 = m; } else { ch <<= 1; o1 = m; } }
            else { double m = (a0 + a1) / 2; if (lat >= m) { ch = (ch << 1) | 1; a0 = m; } else { ch <<= 1; a1 = m; } }
            par = !par;
            if (++bit == 5) { s.append(B32.charAt(ch)); bit = 0; ch = 0; }
        }
        return s.toString();
    }
    static List<String> vizinhos(double lat, double lng) {
        double dLng = 360 / Math.pow(2, 10), dLat = 180 / Math.pow(2, 10);
        LinkedHashSet<String> s = new LinkedHashSet<>();
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
            s.add(geohash(Math.max(-89.9, Math.min(89.9, lat + i * dLat)), ((lng + j * dLng + 540) % 360) - 180, 4));
        return new ArrayList<>(s);
    }
    static double km(double lat1, double lng1, double lat2, double lng2) {
        double r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2), b = Math.sin((lng2 - lng1) * r / 2);
        return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a * a + Math.cos(lat1 * r) * Math.cos(lat2 * r) * b * b)));
    }
    static boolean noBrasil(double lat, double lng) { return lat >= -34 && lat <= 6 && lng >= -75 && lng <= -28; }

    /** Um pedido que está procurando (só o que o documento público tem: a região, nunca o endereço). */
    static final class Pedido {
        String id = "", cliente = "", paraId = "", veiculo = "", servico = "", origem = "", destino = "";
        double lat, lng, valor, raio; long desde;
    }
    /** Mesmas condições de pedidosValidos() da página. `lat` NaN = ainda sem posição: só o chamado direto vale. */
    static boolean serve(Pedido p, String uid, String veiculo, List<String> servicos, double lat, double lng, long agora) {
        boolean direto = !p.paraId.isEmpty() && p.paraId.equals(uid);
        if (p.cliente.equals(uid) || (!p.paraId.isEmpty() && !direto)) return false;
        if (p.desde > 0 && agora - p.desde > VALIDADE) return false;
        if (!p.veiculo.equals(veiculo) || !servicos.contains(p.servico)) return false;
        return direto || (!Double.isNaN(lat) && km(lat, lng, p.lat, p.lng) <= (p.raio > 0 ? p.raio : 5));
    }
    static String reais(double v) { return "R$ " + String.format(new Locale("pt", "BR"), "%,.2f", v); }
    static String textoKm(double km) {
        if (km < 1) return Math.round(km * 1000) + " m";
        return String.format(new Locale("pt", "BR"), km < 10 ? "%.1f km" : "%.0f km", km);
    }
    static String titulo(Pedido p, String uid) { return (p.paraId.equals(uid) ? "Chamado direto para você" : "corrida".equals(p.servico) ? "Corrida nova" : "Entrega nova") + " · " + reais(p.valor); }
    /** "1,2 km até você chegar · Centro → Trindade" */
    static String texto(Pedido p, double lat, double lng) {
        String de = p.origem.replaceFirst("^Região d[eo] ", ""), para = p.destino.replaceFirst("^Região d[eo] ", "");
        String rota = de.isEmpty() || para.isEmpty() ? de + para : de + " → " + para;
        if (Double.isNaN(lat)) return rota;
        String d = textoKm(km(lat, lng, p.lat, p.lng) * 1.3) + " até você chegar";
        return rota.isEmpty() ? d : d + " · " + rota;
    }
}
