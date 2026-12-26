package br.com.helpfloripa.app;

import android.content.Intent;
import android.view.Gravity;
import android.view.View;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Começo nativo de uma publicação ou de um flash (23/12/2026, pedido do dono: "o flash, o publicar nativos também"): a galeria e
 * a câmera do app ganham embaixo a barra Publicação · Flash · Texto · Enquete, e em cima dela (só no Flash) os atalhos
 * "Aa Só texto" e "Rascunhos". Quem abre é o site (CriarPlugin, criar-nativo.js); a edição e o envio continuam na mesma tela
 * de sempre, uma só para o app e o navegador.
 */
final class Criar {
    private Criar() {}
    static final String MODO = "criar", RASCUNHOS = "rascunhos";
    static final String DIARIO = "diario", FLASH = "flash", TEXTO = "texto", ENQUETE = "enquete", FLASH_TEXTO = "flashtexto", ABRIR_RASCUNHOS = "rascunhos";
    /** Resultado das telas: a pessoa escolheu algo que não é foto nem vídeo (o quê vai em MODO). */
    static final int SEM_MIDIA = 5;

    static boolean comFoto(String m) { return DIARIO.equals(m) || FLASH.equals(m); }
    /** O pedido vem da página: só os dois começos que existem. */
    static String modoValido(String m) { return FLASH.equals(m) ? FLASH : DIARIO; }
    /** Quantas fotos cabem: 20 no Diário (26/12/2026; eram 4); 10 no Flash (cada uma vira um flash). Vídeo vai sempre sozinho. */
    static int limite(String m) { return FLASH.equals(m) ? 10 : 20; }

    /** Marcar mais este item? null = pode; senão, o aviso. */
    static String porQueNao(String modo, int fotos, int videos, boolean ehVideo) {
        if (videos > 0 || (ehVideo && fotos > 0)) return "O vídeo vai sozinho. Tire o que já marcou para trocar.";
        if (!ehVideo && fotos >= limite(modo)) return FLASH.equals(modo) ? "Até 10 fotos: cada uma vira um flash" : "Até 20 fotos por publicação";
        return null;
    }

    interface Trocou { void para(String modo); }

    static final class Barra extends LinearLayout {
        private final android.app.Activity tela; private final Trocou ao; private final LinearLayout abas, atalhos; private String modo;
        Barra(android.app.Activity a, String modo, int rascunhos, Trocou ao) {
            super(a); tela = a; this.ao = ao; this.modo = modo; setOrientation(VERTICAL);
            atalhos = new LinearLayout(a); atalhos.setGravity(Gravity.CENTER); atalhos.setPadding(0, TelaMidia.dp(a, 6), 0, 0);
            atalhos.addView(atalho("Aa  Só texto", FLASH_TEXTO));
            if (rascunhos > 0) atalhos.addView(atalho("Rascunhos · " + rascunhos, ABRIR_RASCUNHOS));
            addView(atalhos, new LayoutParams(-1, -2));
            HorizontalScrollView rola = new HorizontalScrollView(a); rola.setHorizontalScrollBarEnabled(false); rola.setFillViewport(true);
            abas = new LinearLayout(a); abas.setGravity(Gravity.CENTER); abas.setPadding(TelaMidia.dp(a, 8), TelaMidia.dp(a, 6), TelaMidia.dp(a, 8), TelaMidia.dp(a, 8));
            String[][] q = { { DIARIO, "Publicação" }, { FLASH, "Flash" }, { TEXTO, "Texto" }, { ENQUETE, "Enquete" } };
            for (String[] x : q) {
                TextView t = TelaMidia.texto(a, x[1], 14.5f, TelaMidia.TEXTO, true); t.setTag(x[0]); t.setGravity(Gravity.CENTER); t.setMinHeight(TelaMidia.dp(a, 44)); t.setPadding(TelaMidia.dp(a, 13), 0, TelaMidia.dp(a, 13), 0);
                t.setOnClickListener(v -> { if (!x[0].equals(this.modo)) ao.para(x[0]); }); abas.addView(t);
            }
            rola.addView(abas, new android.widget.FrameLayout.LayoutParams(-1, -2)); addView(rola, new LayoutParams(-1, -2)); pintar(modo);
            if (FLASH.equals(modo)) { rola.setVisibility(GONE); atalhos.setPadding(0, TelaMidia.dp(a, 8), 0, TelaMidia.dp(a, 8)); } // quem abriu o Flash já escolheu: sem "Publicação · Flash · Texto · Enquete" (print do dono, 26/12/2026)
        }
        private TextView atalho(String t, String m) {
            TextView v = TelaMidia.texto(tela, t, 13.5f, TelaMidia.TEXTO, true); v.setGravity(Gravity.CENTER); v.setMinHeight(TelaMidia.dp(tela, 40)); v.setPadding(TelaMidia.dp(tela, 16), 0, TelaMidia.dp(tela, 16), 0);
            v.setBackground(TelaMidia.toque(TelaMidia.forma(TelaMidia.PAINEL, TelaMidia.dp(tela, 20)), TelaMidia.dp(tela, 20))); v.setOnClickListener(x -> ao.para(m));
            LayoutParams l = new LayoutParams(-2, -2); l.setMargins(TelaMidia.dp(tela, 4), 0, TelaMidia.dp(tela, 4), 0); v.setLayoutParams(l); return v;
        }
        /** Na câmera os atalhos ficam sobre a imagem: sobra altura para ela (o flash é em pé). */
        View tirarAtalhos() { removeView(atalhos); return atalhos; }
        void pintar(String m) {
            modo = m; atalhos.setVisibility(FLASH.equals(m) ? View.VISIBLE : View.GONE);
            for (int i = 0; i < abas.getChildCount(); i++) { TextView t = (TextView) abas.getChildAt(i); boolean on = m.equals(t.getTag()); t.setSelected(on); t.setTextColor(on ? 0xFF000000 : TelaMidia.FRACO); t.setBackground(on ? TelaMidia.forma(TelaMidia.TEXTO, TelaMidia.dp(tela, 22)) : TelaMidia.toque(null, TelaMidia.dp(tela, 22))); }
        }
    }

    static Intent resposta(String modo) { return new Intent().putExtra(MODO, modo); }
}
