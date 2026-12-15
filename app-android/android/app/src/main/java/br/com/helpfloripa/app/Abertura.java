package br.com.helpfloripa.app;

import android.app.Activity;
import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.PorterDuffXfermode;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.Choreographer;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

/**
 * Abertura do app (15/12/2026, pedido do dono: "tela toda preta ou toda branca, sem bordas, com animação que funcione
 * com as animações desligadas").
 *
 * O Android mostra primeiro a abertura do sistema, que agora é só o fundo (styles.xml: ícone vazio). Logo em seguida
 * esta tela, na mesma cor, desenha a ponte do logo sem o quadrado:
 *   0–1300 ms     a ponte aparece subindo de leve (acelera e desacelera suave);
 *   600–2000 ms   as ondas entram da esquerda para a direita, com a borda esfumaçada;
 *   1400–2300 ms  "HELP FLORIPA" aparece com as letras se aproximando; a frase vem logo depois;
 *   depois        um brilho suave passa pela ponte a cada 3,2 s enquanto o site carrega.
 * Quando o site termina de carregar (e passou pelo menos 2,7 s), a tela some em 600 ms
 * (15/12/2026: o dono achou a 1ª versão rápida demais; pediu mais profissional e elegante).
 *
 * Tudo é desenhado quadro a quadro pelo Choreographer, com o tempo lido do relógio (SystemClock). As animações do
 * Android (ValueAnimator, ViewPropertyAnimator) ficam paradas quando a pessoa desliga as animações nas opções do celular;
 * o desenho por quadro não depende disso, então a abertura anima do mesmo jeito.
 */
final class Abertura extends View implements Choreographer.FrameCallback {

    /** Enquanto true, o plugin Barras guarda a cor pedida pelo site e só aplica quando a abertura termina. */
    static volatile boolean ativa = false;

    private static final long MINIMO = 2700;   // tempo mínimo na tela (a animação de entrada inteira)
    private static final long MAXIMO = 9000;   // site demorando: sai assim mesmo
    private static final long SAIDA = 600;

    private final Activity act;
    private final boolean escuro;
    private final int fundo, corPonte, corTexto;
    private final Bitmap ponte, ondas;
    private final Paint pinta = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint pOndas = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint base = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Paint pRevela = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pFrase = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pBrilho = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pHelp = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pFloripa = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF r = new RectF();
    private final float dp;
    private long inicio = 0, saiu = 0;
    private boolean pronto = false, acabou = false;
    private Runnable aoTerminar;

