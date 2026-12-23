package br.com.helpfloripa.app;

import android.app.Activity;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.content.res.ColorStateList;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageButton;
import android.widget.TextView;
import androidx.core.graphics.PathParser;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import java.util.Locale;

/** Peças de desenho em comum da galeria e da câmera do app: cores do Help Floripa, ícones de traço, botões e recuos. */
final class TelaMidia {
    private TelaMidia() {}
    static final int CIANO = 0xFF00ADEE, FUNDO = 0xFF000000, PAINEL = 0xFF14191C, LINHA = 0xFF2A3338, TEXTO = 0xFFFFFFFF, FRACO = 0xFFA9B5BC;

    static final String VOLTAR = "M15,5 L8,12 L15,19", FECHAR = "M6,6 L18,18 M18,6 L6,18", SETA = "M6,9 L12,15 L18,9", CHECK = "M5,12.5 L10,17.5 L19,7",
        CAMERA = "M4,8 H7.5 L9,5.5 H15 L16.5,8 H20 V19 H4 Z M12,10 A3.4,3.4 0 1,0 12,16.8 A3.4,3.4 0 1,0 12,10",
        VIRAR = "M4.6,10.8 A7.6,7.6 0 0,1 18.2,7.4 M18.7,3.6 V7.9 H14.4 M19.4,13.2 A7.6,7.6 0 0,1 5.8,16.6 M5.3,20.4 V16.1 H9.6",
        FILTROS = "M12,3.8 A4.7,4.7 0 1,0 12,13.2 A4.7,4.7 0 1,0 12,3.8 M8,10.6 A4.7,4.7 0 1,0 8,20 A4.7,4.7 0 1,0 8,10.6 M16,10.6 A4.7,4.7 0 1,0 16,20 A4.7,4.7 0 1,0 16,10.6",
        GRADE = "M6,4 H18 A2,2 0 0,1 20,6 V18 A2,2 0 0,1 18,20 H6 A2,2 0 0,1 4,18 V6 A2,2 0 0,1 6,4 Z M9.4,4 V20 M14.6,4 V20 M4,9.4 H20 M4,14.6 H20",
        SOL = "M12,8 A4,4 0 1,0 12,16 A4,4 0 1,0 12,8 M12,2.5 V4.5 M12,19.5 V21.5 M2.5,12 H4.5 M19.5,12 H21.5 M5.3,5.3 L6.7,6.7 M17.3,17.3 L18.700,18.700 M18.700,5.3 L17.3,6.7 M6.7,17.3 L5.3,18.700",
        GALERIA = "M4,5 H20 V19 H4 Z M4,16 L9,11 L13,15 L16,12.5 L20,16 M15.5,8 A1.2,1.2 0 1,0 15.5,10.4 A1.2,1.2 0 1,0 15.5,8", TOCAR = "M8,5 L19,12 L8,19 Z";

    static int dp(Activity a, float v) { return Math.round(v * a.getResources().getDisplayMetrics().density); }

