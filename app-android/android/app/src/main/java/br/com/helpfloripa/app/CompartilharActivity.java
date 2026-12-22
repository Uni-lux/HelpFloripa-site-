package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import java.util.List;

/**
 * "Compartilhar" de outros apps → Help Floripa (22/12/2026): Galeria, navegador, YouTube, WhatsApp... Esta tela só mostra um
 * cartãozinho "Preparando" enquanto copia o que veio (Recebido.java) e abre a página compartilhar.html, onde a pessoa escolhe
 * Diário, Flash, Notas ou uma conversa. Nada é enviado sozinho.
 * Fica aberta até terminar a cópia: quando ela fecha, o Android tira a permissão de ler o arquivo do outro app.
 */
public class CompartilharActivity extends Activity {
    private volatile boolean parou = false;
    private boolean aVista = false;
    private String pronto = null;

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        // O processo foi fechado no meio e o Android recriou a tela: a permissão do outro app já não vale.
        if (salvo != null || getIntent() == null) { finish(); return; }
        Intent i = getIntent();
        // Ligação feita pela própria página do app: abrir outra página encerraria a ligação.
        if (LigacaoServico.ligado() && !LigacaoNativa.ocupado()) { avisar("Você está em uma ligação. Termine a ligação para compartilhar."); finish(); return; }
        final List<Uri> uris = Recebido.uris(i);
        String t = "";
        try { t = Recebido.juntarTexto(i.getCharSequenceExtra(Intent.EXTRA_SUBJECT), i.getCharSequenceExtra(Intent.EXTRA_TEXT)); } catch (RuntimeException ignored) {}
        final String texto = t;
        if (uris.isEmpty() && texto.isEmpty()) { avisar("Não veio nada para compartilhar."); finish(); return; }
        desenhar(uris.size());
        final Context c = getApplicationContext();
        new Thread(() -> {
            Recebido.Resultado r = Recebido.copiar(c, uris, texto, () -> parou);
            runOnUiThread(() -> terminou(r));
        }, "hf-recebido").start();
    }

    private void terminou(Recebido.Resultado r) {
        if (parou || isFinishing() || isDestroyed()) return;
        if (r.vazio()) {
            avisar(r.foraTipo > 0 ? "O Help Floripa recebe fotos, vídeos, textos, links e arquivos PDF, Word, Excel ou PowerPoint." : r.foraTamanho > 0 ? "Arquivo grande demais: vídeos até 200 MB e documentos até 20 MB."
                : "Não deu para abrir o arquivo. Se ele está na nuvem, baixe no celular e tente de novo.");
            finish();
            return;
        }
        pronto = "compartilhar.html?id=" + r.id;
        // A pessoa saiu no meio: o Android não deixa abrir uma tela por trás; continua quando ela voltar.
        if (aVista) abrir();
    }

    private void abrir() {
        String url = pronto;
        pronto = null;
        if (url == null) return;
        try { startActivity(MainActivity.abrirPagina(this, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) {}
        finish();
    }

    @Override protected void onResume() { super.onResume(); aVista = true; if (pronto != null) abrir(); }
    @Override protected void onPause() { super.onPause(); aVista = false; }
    @Override protected void onDestroy() { parou = true; super.onDestroy(); }

    private void avisar(String m) { Toast.makeText(getApplicationContext(), m, Toast.LENGTH_LONG).show(); }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void desenhar(int arquivos) {
        boolean escuro = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        FrameLayout tela = new FrameLayout(this);
        tela.setBackgroundColor(0x99000000);
        LinearLayout cartao = new LinearLayout(this);
        cartao.setGravity(Gravity.CENTER_VERTICAL);
        cartao.setPadding(dp(20), dp(16), dp(8), dp(16));
        GradientDrawable g = new GradientDrawable();
        g.setColor(escuro ? Color.parseColor("#101214") : Color.WHITE);
        g.setCornerRadius(dp(22));
        cartao.setBackground(g);
        ProgressBar p = new ProgressBar(this);
        p.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(Color.parseColor("#00ADEE")));
        cartao.addView(p, new LinearLayout.LayoutParams(dp(28), dp(28)));
        TextView t = new TextView(this);
        t.setText(arquivos > 1 ? "Preparando " + Math.min(arquivos, Recebido.MAX_ITENS) + " arquivos…" : "Preparando…");
        t.setTextColor(escuro ? Color.WHITE : Color.parseColor("#0B1B2A"));
        t.setTextSize(16);
        LinearLayout.LayoutParams lt = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
        lt.setMarginStart(dp(16));
        cartao.addView(t, lt);
        TextView x = new TextView(this);
        x.setText("Cancelar");
        x.setTextColor(Color.parseColor(escuro ? "#4FC8F5" : "#0077A8"));
        x.setTypeface(Typeface.DEFAULT_BOLD);
        x.setTextSize(15);
        x.setGravity(Gravity.CENTER);
        x.setPadding(dp(14), 0, dp(14), 0);
        x.setMinHeight(dp(48));
        x.setOnClickListener(v -> finish());
        cartao.addView(x);
        FrameLayout.LayoutParams lc = new FrameLayout.LayoutParams(Math.min(dp(360), getResources().getDisplayMetrics().widthPixels - dp(40)), ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
        tela.addView(cartao, lc);
        setContentView(tela);
    }
}
