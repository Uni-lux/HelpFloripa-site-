package br.com.helpfloripa.app;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.SystemClock;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** As peças das telas de ligação (ChamadaActivity e EmLigacaoActivity): mesmas cores, botões, letras e fundo nas duas. */
final class EstiloLigacao {
    static final int VERMELHO = 0xFFE5484D, VERDE = 0xFF1FB45A, CIANO = 0xFF00ADEE, NOITE = 0xFF050B10, VIDRO = 0x2EFFFFFF;
    final Context c;
    final float dp;
    EstiloLigacao(Context c) { this.c = c; this.dp = c.getResources().getDisplayMetrics().density; }

    int px(float v) { return Math.round(v * dp); }

    /** Letra de tamanho fixo no que é botão (não corta com "letra grande" do Android) e que cresce no nome. */
    TextView texto(String t, float tam, int cor, boolean forte) {
        TextView v = new TextView(c);
        v.setText(t); v.setTextColor(cor); v.setGravity(Gravity.CENTER); v.setIncludeFontPadding(false);
        v.setTextSize(TypedValue.COMPLEX_UNIT_DIP, tam);
        v.setTypeface(Typeface.create(forte ? "sans-serif-medium" : "sans-serif", Typeface.NORMAL));
        v.setShadowLayer(px(3), 0, px(1), 0x80000000);
        return v;
    }
    static GradientDrawable redondo(int cor, float raio) { GradientDrawable g = new GradientDrawable(); g.setColor(cor); g.setCornerRadius(raio); return g; }
    static Drawable comToque(Drawable fundo, float raio) { return new RippleDrawable(ColorStateList.valueOf(0x40FFFFFF), fundo, redondo(Color.WHITE, raio)); }

    TextView pilula(String t, int icone, int cor) {
        TextView v = texto(t, 13.5f, Color.WHITE, true);
        v.setBackground(comToque(redondo(cor, px(22)), px(22)));
        v.setPadding(px(14), px(9), px(16), px(9)); v.setMaxLines(2);
        icone(v, icone, 17);
        return v;
    }
    void icone(TextView v, int icone, float tam) {
        if (icone == 0) { v.setCompoundDrawables(null, null, null, null); return; }
        Drawable d = c.getDrawable(icone).mutate(); d.setTint(v.getCurrentTextColor()); d.setBounds(0, 0, px(tam), px(tam));
        v.setCompoundDrawables(d, null, null, null); v.setCompoundDrawablePadding(px(7));
    }

    /** Um botão redondo com o nome embaixo. */
    final class Botao extends LinearLayout {
        final FrameLayout bola; final ImageView ic; final TextView nome; private final float larg, alt;
        Botao(int icone, String rotulo, float largura, float altura) {
            super(c);
            larg = largura; alt = altura;
            setOrientation(VERTICAL); setGravity(Gravity.CENTER_HORIZONTAL); setClipChildren(false); setClipToPadding(false);
            bola = new FrameLayout(c); ic = new ImageView(c); ic.setScaleType(ImageView.ScaleType.FIT_CENTER);
            int t = px(Math.round(altura * .47f)); bola.addView(ic, new FrameLayout.LayoutParams(t, t, Gravity.CENTER));
            addView(bola, new LayoutParams(px(largura), px(altura)));
            nome = texto("", 11.5f, 0xE0FFFFFF, false); nome.setMaxLines(1); nome.setEllipsize(TextUtils.TruncateAt.END); nome.setPadding(px(2), px(7), px(2), 0);
            addView(nome, new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            setAccessibilityDelegate(new View.AccessibilityDelegate() {
                @Override public void onInitializeAccessibilityNodeInfo(View h, android.view.accessibility.AccessibilityNodeInfo i) { super.onInitializeAccessibilityNodeInfo(h, i); i.setClassName("android.widget.Button"); }
            });
            nome.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
            pintar(icone, rotulo, VIDRO, Color.WHITE);
        }
        private int iconeAgora, fundoAgora, corAgora; private String nomeAgora = "";
        void pintar(int icone, String rotulo, int fundo, int cor) {
            if (icone == iconeAgora && fundo == fundoAgora && cor == corAgora && rotulo.equals(nomeAgora)) return; // o relógio chama a cada segundo
            iconeAgora = icone; fundoAgora = fundo; corAgora = cor; nomeAgora = rotulo;
            ic.setImageResource(icone); ic.setColorFilter(cor);
            bola.setBackground(redondo(fundo, px(alt / 2)));
            nome.setText(rotulo);
        }
        void ligado(int icone, String rotulo, boolean sim) { pintar(icone, rotulo, sim ? Color.WHITE : VIDRO, sim ? 0xFF0B1A22 : Color.WHITE); }
        void aoTocar(Runnable r) {
            setOnClickListener(v -> { performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY); r.run(); });
            setOnTouchListener((v, e) -> {
                int a = e.getActionMasked();
                if (a == android.view.MotionEvent.ACTION_DOWN) { bola.setAlpha(.7f); bola.setScaleX(.9f); bola.setScaleY(.9f); }
                else if (a == android.view.MotionEvent.ACTION_UP || a == android.view.MotionEvent.ACTION_CANCEL) { bola.setAlpha(1); bola.setScaleX(1); bola.setScaleY(1); }
                return false;
            });
        }
    }
    ImageView redondinho(int icone, String nome, Runnable r) {
        ImageView v = new ImageView(c);
        v.setImageResource(icone); v.setColorFilter(Color.WHITE); v.setPadding(px(11), px(11), px(11), px(11));
        v.setBackground(comToque(redondo(0x59000000, px(22)), px(22)));
        v.setContentDescription(nome); v.setOnClickListener(x -> r.run());
        return v;
    }