    private Abertura(Activity act) {
        super(act);
        this.act = act;
        dp = act.getResources().getDisplayMetrics().density;
        escuro = (act.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        fundo = escuro ? Color.BLACK : Color.WHITE;
        corPonte = escuro ? Color.WHITE : Color.parseColor("#0B1B2A");
        corTexto = escuro ? Color.WHITE : Color.parseColor("#0B1B2A");
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        ponte = BitmapFactory.decodeResource(act.getResources(), R.drawable.abertura_ponte, o);
        ondas = BitmapFactory.decodeResource(act.getResources(), R.drawable.abertura_ondas, o);
        pinta.setColorFilter(new PorterDuffColorFilter(corPonte, PorterDuff.Mode.SRC_IN));
        Typeface letra = Typeface.create("sans-serif-medium", Typeface.BOLD);
        for (Paint p : new Paint[] { pHelp, pFloripa }) {
            p.setTypeface(letra);
            p.setTextSize(15 * dp);
            p.setLetterSpacing(0.28f);
        }
        pHelp.setColor(corTexto);
        pRevela.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.DST_IN));
        pFrase.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        pFrase.setTextSize(9.5f * dp);
        pFrase.setLetterSpacing(0.22f);
        pFrase.setColor(escuro ? Color.parseColor("#8C9CA7") : Color.parseColor("#607380"));
        pFloripa.setColor(Color.parseColor("#00ADEE"));
        setBackgroundColor(Color.TRANSPARENT);
        setClickable(true);   // não deixa o toque passar para o site enquanto aparece
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        setContentDescription("Help Floripa");
    }

    /** Põe a abertura por cima de tudo (também atrás das barras do celular, que ficam na mesma cor). */
    static Abertura mostrar(Activity act, BarrasPlugin.DuasCores barras) {
        Abertura a = new Abertura(act);
        ativa = true;
        barras.cima = a.fundo;
        barras.baixo = a.fundo;
        barras.invalidateSelf();
        BarrasPlugin.icones(act.getWindow(), !a.escuro, !a.escuro);
        ViewGroup decor = (ViewGroup) act.getWindow().getDecorView();
        decor.addView(a, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        Choreographer.getInstance().postFrameCallback(a);
        return a;
    }

    /** O site terminou de carregar: sai assim que completar o tempo mínimo. */
    void pronto() { pronto = true; }

    void aoTerminar(Runnable r) { aoTerminar = r; }

    @Override
    public void doFrame(long nanos) {
        if (acabou) return;
        long agora = SystemClock.uptimeMillis();
        if (inicio == 0) inicio = agora;
        long t = agora - inicio;
        if (saiu == 0 && ((pronto && t >= MINIMO) || t >= MAXIMO)) saiu = agora;
        if (saiu != 0 && agora - saiu >= SAIDA) { terminar(); return; }
        invalidate();
        Choreographer.getInstance().postFrameCallback(this);
    }

    private void terminar() {
        acabou = true;
        ativa = false;
        ViewGroup pai = (ViewGroup) getParent();
        if (pai != null) pai.removeView(this);
        BarrasPlugin.aplicarGuardado(act);
        if (aoTerminar != null) aoTerminar.run();
    }

    private static float limite(float v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
    private static float suave(float v) { v = limite(v); return 1 - (1 - v) * (1 - v) * (1 - v); }   // desacelera no fim
    /** Acelera e desacelera (entrada e saída macias). */
    private static float macio(float v) { v = limite(v); return v < .5f ? 4 * v * v * v : 1 - (float) Math.pow(-2 * v + 2, 3) / 2; }

    @Override
    protected void onDraw(Canvas c) {
        long agora = SystemClock.uptimeMillis();
        long t = inicio == 0 ? 0 : agora - inicio;
        float sai = saiu == 0 ? 0 : macio((agora - saiu) / (float) SAIDA);
        // A tela inteira (cobre também atrás das barras, pela margem negativa do recuo).
        int w = getWidth(), h = getHeight();
        int alfaTela = Math.round(255 * (1 - sai));
        c.drawColor(Color.argb(alfaTela, Color.red(fundo), Color.green(fundo), Color.blue(fundo)));
        if (ponte == null || ondas == null) return;

        // Tamanho da ponte: 44% da largura, no máximo 190 dp.
        float pw = Math.min(w * 0.5f, 210 * dp);   // metade da largura, no máximo 210 dp
        float ph = pw * ponte.getHeight() / ponte.getWidth();
        float cx = w / 2f, cy = h / 2f - 18 * dp;

        float ent = macio(t / 1300f);
        float escala = (0.94f + 0.06f * ent) * (1 + 0.05f * sai);
        float sobe = (1 - ent) * 10 * dp - sai * 6 * dp;
        int alfa = Math.round(255 * ent * (1 - sai));
        float l = cx - pw * escala / 2, tp = cy - ph * escala / 2 + sobe;
        r.set(l, tp, l + pw * escala, tp + ph * escala);

        // Ponte + brilho que passa (camada própria: o brilho só pinta onde há ponte).
        int camada = c.saveLayer(r.left - 2, r.top - 2, r.right + 2, r.bottom + 2, null);
        pinta.setAlpha(alfa);
        c.drawBitmap(ponte, null, r, pinta);
        if (t > 2300) {
            float fase = ((t - 2300) % 3200) / 3200f;           // 0..1 a cada 3,2 s
            fase = macio(fase);
            float x = r.left - r.width() * 0.4f + fase * r.width() * 1.8f;
            int claro = escuro ? Color.argb(Math.round(120 * (1 - sai)), 120, 220, 255) : Color.argb(Math.round(110 * (1 - sai)), 0, 173, 238);
            pBrilho.setShader(new LinearGradient(x - r.width() * 0.18f, 0, x + r.width() * 0.18f, 0,
                new int[] { Color.TRANSPARENT, claro, Color.TRANSPARENT }, null, Shader.TileMode.CLAMP));
            pBrilho.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP));
            c.drawRect(r, pBrilho);
        }
        c.restoreToCount(camada);

        // Ondas: entram da esquerda para a direita, em degradê ciano.
        float onda = macio((t - 600) / 1400f);
        if (onda > 0) {
            pOndas.setShader(new LinearGradient(r.left, 0, r.right, 0, Color.parseColor("#00ADEE"), Color.parseColor("#0087C2"), Shader.TileMode.CLAMP));
            int cam2 = c.saveLayer(r.left - 2, r.top - 2, r.right + 2, r.bottom + 2, null);
            base.setAlpha(Math.round(255 * (1 - sai)));
            c.drawBitmap(ondas, null, r, base);
            pOndas.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_IN));
            pOndas.setAlpha(Math.round(255 * (1 - sai)));
            c.drawRect(r, pOndas);
            // Revela da esquerda para a direita com uma borda esfumaçada de 22% da largura (sem corte seco).
            float borda = r.width() * 0.22f;
            float x = r.left - borda + (r.width() + borda) * onda;
            pRevela.setShader(new LinearGradient(x, 0, x + borda, 0, Color.BLACK, Color.TRANSPARENT, Shader.TileMode.CLAMP));
            c.drawRect(r.left - 2, r.top - 2, r.right + 2, r.bottom + 2, pRevela);
            c.restoreToCount(cam2);
        }

        // Nome embaixo: HELP em branco/azul-marinho e FLORIPA em ciano; as letras chegam mais espaçadas e se aproximam.
        float nome = macio((t - 1400) / 900f) * (1 - sai);
        if (nome > 0) {
            float esp = 0.28f + 0.22f * (1 - nome);
            pHelp.setLetterSpacing(esp);
            pFloripa.setLetterSpacing(esp);
            String a = "HELP ", b = "FLORIPA";
            float la = pHelp.measureText(a), lb = pFloripa.measureText(b);
            float x0 = (w - (la + lb)) / 2f;
            float y = h - 66 * dp;
            pHelp.setAlpha(Math.round(255 * nome));
            pFloripa.setAlpha(Math.round(255 * nome));
            c.drawText(a, x0, y, pHelp);
            c.drawText(b, x0 + la, y, pFloripa);
            float frase = macio((t - 1800) / 800f) * (1 - sai);
            if (frase > 0) {
                String f = "TUDO QUE VOCÊ PRECISA EM UM SÓ LUGAR";
                pFrase.setAlpha(Math.round(255 * frase));
                c.drawText(f, (w - pFrase.measureText(f)) / 2f, y + 20 * dp + (1 - frase) * 4 * dp, pFrase);
            }
        }
    }

    @Override
    protected void onLayout(boolean mudou, int l, int t, int r, int b) {
        super.onLayout(mudou, l, t, r, b);
        // O decor tem recuo das barras (MainActivity.recuarDasBarras): a abertura passa por cima dele com margem negativa.
        View pai = (View) getParent();
        if (pai != null && getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
            ViewGroup.MarginLayoutParams m = (ViewGroup.MarginLayoutParams) getLayoutParams();
            int ml = -pai.getPaddingLeft(), mt = -pai.getPaddingTop(), mr = -pai.getPaddingRight(), mb = -pai.getPaddingBottom();
            if (m.leftMargin != ml || m.topMargin != mt || m.rightMargin != mr || m.bottomMargin != mb) {
                m.setMargins(ml, mt, mr, mb);
                post(this::requestLayout);
            }
        }
    }

    static boolean temaEscuro(Context c) {
        return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }
}
