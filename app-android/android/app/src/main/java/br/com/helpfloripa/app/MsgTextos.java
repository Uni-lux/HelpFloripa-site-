package br.com.helpfloripa.app;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Textos e contas do Mensagens nativo, iguais aos do site (mensagens-app.js, chamadas.js). Sem Android: testado em MsgTextosTest. */
final class MsgTextos {
    private MsgTextos() {}
    static final String[][] TIPOS = { {"servicos", "Freelances", "#00adee", "maleta"}, {"delivery", "Delivery", "#ff7a1a", "pedido"}, {"lojinha", "Lojinha", "#b066ff", "loja"},
        {"imoveis", "Imóveis", "#2fbf71", "casa"}, {"saude", "Saúde", "#0fb5a6", "saude"}, {"automotivo", "Automotivo", "#f5b301", "automotivo"},
        {"comunidade", "Comunidade", "#e5487f", "comunidade"}, {"publicacao", "Publicação", "#f5b301", "feed"} };
    static final Map<String, String[]> TIPO = new HashMap<>();
    static { for (String[] t : TIPOS) TIPO.put(t[0], t); }

    static String semAcento(String s) {
        return Normalizer.normalize(s == null ? "" : s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }
    /** Tira o que inverte ou some na escrita e a pilha de sinais numa letra só (anti-trava.js). */
    static String limpar(String s) {
        if (s == null) return "";
        return s.replaceAll("[\\u00AD\\u034F\\u115F\\u1160\\u180E\\u200B\\u200E\\u200F\\u202A-\\u202E\\u2060-\\u206F\\u2800\\u3164\\uFEFF\\uFFA0]", "").replaceAll("(\\p{Mn}{3})\\p{Mn}+", "$1");
    }
    static String nomeCurto(String nome) {
        List<String> v = new ArrayList<>();
        for (String x : limpar(nome).trim().split("\\s+")) if (!x.isEmpty()) v.add(x);
        if (v.isEmpty()) return "Usuário";
        if (v.size() == 1) return v.get(0);
        String ult = v.get(v.size() - 1);
        if (v.size() > 2) {
            if (ult.toLowerCase(Locale.ROOT).matches("d[aeo]s?|e|del|van|von|di")) ult = v.get(v.size() - 2);
            if (ult.equals(ult.toLowerCase(Locale.ROOT))) ult = ult.substring(0, 1).toUpperCase(Locale.ROOT) + ult.substring(1);
        }
        return v.get(0) + " " + ult;
    }

    private static final Locale BR = new Locale("pt", "BR");
    private static Calendar cal(long t) { Calendar c = Calendar.getInstance(); c.setTimeInMillis(t); return c; }
    private static boolean mesmoDia(Calendar a, Calendar b) { return a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR); }
    static String hora(long t) { Calendar c = cal(t); return String.format(Locale.ROOT, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE)); }
    /** 0 hoje, 1 ontem, 2 outro dia. */
    private static int dia(long t, long agora) {
        Calendar c = cal(t), h = cal(agora);
        if (mesmoDia(c, h)) return 0;
        h.add(Calendar.DAY_OF_YEAR, -1);
        return mesmoDia(c, h) ? 1 : 2;
    }
    static String quando(long t, long agora) {
        if (t <= 0) return "";
        int d = dia(t, agora);
        if (d == 0) return hora(t);
        if (d == 1) return "Ontem";
        Calendar c = cal(t);
        if (agora - t < 6L * 86400000L && t <= agora) return new String[]{"dom", "seg", "ter", "qua", "qui", "sex", "sáb"}[c.get(Calendar.DAY_OF_WEEK) - 1];
        return String.format(Locale.ROOT, "%02d/%02d/%02d", c.get(Calendar.DAY_OF_MONTH), c.get(Calendar.MONTH) + 1, c.get(Calendar.YEAR) % 100);
    }
    static String diaDaChamada(long t, long agora) {
        int d = dia(t, agora);
        if (d < 2) return d == 0 ? "Hoje" : "Ontem";
        return new java.text.SimpleDateFormat("EEEE, dd 'de' MMMM", BR).format(new java.util.Date(t));
    }

    // ---------- prévia da última mensagem ----------
    static final class Previa { String icone = "", texto = "", tom = ""; } // tom: "" | nova | perdida | apagada
    private static final String[][] MARCAS = { {"📍", "local"}, {"🏠", "casa"}, {"🎥", "videochamada"}, {"📞", "telefone"}, {"⚡", "feed"}, {"💬", "chat"}, {"📷", "camera"}, {"🎤", "mic"} };
    private static final String[][] TIPOS_PREVIA = { {"Foto$", "imagem"}, {"Figurinha$", "figurinha"}, {"Vídeo$", "videochamada"}, {"Mensagem de voz", "mic"}, {"Arquivo(?![\\p{L}\\d])", "clipe"},
        {"Pix(?![\\p{L}\\d])", "pix"}, {"Entrega:", "pacote"}, {"Presente:", "presente"}, {"(SOS|Help):", "alerta"}, {"Pet:", "estrela"}, {"Corrida:", "carro"}, {"Pedido de avaliação$", "estrela"},
        {"Pedido(?![\\p{L}\\d])", "pedido"}, {"(Orçamento|Agendamento):", "nota"}, {"Publicação:", "imagem"}, {"Interesse:", "loja"}, {"Mensagem apagada$", "bloquear"} };
    static Previa previa(String t) {
        Previa r = new Previa();
        String s = limpar(t).replaceAll("\\s+", " ").trim();
        if (s.isEmpty()) { r.texto = "Nova conversa"; r.tom = "nova"; return r; }
        if (s.length() > 200) s = s.substring(0, 200);
        for (String[] m : MARCAS) if (s.startsWith(m[0])) {
            r.icone = m[1]; r.texto = s.substring(m[0].length()).replaceFirst("^\\uFE0F?\\s*", "");
            if (r.texto.toLowerCase(Locale.ROOT).matches(".*(perdida|não atendeu).*")) r.tom = "perdida";
            return r;
        }
        r.texto = s;
        for (String[] m : TIPOS_PREVIA) if (java.util.regex.Pattern.compile("^" + m[0]).matcher(s).find()) { r.icone = m[1]; if ("bloquear".equals(m[1])) r.tom = "apagada"; return r; }
        return r;
    }
    /** Quem mandou a última fui eu: {"Você: ", texto} ou, nos resumos escritos para quem recebe, {"", "Você respondeu ao flash…"} (mensagens-app.js previaMinha). */
    static String[] minha(String t) {
        if (t.startsWith("Respondeu ao seu flash") || t.startsWith("Reagiu ao seu flash")) return new String[]{"", "Você r" + t.substring(1).replaceFirst("ao seu flash", "ao flash")};
        if (t.matches("(?s)Repostou (o )?seu flash.*")) return new String[]{"", t.replaceFirst("Repostou (o )?seu flash", "Você repostou o flash")};
        if (t.startsWith("Mencionou você ")) return new String[]{"", "Você mencionou " + t.substring(15)};
        return new String[]{"Você: ", t};
    }
    /** A última mensagem é uma ligação: não leva ✓. */
    static boolean ehLigacao(String ultima) { return ultima != null && (ultima.startsWith("📞 ") || ultima.startsWith("🎥 ")); }

    /** Arquivada (mensagens-novas.js arquivadaPara): volta quando chega mensagem depois de arquivar; silenciada continua guardada. */
    static boolean arquivada(long arquivadaEm, boolean silenciada, long atualizadoEm) { return arquivadaEm > 0 && (silenciada || atualizadoEm <= arquivadaEm); }

    // ---------- chamadas (chamadas.js descreverChamada) ----------
    static final class Situacao { String estado = ""; boolean perdida, falou, saiu; int seg; }
    static Situacao situacao(boolean saiu, String status, long aceitaEm, long fimEm) {
        Situacao s = new Situacao();
        s.saiu = saiu;
        boolean falou = aceitaEm > 0;
        s.seg = falou && fimEm > 0 ? (int) Math.max(0, Math.round((fimEm - aceitaEm) / 1000.0)) : 0;
        String r = falou ? ("aceita".equals(status) ? "aceita" : "encerrada") : "chamando".equals(status) ? "perdida" : status == null ? "" : status;
        if ("aceita".equals(r) || ("encerrada".equals(r) && s.seg > 0)) { s.falou = true; s.estado = s.seg > 0 ? duracao(s.seg) : "Atendida"; return s; }
        if ("encerrada".equals(r)) { s.estado = "Não conectou"; return s; }
        if (saiu) {
            s.estado = "cancelada".equals(r) ? "Cancelada" : "perdida".equals(r) ? "Sem resposta" : "ocupada".equals(r) ? "Ocupado" : "Não atendida";
            return s;
        }
        if ("recusada".equals(r)) { s.estado = "Você recusou"; return s; }
        s.estado = "Perdida"; s.perdida = true;
        return s;
    }
    static String duracao(int seg) {
        int h = seg / 3600, m = seg % 3600 / 60, x = seg % 60;
        if (h > 0) return h + " h" + (m > 0 ? " " + String.format(Locale.ROOT, "%02d", m) + " min" : "");
        if (m > 0) return m + " min" + (x > 0 ? " " + String.format(Locale.ROOT, "%02d", x) + " s" : "");
        return x + " s";
    }
    static String duracaoCurta(int seg) {
        int m = Math.round(seg / 60f), h = m / 60;
        return h > 0 ? h + " h" + (m % 60 > 0 ? " " + m % 60 + " min" : "") : m + " min";
    }
    static String relogio(long ms) { long s = Math.max(0, ms) / 1000; return s / 60 + ":" + String.format(Locale.ROOT, "%02d", s % 60); }
    static String n(long q) { return q > 99 ? "99+" : String.valueOf(q); }
}
