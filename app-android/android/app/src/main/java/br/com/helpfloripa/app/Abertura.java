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
 * esta tela, na mesma cor, desenha a marca (2ª versão, 15/12/2026, pedido do dono: "surgindo como um movimento de onda
 * da esquerda para a direita" e o nome em destaque, perto da ponte e animado):
 *   0–1500 ms     "HELP FLORIPA" em cima da ponte: as letras sobem uma a uma, da esquerda para a direita;
 *   300–2100 ms   a ponte surge da esquerda para a direita com uma borda ondulada e esfumaçada (como uma onda passando);
 *   900–2500 ms   as ondas azuis entram do mesmo jeito, logo atrás;
 *   depois        um brilho suave passa pelo nome e pela ponte a cada 3,4 s enquanto o site carrega.
 * Quando o site termina de carregar (e passou pelo menos 3 s), tudo some junto em 650 ms.
 *
 * Quem já está entrado (25/12/2026, pedido do dono: "como o TikTok ou o Instagram") vê a versão PARADA: a ponte no meio,
 * no mesmo lugar e tamanho da abertura do sistema (abertura_marca.png), e o nome embaixo. Sem tempo mínimo: sai assim que a
 * página aparece.
 *
 * Tudo é desenhado quadro a quadro pelo Choreographer, com o tempo lido do relógio (SystemClock). As animações do
 * Android (ValueAnimator, ViewPropertyAnimator) ficam paradas quando a pessoa desliga as animações nas opções do celular;
 * o desenho por quadro não depende disso, então a abertura anima do mesmo jeito.
 */
final class Abertura extends View implements Choreographer.FrameCallback {

    /** Enquanto true, o plugin Barras guarda a cor pedida pelo site e só aplica quando a abertura termina. */
    static volatile boolean ativa = false;

    private static final long MINIMO = 3000;   // tempo mínimo na tela (a animação de entrada inteira)
    private static final long MAXIMO = 9000;   // site demorando: sai assim mesmo
    private static final long SAIDA = 650;

    private static final long MAXIMO_PARADA = 8000;
    private static final long SAIDA_PARADA = 220;

    private final Activity act;
    private final boolean parada;
    private final boolean escuro;
    private final int fundo, corPonte, corTexto;
    private final Bitmap ponte, ondas;
    private final Paint pinta = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint pOndas = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint base = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Paint pRevela = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pBrilho = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pHelp = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pFloripa = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF r = new RectF();
    private final float dp;
    private long inicio = 0, saiu = 0;
    private boolean pronto = false, acabou = false;
    private Runnable aoTerminar;

    Abertura(Activity act, boolean parada) {
        super(act);
        this.parada = parada;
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
        // Sora 700, a mesma letra do nome no site (res/font/marca_sora.ttf, licença SIL OFL).
        Typeface letra;
        try { letra = act.getResources().getFont(R.font.marca_sora); }
        catch (Exception e) { letra = Typeface.create("sans-serif-medium", Typeface.BOLD); }
        for (Paint p : new Paint[] { pHelp, pFloripa }) {
            p.setTypeface(letra);
            p.setTextSize(24 * dp);
            p.setLetterSpacing(0f);
        }
        pHelp.setColor(corTexto);
        pRevela.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.DST_IN));
        pFloripa.setColor(Color.parseColor("#00ADEE"));
        setBackgroundColor(Color.TRANSPARENT);
        setClickable(true);   // não deixa o toque passar para o site enquanto aparece
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        setContentDescription("Help Floripa");
    }

    /** Põe a abertura por cima de tudo (também atrás das barras do celular, que ficam na mesma cor). */
    static Abertura mostrar(Activity act, BarrasPlugin.DuasCores barras, boolean parada) {
        Abertura a = new Abertura(act, parada);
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
    boolean parada() { return parada; }

    void aoTerminar(Runnable r) { aoTerminar = r; }

    @Override
    public void doFrame(long nanos) {
        if (acabou) return;
        long agora = SystemClock.uptimeMillis();
        if (inicio == 0) inicio = agora;
        long t = agora - inicio;
        if (saiu == 0 && ((pronto && (parada || t >= MINIMO)) || t >= (parada ? MAXIMO_PARADA : MAXIMO))) saiu = agora;
        if (saiu != 0 && agora - saiu >= (parada ? SAIDA_PARADA : SAIDA)) { terminar(); return; }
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
    /** Acelera e desacelera (entrada e saída macias). */
    private static float macio(float v) { v = limite(v); return v < .5f ? 4 * v * v * v : 1 - (float) Math.pow(-2 * v + 2, 3) / 2; }

    private static final String NOME = "HELP FLORIPA";
    private static final float ESPACO = 0.16f;   // espaço entre as letras (fração do tamanho da letra)

    /**
     * Revela o que já foi desenhado na camada da esquerda para a direita: a borda é ondulada (seno pela altura, que
     * anda com o tempo) e esfumaçada. Desenhada em faixas finas, cada uma com o seu degradê (DST_IN).
     */
    private void revelarEmOnda(Canvas c, RectF area, float prog, long t) {
        if (prog >= 1) return;
        float borda = area.width() * 0.26f, amp = area.width() * 0.06f;
        float base = area.left - borda - amp + (area.width() + borda + 2 * amp) * prog;
        int faixas = 28;
        float fh = (area.height() + 4) / faixas;
        for (int i = 0; i < faixas; i++) {
            float y0 = area.top - 2 + i * fh;
            float yf = (i + .5f) / faixas;
            float x = base + amp * (float) Math.sin(yf * Math.PI * 2.2 + t / 260.0);
            pRevela.setShader(new LinearGradient(x, 0, x + borda, 0, Color.BLACK, Color.TRANSPARENT, Shader.TileMode.CLAMP));
            c.drawRect(area.left - 2, y0, area.right + 2, y0 + fh + 1, pRevela);
        }
    }

    private void brilho(Canvas c, RectF area, float fase, float sai) {
        float x = area.left - area.width() * 0.4f + fase * area.width() * 1.8f;
        int claro = escuro ? Color.argb(Math.round(115 * (1 - sai)), 140, 225, 255) : Color.argb(Math.round(105 * (1 - sai)), 0, 173, 238);
        pBrilho.setShader(new LinearGradient(x - area.width() * 0.16f, 0, x + area.width() * 0.16f, 0,
            new int[] { Color.TRANSPARENT, claro, Color.TRANSPARENT }, null, Shader.TileMode.CLAMP));
        pBrilho.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP));
        c.drawRect(area, pBrilho);
    }

    @Override
    protected void onDraw(Canvas c) {
        long agora = SystemClock.uptimeMillis();
        long t = inicio == 0 ? 0 : agora - inicio;
        float sai = saiu == 0 ? 0 : macio((agora - saiu) / (float) (parada ? SAIDA_PARADA : SAIDA));
        int w = getWidth(), h = getHeight();
        c.drawColor(Color.argb(Math.round(255 * (1 - sai)), Color.red(fundo), Color.green(fundo), Color.blue(fundo)));
        if (ponte == null || ondas == null) return;
        if (parada) { desenharParada(c, w, h, t, 1 - sai); return; }

        // Medidas: nome em cima, ponte embaixo, o conjunto no meio da tela.
        float pw = Math.min(w * 0.56f, 230 * dp);
        float ph = pw * ponte.getHeight() / ponte.getWidth();
        float tam = Math.min(26 * dp, w * 0.068f);
        pHelp.setTextSize(tam); pFloripa.setTextSize(tam);
        float esp = tam * ESPACO;
        float[] larg = new float[NOME.length()];
        float total = 0;
        for (int i = 0; i < NOME.length(); i++) {
            Paint p = i < 5 ? pHelp : pFloripa;
            larg[i] = NOME.charAt(i) == ' ' ? tam * 0.45f : p.measureText(NOME, i, i + 1);
            total += larg[i] + (i < NOME.length() - 1 ? esp : 0);
        }
        float vao = 20 * dp;
        float alturaTudo = tam + vao + ph;
        float topo = (h - alturaTudo) / 2f - 10 * dp;
        float yTexto = topo + tam * 0.86f;
        float cx = w / 2f;

        // Saída: tudo sobe um pouco e some junto.
        float subSai = -sai * 8 * dp;
        float escala = 1 + 0.03f * sai;
        c.save();
        c.scale(escala, escala, cx, h / 2f);
        c.translate(0, subSai);

        // 1) Nome: cada letra sobe e aparece, uma depois da outra.
        RectF rTexto = new RectF(cx - total / 2f - 4 * dp, topo - 6 * dp, cx + total / 2f + 4 * dp, topo + tam + 8 * dp);
        int camT = c.saveLayer(rTexto, null);
        float x = cx - total / 2f;
        for (int i = 0; i < NOME.length(); i++) {
            char ch = NOME.charAt(i);
            if (ch != ' ') {
                float v = macio((t - 80 - i * 85) / 650f);
                if (v > 0) {
                    Paint p = i < 5 ? pHelp : pFloripa;
                    p.setAlpha(Math.round(255 * v * (1 - sai)));
                    c.drawText(String.valueOf(ch), x, yTexto + (1 - v) * 12 * dp, p);
                }
            }
            x += larg[i] + esp;
        }
        if (t > 2600) brilho(c, rTexto, macio(((t - 2600) % 3400) / 3400f), sai);
        c.restoreToCount(camT);

        // 2) Ponte: surge em onda, da esquerda para a direita, flutuando de leve no lugar.
        float flutua = (float) Math.sin(t / 900.0) * 1.5f * dp;
        float tp = topo + tam + vao + flutua;
        r.set(cx - pw / 2f, tp, cx + pw / 2f, tp + ph);
        float pProg = macio((t - 300) / 1800f);
        if (pProg > 0) {
            int camP = c.saveLayer(r.left - 2, r.top - 2, r.right + 2, r.bottom + 2, null);
            pinta.setAlpha(Math.round(255 * (1 - sai)));
            c.drawBitmap(ponte, null, r, pinta);
            if (t > 2800) brilho(c, r, macio(((t - 2800) % 3400) / 3400f), sai);
            revelarEmOnda(c, r, pProg, t);
            c.restoreToCount(camP);
        }

        // 3) Ondas azuis: entram do mesmo jeito, logo atrás da ponte.
        float oProg = macio((t - 900) / 1600f);
        if (oProg > 0) {
            int camO = c.saveLayer(r.left - 2, r.top - 2, r.right + 2, r.bottom + 2, null);
            base.setAlpha(Math.round(255 * (1 - sai)));
            c.drawBitmap(ondas, null, r, base);
            pOndas.setShader(new LinearGradient(r.left, 0, r.right, 0, Color.parseColor("#00ADEE"), Color.parseColor("#0087C2"), Shader.TileMode.CLAMP));
            pOndas.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_IN));
            pOndas.setAlpha(Math.round(255 * (1 - sai)));
            c.drawRect(r, pOndas);
            revelarEmOnda(c, r, oProg, t + 400);
            c.restoreToCount(camO);
        }
        c.restore();
    }

    /** Largura da ponte parada: a mesma do ícone da abertura do sistema (cabe no círculo de 192 dp do Android 12+). */
    static final int LARGURA_PARADA = 160;

    private void desenharParada(Canvas c, int w, int h, long t, float vis) {
        float pw = LARGURA_PARADA * dp, ph = pw * ponte.getHeight() / ponte.getWidth();
        r.set((w - pw) / 2f, (h - ph) / 2f, (w + pw) / 2f, (h + ph) / 2f);
        int a = Math.round(255 * vis);
        pinta.setAlpha(a);
        c.drawBitmap(ponte, null, r, pinta);
        int cam = c.saveLayer(r, null);
        base.setAlpha(a);
        c.drawBitmap(ondas, null, r, base);
        pOndas.setShader(new LinearGradient(r.left, 0, r.right, 0, Color.parseColor("#00ADEE"), Color.parseColor("#0087C2"), Shader.TileMode.CLAMP));
        pOndas.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_IN));
        c.drawRect(r, pOndas);
        c.restoreToCount(cam);
        // O nome embaixo, entrando suave (a abertura do sistema mostra só a ponte).
        float tam = 17 * dp, esp = tam * ESPACO, total = 0;
        pHelp.setTextSize(tam); pFloripa.setTextSize(tam);
        for (int i = 0; i < NOME.length(); i++) total += (NOME.charAt(i) == ' ' ? tam * 0.45f : (i < 5 ? pHelp : pFloripa).measureText(NOME, i, i + 1)) + (i < NOME.length() - 1 ? esp : 0);
        float x = (w - total) / 2f, y = h - Math.max(56 * dp, h * 0.075f);
        int an = Math.round(255 * vis * limite(t / 260f));
        for (int i = 0; i < NOME.length(); i++) {
            if (NOME.charAt(i) == ' ') { x += tam * 0.45f + esp; continue; }
            Paint p = i < 5 ? pHelp : pFloripa;
            p.setAlpha(an);
            c.drawText(NOME, i, i + 1, x, y, p);
            x += p.measureText(NOME, i, i + 1) + esp;
        }
    }

    /** Android 12+: na próxima vez, a abertura do SISTEMA já vem com a ponte (entrado) ou só com o fundo (animação). */
    static void prepararSistema(Activity act, boolean logado) {
        if (act == null || android.os.Build.VERSION.SDK_INT < 31) return;
        try { act.getSplashScreen().setSplashScreenTheme(logado ? R.style.AppTheme_NoActionBarLaunch_Marca : R.style.AppTheme_NoActionBarLaunch); } catch (Exception ignored) { }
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
