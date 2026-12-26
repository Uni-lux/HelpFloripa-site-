package br.com.helpfloripa.app;

/** As contas do editor do Flash, iguais às do criador da página (stories.js: limitar, limitarFoto). Sem Android: testadas em EditorContasTest. */
final class EditorContas {
    private EditorContas() {}
    static float entre(float v, float a, float b) { return Math.max(a, Math.min(b, v)); }

    /** Até onde o centro da figurinha pode ir. tipo: "in" (enquete, perguntas, contagem: inteira entre as faixas), "fig" (inteira) ou outra (pode passar um pouco da borda). w e h em px. */
    static float[] limitar(String tipo, float x, float y, float w, float h, float W, float H, float dp) {
        if ("in".equals(tipo)) {
            float mx = Math.min(.5f, (w / 2 + 6 * dp) / W), cima = Math.min(.5f, .11f + h / 2 / H), baixo = Math.max(cima, 1 - Math.max(.1f, 70 * dp / H) - h / 2 / H);
            return new float[]{entre(x, mx, 1 - mx), entre(y, cima, baixo)};
        }
        if ("fig".equals(tipo)) { float fx = Math.min(.5f, (w / 2 + 6 * dp) / W), fy = Math.min(.5f, (h / 2 + 6 * dp) / H); return new float[]{entre(x, fx, 1 - fx), entre(y, fy, 1 - fy)}; }
        float mx = Math.min(.5f, Math.max(.04f, Math.min(w * .35f, 60 * dp) / W)), my = Math.min(.5f, Math.max(.03f, Math.min(h * .35f, 60 * dp) / H));
        return new float[]{entre(x, mx, 1 - mx), entre(y, my, 1 - my)};
    }
    /** Deslocamento da foto (px) sem deixar aparecer o fundo. */
    static float[] foto(float ox, float oy, float z, float iw, float ih, float W, float H) {
        float s = Math.max(W / iw, H / ih) * z, mx = Math.max(0, (iw * s - W) / 2), my = Math.max(0, (ih * s - H) / 2); return new float[]{entre(ox, -mx, mx), entre(oy, -my, my)};
    }
    /** Giro em graus entre -180 e 180, que encaixa reto perto do zero. */
    static float giro(float r) { r = ((r + 540) % 360 + 360) % 360 - 180; return Math.abs(r) < 4 ? 0 : Math.round(r * 10) / 10f; }
    /** O dedo está na figurinha (retângulo girado, com folga)? */
    static boolean dentro(float px, float py, float cx, float cy, float w, float h, float graus, float folga) {
        double a = Math.toRadians(-graus); float dx = px - cx, dy = py - cy; float x = (float) (dx * Math.cos(a) - dy * Math.sin(a)), y = (float) (dx * Math.sin(a) + dy * Math.cos(a)); return Math.abs(x) <= w / 2 + folga && Math.abs(y) <= h / 2 + folga;
    }
    /** Lugar do cartão 9:16 na tela: {x, y, largura, altura}. */
    static int[] cartao(int w, int h, int embaixo) { int ph = Math.min(w * 16 / 9, Math.max(1, h - embaixo)), pw = Math.min(w, ph * 9 / 16); return new int[]{(w - pw) / 2, 0, pw, ph}; }
    /** "@bru" antes do cursor → "bru"; sem @ → null. */
    static String arroba(String t, int cursor) { java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?:^|[\\s(])@([A-Za-z0-9._]{0,20})$").matcher(t.substring(0, Math.max(0, Math.min(cursor, t.length())))); return m.find() ? m.group(1) : null; }
}
