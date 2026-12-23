package br.com.helpfloripa.app;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.util.Log;

/**
 * O "tuu… tuu…" de quem liga e o que segura o som enquanto a conversa não começou (23/12/2026).
 *
 * O Android só deixa um app mandar na saída do som (alto-falante, telefone, fone) enquanto ele tem um som DE LIGAÇÃO tocando ou o
 * microfone aberto; sem isso, 6 segundos depois ele desfaz tudo: o som voltava sozinho para o telefone do ouvido ("começa com som
 * e depois diminui") e o Viva-voz não fazia nada durante o "Chamando…". O toque antigo (ToneGenerator) não conta como som de
 * ligação. Este conta, e entre o fim do toque e o começo da conversa fica um som mudo no lugar.
 */
final class SomChamando {
    private static final int HZ = 16000;
    private AudioTrack trilha;

    /** true = o toque de quem espera atender; false = mudo, só segurando a saída. */
    synchronized void tocar(boolean toque) {
        parar();
        try {
            short[] s = onda(toque);
            AudioTrack t = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(new AudioFormat.Builder().setSampleRate(HZ).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setBufferSizeInBytes(s.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
            t.write(s, 0, s.length);
            t.setLoopPoints(0, s.length, -1);
            t.play();
            trilha = t;
        } catch (Exception e) { Log.w("HFSom", "chamando", e); }
    }
    synchronized void parar() {
        AudioTrack t = trilha; trilha = null;
        if (t == null) return;
        try { t.pause(); t.flush(); } catch (Exception ignored) {}
        try { t.release(); } catch (Exception ignored) {}
    }
    /** O tom de chamada do Brasil: 425 Hz, 1 segundo tocando e 4 calado, com as pontas suaves (sem estalo). */
    static short[] onda(boolean toque) {
        short[] s = new short[toque ? HZ * 5 : HZ];
        if (!toque) return s;
        int rampa = HZ / 50;
        for (int i = 0; i < HZ; i++) {
            double v = Math.min(1, Math.min(i, HZ - 1 - i) / (double) rampa);
            s[i] = (short) (Math.sin(2 * Math.PI * 425 * i / HZ) * v * 11000);
        }
        return s;
    }
}
