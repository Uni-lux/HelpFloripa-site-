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
        VIRAR = "M4,12 A8,8 0 0,1 18,6.7 M20,12 A8,8 0 0,1 6,17.3 M18.5,3 V7 H14.5 M5.5,21 V17 H9.5",
        RAIO = "M13,3 L6,13.5 H11.5 L11,21 L18,10.5 H12.5 Z", RAIO_OFF = "M13,3 L6,13.5 H11.5 L11,21 L18,10.5 H12.5 Z M4,4 L20,20",
        RAIO_AUTO = "M11,3 L4,13.5 H9.5 L9,21 L14.5,12.5 M15.5,11 L18,4 L20.5,11 M16.4,8.6 H19.6",
        GALERIA = "M4,5 H20 V19 H4 Z M4,16 L9,11 L13,15 L16,12.5 L20,16 M15.5,8 A1.2,1.2 0 1,0 15.5,10.4 A1.2,1.2 0 1,0 15.5,8", TOCAR = "M8,5 L19,12 L8,19 Z",
        RELOGIO = "M12,6 A7.5,7.5 0 1,0 12,21 A7.5,7.5 0 1,0 12,6 M12,10 V13.8 L14.6,15.4 M10,3 H14";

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