    /** Ícone de traço 24×24 (o mesmo jeito dos ícones do site). */
    static Drawable icone(String caminho, int cor, boolean cheio) {
        final Path base = PathParser.createPathFromPathData(caminho);
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(cor); p.setStyle(cheio ? Paint.Style.FILL_AND_STROKE : Paint.Style.STROKE);
        p.setStrokeWidth(2f); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        return new Drawable() {
            @Override public void draw(Canvas c) {
                android.graphics.Rect b = getBounds(); float k = Math.min(b.width(), b.height()) / 24f;
                c.save(); c.translate(b.left + (b.width() - 24 * k) / 2, b.top + (b.height() - 24 * k) / 2); c.scale(k, k); c.drawPath(base, p); c.restore();
            }
            @Override public void setAlpha(int a) { p.setAlpha(a); invalidateSelf(); }
            @Override public void setColorFilter(ColorFilter f) { p.setColorFilter(f); invalidateSelf(); }
            @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
            @Override public int getIntrinsicWidth() { return 72; }
            @Override public int getIntrinsicHeight() { return 72; }
        };
    }
    /** Raio do flash: 0 desligado (cortado), 1 automático (com um "A"), 2 ligado. Cheio, com o corte vazado: se lê de longe. */
    static Drawable raio(int modo) {
        final Path r = PathParser.createPathFromPathData("M13.8,1.8 L4.8,13.6 H10.8 L9.9,22.2 L19.2,10 H12.8 Z");
        return desenho((c, p, vaza) -> {
            p.setStyle(Paint.Style.FILL);
            if (modo == 1) { c.save(); c.translate(-3.4f, 0); c.drawPath(r, p); c.restore(); p.setTypeface(Typeface.DEFAULT_BOLD); p.setTextSize(10.5f); p.setTextAlign(Paint.Align.CENTER); c.drawText("A", 18.8f, 21.2f, p); return; }
            c.drawPath(r, p); if (modo == 2) return;
            vaza.setStrokeWidth(4.2f); c.drawLine(3.4f, 4.6f, 19.4f, 20.6f, vaza); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(2); c.drawLine(4, 4, 20, 20, p);
        });
    }
    /** Temporizador: cronômetro ou, escolhido, os segundos. */
    static Drawable relogio(int segundos) {
        final Path r = PathParser.createPathFromPathData("M12,5.6 A8,8 0 1,0 12,21.6 A8,8 0 1,0 12,5.6 M9.8,2.4 H14.2 M12,2.4 V5.6 M18.4,6.4 L19.8,5");
        return desenho((c, p, vaza) -> {
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.9f); c.drawPath(r, p);
            if (segundos == 0) { c.drawLine(12, 13.6f, 12, 9.4f, p); return; }
            p.setStyle(Paint.Style.FILL); p.setTypeface(Typeface.DEFAULT_BOLD); p.setTextAlign(Paint.Align.CENTER); p.setTextSize(segundos > 9 ? 8.6f : 10.4f); c.drawText(String.valueOf(segundos), 12, segundos > 9 ? 16.7f : 17.3f, p);
        });
    }
    private interface Risco { void em(Canvas c, Paint p, Paint vaza); }
    private static Drawable desenho(Risco r) {
        final Paint camada = new Paint(); final ColorFilter[] cf = { null };
        return new Drawable() {
            @Override public void draw(Canvas c) {
                android.graphics.Rect b = getBounds(); float k = Math.min(b.width(), b.height()) / 24f; camada.setColorFilter(cf[0]); int n = c.saveLayer(b.left, b.top, b.right, b.bottom, camada);
                c.translate(b.left + (b.width() - 24 * k) / 2, b.top + (b.height() - 24 * k) / 2); c.scale(k, k);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(TEXTO); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
                Paint v = new Paint(p); v.setStyle(Paint.Style.STROKE); v.setXfermode(new android.graphics.PorterDuffXfermode(android.graphics.PorterDuff.Mode.CLEAR)); r.em(c, p, v); c.restoreToCount(n);
            }
            @Override public void setAlpha(int a) { camada.setAlpha(a); invalidateSelf(); }
            @Override public void setColorFilter(ColorFilter f) { cf[0] = f; invalidateSelf(); }
            @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
            @Override public int getIntrinsicWidth() { return 72; }
            @Override public int getIntrinsicHeight() { return 72; }
        };
    }
    static GradientDrawable forma(int cor, float raio) { GradientDrawable g = new GradientDrawable(); g.setColor(cor); g.setCornerRadius(raio); return g; }
    static Drawable toque(Drawable fundo, float raio) { return new RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), fundo, forma(Color.WHITE, raio)); }

    static ImageButton botao(Activity a, String caminho, String rotulo, View.OnClickListener ao) {
        ImageButton b = new ImageButton(a);
        b.setImageDrawable(icone(caminho, TEXTO, false));
        b.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);
        int e = dp(a, 11); b.setPadding(e, e, e, e);
        b.setBackground(toque(null, dp(a, 24)));
        b.setContentDescription(rotulo);
        b.setOnClickListener(ao);
        return b;
    }
    static TextView texto(Activity a, String t, float tam, int cor, boolean forte) {
        TextView v = new TextView(a); v.setText(t); v.setTextSize(tam); v.setTextColor(cor);
        if (forte) v.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return v;
    }
    static TextView botaoTexto(Activity a, String t, boolean principal, View.OnClickListener ao) {
        TextView v = texto(a, t, 15.5f, principal ? 0xFF00151E : TEXTO, true);
        v.setGravity(Gravity.CENTER); v.setPadding(dp(a, 20), 0, dp(a, 20), 0); v.setMinHeight(dp(a, 48));
        float r = dp(a, 24);
        GradientDrawable f = forma(principal ? CIANO : 0x00000000, r); if (!principal) f.setStroke(dp(a, 1), 0x66FFFFFF);
        v.setBackground(toque(f, r)); v.setClickable(true); v.setFocusable(true); v.setOnClickListener(ao);
        return v;
    }

    /** Tela preta com os ícones claros nas barras do Android; o conteúdo fica fora delas (e do recorte da câmera). */
    static void preparar(Activity a, View raiz) {
        android.view.Window w = a.getWindow();
        WindowCompat.setDecorFitsSystemWindows(w, false);
        WindowCompat.getInsetsController(w, w.getDecorView()).setAppearanceLightStatusBars(false);
        WindowCompat.getInsetsController(w, w.getDecorView()).setAppearanceLightNavigationBars(false);
        if (android.os.Build.VERSION.SDK_INT < 35) { w.setStatusBarColor(FUNDO); w.setNavigationBarColor(FUNDO); }
        raiz.setBackgroundColor(FUNDO);
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, i) -> {
            Insets b = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(b.left, b.top, b.right, b.bottom); return WindowInsetsCompat.CONSUMED;
        });
        // Aberta por cima da ligação ou da tela bloqueada, não: fotos da pessoa só com o celular desbloqueado.
        w.clearFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
    }

    /** "1:05" ou "1:02:03". */
    static String duracao(long ms) {
        long s = Math.max(0, Math.round(ms / 1000.0));
        return s >= 3600 ? String.format(Locale.ROOT, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format(Locale.ROOT, "%d:%02d", s / 60, s % 60);
    }
}
