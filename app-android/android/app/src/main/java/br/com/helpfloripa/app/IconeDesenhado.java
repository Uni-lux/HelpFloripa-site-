package br.com.helpfloripa.app;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;

/**
 * Ícones de traço das telas nativas (lista de conversas, 22/12/2026), desenhados num quadro de 24×24 como os do site
 * (sem arquivos de imagem e sem emoji). Tipos: voltar, lupa, mais, pin, mudo, check, check2, selo, alerta.
 */
public class IconeDesenhado extends Drawable {
    private final String tipo;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int cor;

    IconeDesenhado(String tipo, int cor) {
        this.tipo = tipo; this.cor = cor;
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setColor(cor);
    }

    @Override
    public void draw(Canvas c) {
        float w = getBounds().width(), h = getBounds().height();
        if (w <= 0 || h <= 0) return;
        float k = Math.min(w, h) / 24f;
        c.save();
        c.translate(getBounds().left + (w - 24 * k) / 2f, getBounds().top + (h - 24 * k) / 2f);
        c.scale(k, k);
        p.setStrokeWidth(2f);
        p.setStyle(Paint.Style.STROKE);
        Path a = new Path();
        switch (tipo) {
            case "voltar": a.moveTo(15, 5); a.lineTo(8, 12); a.lineTo(15, 19); break;
            case "lupa":
                c.drawCircle(10.5f, 10.5f, 6.5f, p);
                a.moveTo(15.5f, 15.5f); a.lineTo(20, 20); break;
            case "mais": a.moveTo(12, 5); a.lineTo(12, 19); a.moveTo(5, 12); a.lineTo(19, 12); break;
            case "pin":
                a.moveTo(9, 4); a.lineTo(15, 4); a.moveTo(10, 4); a.lineTo(9.5f, 10); a.lineTo(6.5f, 13.5f); a.lineTo(17.5f, 13.5f);
                a.lineTo(14.5f, 10); a.lineTo(14, 4); a.moveTo(12, 13.5f); a.lineTo(12, 20); break;
            case "mudo":
                a.moveTo(6, 16); a.lineTo(6, 10.5f); a.cubicTo(6, 7, 8.5f, 4.5f, 12, 4.5f); a.cubicTo(13.6f, 4.5f, 15, 5.1f, 16.1f, 6.1f);
                a.moveTo(18, 9.5f); a.lineTo(18, 16); a.lineTo(19.5f, 17.5f); a.lineTo(8, 17.5f);
                a.moveTo(10, 20.5f); a.lineTo(14, 20.5f); a.moveTo(4, 4); a.lineTo(20, 20); break;
            case "check": a.moveTo(5, 12.5f); a.lineTo(9.5f, 17); a.lineTo(19, 7.5f); break;
            case "check2":
                a.moveTo(2.5f, 12.5f); a.lineTo(7, 17); a.lineTo(16, 8);
                a.moveTo(11.5f, 16); a.lineTo(12.5f, 17); a.lineTo(21.5f, 8); break;
            case "relogio":
                c.drawCircle(12, 12, 8, p);
                a.moveTo(12, 7.5f); a.lineTo(12, 12); a.lineTo(15, 14); break;
            case "selo": {
                // Selo de perfil verificado: estrela arredondada cheia com o "check" vazado.
                Paint f = new Paint(Paint.ANTI_ALIAS_FLAG); f.setColor(cor); f.setStyle(Paint.Style.FILL);
                Path s = new Path();
                for (int i = 0; i < 16; i++) {
                    double ang = Math.PI * 2 * i / 16 - Math.PI / 2;
                    float r = i % 2 == 0 ? 10.5f : 8.6f;
                    float x = 12 + (float) Math.cos(ang) * r, y = 12 + (float) Math.sin(ang) * r;
                    if (i == 0) s.moveTo(x, y); else s.lineTo(x, y);
                }
                s.close();
                c.drawPath(s, f);
                Paint v = new Paint(p); v.setColor(0xFFFFFFFF); v.setStrokeWidth(2.2f);
                Path ck = new Path(); ck.moveTo(8, 12.3f); ck.lineTo(10.8f, 15); ck.lineTo(16.2f, 9.4f);
                c.drawPath(ck, v);
                c.restore();
                return;
            }
            case "alerta":
                c.drawCircle(12, 12, 9, p);
                a.moveTo(12, 7.5f); a.lineTo(12, 12.5f); a.moveTo(12, 16.2f); a.lineTo(12, 16.4f); break;
            case "nuvem":
                a.addRoundRect(new RectF(4, 10, 20, 18), 4, 4, Path.Direction.CW);
                c.drawCircle(10, 10, 4, p); c.drawCircle(15, 11, 3, p);
                break;
            default: break;
        }
        c.drawPath(a, p);
        c.restore();
    }

    @Override public void setAlpha(int alpha) { p.setAlpha(alpha); invalidateSelf(); }
    @Override public void setColorFilter(ColorFilter cf) { p.setColorFilter(cf); invalidateSelf(); }
    @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    @Override public int getIntrinsicWidth() { return -1; }
    @Override public int getIntrinsicHeight() { return -1; }
}
