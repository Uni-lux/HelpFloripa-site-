package br.com.helpfloripa.app;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Cores e peças das telas nativas, com as mesmas medidas do mensagens.css (claro e escuro). */
final class MsgVisual {
    static final int AZUL = 0xFF00ADEE, VERDE = 0xFF2FBF71;
    final Context c;
    final boolean escuro;
    final float dp;
    final int fundo, painel, texto, sub, linha, lida, perigo, toque, naoLida, marcada;

    MsgVisual(Context c, boolean escuro) {
        this.c = c; this.escuro = escuro; dp = c.getResources().getDisplayMetrics().density;
        fundo = escuro ? 0xFF000000 : 0xFFFFFFFF;
        painel = escuro ? 0xFF0E0F10 : 0xFFF5F7F9;
        texto = escuro ? 0xFFE9EEF1 : 0xFF0F1B22;
        sub = escuro ? 0xFF8B9BA6 : 0xFF637684;
        linha = escuro ? 0x29FFFFFF : 0xFFE2E8EC;
        lida = escuro ? 0xFF3EE89E : 0xFF0A9461;
        perigo = escuro ? 0xFFEF4444 : 0xFFD02F2F;
        toque = escuro ? 0x24FFFFFF : 0x14000000;
        naoLida = escuro ? 0x1200ADEE : 0x0F00ADEE;
        marcada = escuro ? 0x2600ADEE : 0x1F00ADEE;
    }
    int px(float v) { return Math.round(v * dp); }
    TextView txt(float sp, int cor, boolean forte) {
        TextView t = new TextView(c);
        // sp fixo em dp: o tamanho da letra do celular não quebra a linha (como no resto do app, WebView a 100%).
        t.setTextSize(TypedValue.COMPLEX_UNIT_DIP, sp);
        t.setTextColor(cor); t.setIncludeFontPadding(false);
        if (forte) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }
    TextView umaLinha(TextView t) { t.setSingleLine(true); t.setEllipsize(TextUtils.TruncateAt.END); return t; }
    GradientDrawable forma(int cor, float raioDp) { GradientDrawable g = new GradientDrawable(); g.setColor(cor); g.setCornerRadius(raioDp * dp); return g; }
    Drawable tocavel(Drawable base, float raioDp) { return new RippleDrawable(ColorStateList.valueOf(toque), base, forma(0xFFFFFFFF, raioDp)); }
    ImageView icone(String nome, int cor, float ladoDp) {
        ImageView v = new ImageView(c);
        v.setImageDrawable(new IconeMsg(nome, cor));
        v.setLayoutParams(new LinearLayout.LayoutParams(px(ladoDp), px(ladoDp)));
        v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        return v;
    }
    /** Botão redondo só com o ícone. */
    ImageView botao(String nome, String rotulo, int cor, float ladoDp, float iconeDp, View.OnClickListener f) {
        ImageView v = icone(nome, cor, ladoDp);
        int p = px((ladoDp - iconeDp) / 2f);
        v.setPadding(p, p, p, p);
        v.setBackground(tocavel(null, ladoDp / 2f));
        v.setContentDescription(rotulo); v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        v.setOnClickListener(f);
        return v;
    }
    LinearLayout fila(int gravidade) { LinearLayout l = new LinearLayout(c); l.setGravity(gravidade); return l; }
    LinearLayout coluna() { LinearLayout l = new LinearLayout(c); l.setOrientation(LinearLayout.VERTICAL); return l; }
    static LinearLayout.LayoutParams lp(int w, int h) { return new LinearLayout.LayoutParams(w, h); }
    static LinearLayout.LayoutParams lp(int w, int h, float peso) { return new LinearLayout.LayoutParams(w, h, peso); }
    LinearLayout.LayoutParams lpm(int w, int h, float e, float t, float d, float b) { LinearLayout.LayoutParams l = lp(w, h); l.setMargins(px(e), px(t), px(d), px(b)); return l; }
    /** Bolinha com número. */
    TextView numero(float alturaDp) {
        TextView t = txt(alturaDp >= 20 ? 12 : 10.5f, 0xFFFFFFFF, true);
        t.setGravity(Gravity.CENTER); t.setMinWidth(px(alturaDp)); t.setPadding(px(6), 0, px(6), 0);
        t.setBackground(forma(AZUL, alturaDp / 2f));
        return t;
    }
}