    /** Fundo: a foto da pessoa muito desfocada e escurecida, com o brilho ciano do Help Floripa; sem foto, só o brilho. */
    static final class Fundo extends Drawable {
        private final Paint p = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
        private Bitmap mancha;
        void foto(Bitmap redonda) {
            if (redonda == null || redonda.getWidth() < 8) return;
            // A foto é redonda: usa o quadrado de dentro. Encolher para poucos pontos e esticar de volta é o desfoque.
            int l = redonda.getWidth(), m = Math.round(l * .15f);
            Bitmap q = Bitmap.createBitmap(redonda, m, m, l - 2 * m, l - 2 * m);
            mancha = Bitmap.createScaledBitmap(Bitmap.createScaledBitmap(Bitmap.createScaledBitmap(q, 48, 48, true), 9, 9, true), 72, 72, true);
            invalidateSelf();
        }
        @Override public void draw(Canvas k) {
            Rect b = getBounds(); int w = b.width(), h = b.height();
            k.drawColor(NOITE);
            if (mancha != null) { p.setShader(null); p.setAlpha(125); int s = Math.max(w, h); k.drawBitmap(mancha, null, new Rect((w - s) / 2, 0, (w + s) / 2, s), p); p.setAlpha(255); }
            p.setShader(new LinearGradient(0, 0, 0, h, new int[]{0x99050B10, 0x66050B10, 0xF2050B10}, new float[]{0, .45f, 1}, Shader.TileMode.CLAMP)); k.drawRect(b, p);
            p.setShader(new RadialGradient(w / 2f, h * .38f, w * .85f, 0x2600ADEE, 0x0000ADEE, Shader.TileMode.CLAMP)); k.drawRect(b, p);
            p.setShader(null);
        }
        @Override public void setAlpha(int a) {}
        @Override public void setColorFilter(android.graphics.ColorFilter f) {}
        @Override public int getOpacity() { return PixelFormat.OPAQUE; }
    }

    /** A foto da pessoa com ondas saindo dela enquanto toca ou chama; parada, só um anel fino. Anda pelo relógio. */
    final class Retrato extends View {
        private Bitmap foto; private boolean ondas; private final float lado;
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        Retrato(float lado) { super(c); this.lado = lado; }
        void foto(Bitmap b) { foto = b; invalidate(); }
        void ondas(boolean sim) { if (ondas != sim) { ondas = sim; invalidate(); } }
        @Override protected void onMeasure(int a, int b) { int t = px(lado + 120); setMeasuredDimension(t, t); }
        @Override protected void onDraw(Canvas k) {
            float x = getWidth() / 2f, y = getHeight() / 2f, r = px(lado) / 2f;
            if (ondas) {
                long agora = SystemClock.uptimeMillis();
                p.setStyle(Paint.Style.FILL);
                for (int i = 0; i < 2; i++) {
                    float t = ((agora + i * 1100) % 2200) / 2200f;
                    p.setColor(Color.argb((int) (58 * (1 - t)), 0, 173, 238)); k.drawCircle(x, y, r + t * px(56), p);
                }
                postInvalidateOnAnimation();
            }
            p.setStyle(Paint.Style.FILL); p.setColor(Color.WHITE);
            if (foto != null) k.drawBitmap(foto, null, new android.graphics.RectF(x - r, y - r, x + r, y + r), p);
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(px(2)); p.setColor(ondas ? 0xB300ADEE : 0x40FFFFFF); k.drawCircle(x, y, r + px(1), p);
        }
    }
    /** Arrastar o Encerrar da ligação minimizada: mais da metade do caminho desliga. */
    static boolean desliga(float andou, float curso) { return curso > 0 && andou >= curso * .55f; }
    static String primeiro(String nome) { return Notificador.primeiro(nome); }
}
