package br.com.helpfloripa.app;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * Áudio da conversa nativa: foto de quem gravou com o microfone, tocar, onda com a bolinha que arrasta e a velocidade no lugar da
 * foto enquanto toca (o mesmo modelo do audio-ondas.js). Toca um por vez; sair da conversa para.
 */
final class MsgAudio extends LinearLayout {
    interface Pedido { void url(JSONObject item, Dado d); void tocou(JSONObject item); void medir(JSONObject item); void erro(); }
    interface Dado { void ok(String u); }

    /** O que está tocando (sobrevive à linha reaproveitada na rolagem). */
    static final class Toca {
        private static MediaPlayer mp; static String id = ""; static float vel = 1; static boolean carregando; private static MsgAudio tela; private static AudioFocusRequest foco; private static int vez;
        private static final Map<String, Float> POS = new HashMap<>(); // onde a pessoa deixou a bolinha
        static boolean tocando() { try { return mp != null && mp.isPlaying(); } catch (IllegalStateException e) { return false; } }
        static float fracao() { try { return mp == null || mp.getDuration() <= 0 ? 0 : Math.min(1, mp.getCurrentPosition() / (float) mp.getDuration()); } catch (IllegalStateException e) { return 0; } }
        static int ms() { try { return mp == null ? 0 : mp.getCurrentPosition(); } catch (IllegalStateException e) { return 0; } }
        static void parar(Context c) {
            vez++; carregando = false;
            if (mp != null) { try { POS.put(id, fracao()); } catch (Exception ignored) {} try { mp.release(); } catch (Exception ignored) {} mp = null; }
            id = ""; largarFoco(c); if (tela != null) tela.pintar();
        }
        private static void largarFoco(Context c) { if (foco != null) { ((AudioManager) c.getSystemService(Context.AUDIO_SERVICE)).abandonAudioFocusRequest(foco); foco = null; } }
        private static void pausar(Context c) { try { if (mp != null && mp.isPlaying()) mp.pause(); } catch (IllegalStateException ignored) {} largarFoco(c); if (tela != null) tela.pintar(); }
        private static void tocar(MsgAudio t) {
            Context c = t.getContext(); String meu = t.item.optString("id"); tela = t;
            if (meu.equals(id) && mp != null) { if (tocando()) pausar(c); else { try { mp.start(); pedirFoco(c); velocidade(); } catch (IllegalStateException e) { parar(c); } t.pintar(); } return; }
            if (meu.equals(id) && carregando) return;
            parar(c); tela = t; id = meu; carregando = true; int agora = ++vez; t.pintar();
            JSONObject it = t.item; Pedido p = t.pedido;
            p.url(it, u -> MsgMidia.arquivo(c, u, f -> {
                if (agora != vez) return;
                carregando = false;
                if (f == null) { id = ""; p.erro(); if (tela != null) tela.pintar(); return; }
                try {
                    mp = new MediaPlayer();
                    mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    mp.setDataSource(f.getPath());
                    mp.setOnCompletionListener(x -> { POS.remove(meu); parar(c); POS.remove(meu); if (tela != null) tela.pintar(); });
                    mp.setOnErrorListener((x, a, b) -> { parar(c); p.erro(); return true; });
                    mp.setOnPreparedListener(x -> {
                        if (agora != vez) return;
                        Float q = POS.remove(meu); if (q != null && q > 0 && q < .99f) x.seekTo((int) (q * x.getDuration()));
                        pedirFoco(c); x.start(); velocidade(); p.tocou(it); if (tela != null) tela.pintar();
                    });
                    mp.prepareAsync();
                } catch (Exception e) { parar(c); p.erro(); }
            }));
        }
        private static void velocidade() { try { if (mp != null && mp.isPlaying()) mp.setPlaybackParams(mp.getPlaybackParams().setSpeed(vel)); } catch (Exception ignored) {} }
        private static void pedirFoco(Context c) { // música de outro app para enquanto o áudio toca; ligação ou outro som pausa este
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setOnAudioFocusChangeListener(x -> { if (x < 0 && x != AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) pausar(c); }).build();
            am.requestAudioFocus(foco);
        }
    }

    private final MsgVisual v; private JSONObject item = new JSONObject(); private Pedido pedido; private boolean meu;
    private final FrameLayout av; private final ImageView foto, mic, play; private final TextView tempo, vel; private final Onda onda;
    private int cor, corPlay, apagada;

