package br.com.helpfloripa.app;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import androidx.core.graphics.PathParser;
import java.util.HashMap;
import java.util.Map;

/** Um ícone do site (IconesMsg) desenhado no quadro de 24×24, na cor pedida. */
final class IconeMsg extends Drawable {
    private static final Map<String, Path[]> FEITOS = new HashMap<>();
    private static final Map<String, char[]> MARCAS = new HashMap<>();
    private final String nome;
    private final int cor;
    private final float traco;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

    IconeMsg(String nome, int cor) { this(nome, cor, 1.9f); }
    IconeMsg(String nome, int cor, float traco) {
        this.nome = nome; this.cor = cor; this.traco = traco;
        p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        preparar(nome);
    }
    /** Ícone que veio da página (menus do Perfil): [[desenho, cheio, traço], ...] no quadro de 24. */
    static void guardar(String nome, org.json.JSONArray ps) {
        if (ps == null || FEITOS.containsKey(nome)) return; StringBuilder b = new StringBuilder();
        for (int i = 0; i < ps.length(); i++) { org.json.JSONArray q = ps.optJSONArray(i); if (q == null) continue; boolean ch = q.optInt(1) == 1, tr = q.optInt(2) == 1; if (b.length() > 0) b.append('|'); b.append(ch && tr ? "+" : ch ? "#" : "").append(q.optString(0).replace("|", " ")); }
        IconesMsg.TODOS.put(nome, b.toString());
    }
    private static void preparar(String nome) {
        if (FEITOS.containsKey(nome)) return;
        String d = IconesMsg.TODOS.get(nome);
        if (d == null) d = "";
        String[] ps = d.isEmpty() ? new String[0] : d.split("\\|");
        Path[] r = new Path[ps.length]; char[] m = new char[ps.length];
        for (int i = 0; i < ps.length; i++) {
            char c = ps[i].charAt(0);
            boolean marca = c == '#' || c == '+' || c == '!';
            m[i] = marca ? c : ' ';
            try { r[i] = PathParser.createPathFromPathData(marca ? ps[i].substring(1) : ps[i]); } catch (Exception e) { r[i] = new Path(); }
        }
        FEITOS.put(nome, r); MARCAS.put(nome, m);
    }
    @Override public void draw(Canvas c) {
        float w = getBounds().width(), h = getBounds().height(), k = Math.min(w, h) / 24f;
        if (k <= 0) return;
        Path[] ps = FEITOS.get(nome); char[] ms = MARCAS.get(nome);
        c.save();
        c.translate(getBounds().left + (w - 24 * k) / 2f, getBounds().top + (h - 24 * k) / 2f);
        c.scale(k, k);
        for (int i = 0; i < ps.length; i++) {
            p.setColor(ms[i] == '!' ? 0xFFFFFFFF : cor);
            p.setStrokeWidth(ms[i] == '!' ? 2.2f : traco);
            p.setStyle(ms[i] == '#' ? Paint.Style.FILL : ms[i] == '+' ? Paint.Style.FILL_AND_STROKE : Paint.Style.STROKE);
            c.drawPath(ps[i], p);
        }
        c.restore();
    }
    @Override public void setAlpha(int a) { p.setAlpha(a); invalidateSelf(); }
    @Override public void setColorFilter(ColorFilter f) { p.setColorFilter(f); invalidateSelf(); }
    @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