    MsgAudio(MsgVisual v) {
        super(v.c); this.v = v; setGravity(Gravity.CENTER_VERTICAL);
        av = new FrameLayout(v.c); foto = new ImageView(v.c); av.addView(foto, new FrameLayout.LayoutParams(v.px(46), v.px(46), Gravity.CENTER));
        mic = new ImageView(v.c); av.addView(mic, new FrameLayout.LayoutParams(v.px(20), v.px(20), Gravity.BOTTOM | Gravity.END));
        vel = v.txt(12.5f, 0, true); vel.setGravity(Gravity.CENTER); av.addView(vel, new FrameLayout.LayoutParams(v.px(44), v.px(28), Gravity.CENTER));
        vel.setOnClickListener(x -> { Toca.vel = Toca.vel == 1 ? 1.5f : Toca.vel == 1.5f ? 2 : 1; Toca.velocidade(); pintar(); });
        play = new ImageView(v.c); int p = v.px(7); play.setPadding(p, p, p, p); play.setOnClickListener(x -> Toca.tocar(this));
        LinearLayout meio = v.coluna(); onda = new Onda(); tempo = v.txt(11.5f, 0, false);
        meio.addView(new View(v.c), MsgVisual.lp(1, v.px(13))); meio.addView(onda, MsgVisual.lp(-1, v.px(30))); LinearLayout.LayoutParams lt = MsgVisual.lp(-2, v.px(15)); lt.leftMargin = v.px(8); meio.addView(tempo, lt);
        addView(av, MsgVisual.lp(v.px(50), v.px(50))); addView(play, MsgVisual.lp(v.px(38), v.px(38))); addView(meio, MsgVisual.lp(0, -2, 1));
    }
    void por(JSONObject o, String url, String nome, Pedido p, int corTexto) {
        item = o; pedido = p; meu = o.optInt("eu") == 1; // Não ouvido chama a atenção (ciano); ouvido fica apagado. No meu, verde depois que a outra pessoa ouviu.
        boolean novo = o.optInt("no") == 1, ouviu = o.optInt("ou") == 1; cor = meu ? (ouviu ? 0xFF3EE89E : 0xFFFFFFFF) : novo ? MsgVisual.AZUL : v.sub; corPlay = meu ? 0xFFFFFFFF : novo ? MsgVisual.AZUL : (corTexto & 0xFFFFFF) | 0xB2000000; apagada = novo ? 0x9900ADEE : (corTexto & 0xFFFFFF) | 0x52000000;
        FotosLista.pintar(v.c, foto, url, nome);
        int cm = meu && ouviu ? 0xFF3EE89E : novo ? MsgVisual.AZUL : (corTexto & 0xFFFFFF) | 0x8C000000;
        mic.setImageDrawable(new IconeMsg("mic", cm, 2.4f)); ((FrameLayout.LayoutParams) mic.getLayoutParams()).gravity = Gravity.BOTTOM | (meu ? Gravity.START : Gravity.END);
        tempo.setTextColor((corTexto & 0xFFFFFF) | 0xCC000000); vel.setTextColor(corTexto); vel.setBackground(v.tocavel(v.forma((corTexto & 0xFFFFFF) | 0x2E000000, 14), 14));
        View a = getChildAt(0); if ((a == av) == meu) { removeView(av); if (meu) addView(av); else addView(av, 0); } // a minha foto à direita
        onda.por(o.optString("on")); if (item.optString("id").equals(Toca.id)) Toca.tela = this;
        if (o.optString("du").isEmpty() || "0:00".equals(o.optString("du"))) p.medir(o); // ainda sem onda e duração
        pintar();
    }
    private boolean ativo() { return item.optString("id").equals(Toca.id); }
    private void pintar() {
        boolean a = ativo(), t = a && Toca.tocando();
        play.setImageDrawable(new IconeMsg(t ? "pausa" : "play", a && Toca.carregando ? (corPlay & 0xFFFFFF) | 0x55000000 : corPlay, 2.2f)); play.setContentDescription(t ? "Pausar áudio" : "Tocar áudio");
        foto.setVisibility(t ? INVISIBLE : VISIBLE); mic.setVisibility(t ? INVISIBLE : VISIBLE); vel.setVisibility(t ? VISIBLE : GONE);
        vel.setText((Toca.vel == 1 ? "1" : Toca.vel == 2 ? "2" : "1,5") + "x"); vel.setContentDescription("Velocidade " + vel.getText());
        escrever(); onda.invalidate();
    }
    private void escrever() { String t = ativo() && Toca.ms() > 0 ? MsgTextos.relogio(Toca.ms()) : item.optString("du"); if (!t.contentEquals(tempo.getText())) tempo.setText(t); }

    private final class Onda extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); private float[] b = new float[0]; private float arr = -1;
        Onda() { super(v.c); setContentDescription("Posição do áudio"); }
        void por(String s) { int n = s.isEmpty() ? 34 : s.length(); b = new float[n]; for (int i = 0; i < n; i++) b[i] = s.isEmpty() ? .4f : Math.max(.08f, Math.min(1, (s.charAt(i) - 48) / 40f)); arr = -1; }
        private float f() { Float q; return arr >= 0 ? arr : ativo() ? Toca.fracao() : (q = Toca.POS.get(item.optString("id"))) != null ? q : 0; }
        @Override protected void onDraw(Canvas c) {
            float m = v.px(8), w = getWidth() - 2 * m, h = getHeight(), passo = w / Math.max(1, b.length), larg = Math.min(passo * .62f, v.dp * 3), f = f();
            for (int i = 0; i < b.length; i++) { float x = m + i * passo, a = h * (.18f + b[i] * .82f); boolean on = (i + .5f) / b.length <= f; p.setColor(on ? cor : apagada); c.drawRoundRect(x, (h - a) / 2, x + larg, (h + a) / 2, larg / 2, larg / 2, p); }
            p.setColor(cor); c.drawCircle(m + w * f, h / 2, v.dp * (arr >= 0 ? 8.5f : 6.5f), p);
            if (ativo() && Toca.tocando()) { escrever(); postInvalidateOnAnimation(); }
        }
        @Override public boolean onTouchEvent(MotionEvent e) { // só a bolinha arrasta: rolar a conversa por cima da onda não pula o áudio
            float m = v.px(8), w = Math.max(1, getWidth() - 2 * m), x = Math.max(0, Math.min(1, (e.getX() - m) / w));
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN: if (Math.abs(e.getX() - m - w * f()) > v.px(22)) return false; arr = x; getParent().requestDisallowInterceptTouchEvent(true); invalidate(); return true;
                case MotionEvent.ACTION_MOVE: arr = x; invalidate(); return true;
                case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: { float q = arr; arr = -1; if (ativo() && Toca.mp != null) { try { Toca.mp.seekTo((int) (q * Toca.mp.getDuration())); } catch (IllegalStateException ignored) {} } else Toca.POS.put(item.optString("id"), q); invalidate(); return true; }
            }
            return false;
        }
    }
}
