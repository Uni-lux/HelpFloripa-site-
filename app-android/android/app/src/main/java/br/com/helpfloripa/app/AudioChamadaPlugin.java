package br.com.helpfloripa.app;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

/**
 * Som das ligações do site no app (chamadas.js). Sem isto o WebView deixava o Android no modo de som que estava
 * (mídia × chamada) e o volume da ligação podia cair depois de desligar e ligar de novo; também não havia como
 * escolher o alto-falante.
 * <ul>
 *   <li>{@code iniciar({altoFalante})}: pede o foco do som, põe o aparelho no modo de chamada, escolhe a saída e faz as
 *   teclas de volume mexerem no volume da LIGAÇÃO.</li>
 *   <li>{@code altoFalante({ligado})}: troca entre o alto-falante e o fone do celular (ou o fone de ouvido/Bluetooth,
 *   se estiver ligado). Devolve {@code {ligado, fone}}.</li>
 *   <li>{@code terminar()}: devolve tudo como estava (modo normal, saída padrão, foco liberado).</li>
 * </ul>
 */
@CapacitorPlugin(name = "AudioChamada")
public class AudioChamadaPlugin extends Plugin {

    private AudioFocusRequest foco;
    private boolean ativo = false;

    private AudioManager am() { return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE); }

    /** Fone de ouvido com fio, USB ou Bluetooth ligado: aí o "fone" é ele, não o do celular. */
    private AudioDeviceInfo foneExterno(AudioManager a) {
        for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (d.getType()) {
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                    return d;
                default:
            }
        }
        return null;
    }

    private boolean usarSaida(boolean altoFalante) {
        AudioManager a = am();
        if (Build.VERSION.SDK_INT >= 31) {
            List<AudioDeviceInfo> lista = a.getAvailableCommunicationDevices();
            AudioDeviceInfo escolhido = null;
            for (AudioDeviceInfo d : lista) {
                int t = d.getType();
                if (altoFalante && t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) escolhido = d;
            }
            if (!altoFalante) {
                AudioDeviceInfo ext = foneExterno(a);
                for (AudioDeviceInfo d : lista) {
                    if (ext != null && d.getType() == ext.getType()) { escolhido = d; break; }
                    if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) escolhido = d;
                }
            }
            if (escolhido != null) return a.setCommunicationDevice(escolhido);
            a.clearCommunicationDevice();
            return false;
        }
        a.setSpeakerphoneOn(altoFalante);
        return a.isSpeakerphoneOn() == altoFalante;
    }

    private JSObject situacao() {
        AudioManager a = am();
        boolean ligado;
        if (Build.VERSION.SDK_INT >= 31) {
            AudioDeviceInfo d = a.getCommunicationDevice();
            ligado = d != null && d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER;
        } else ligado = a.isSpeakerphoneOn();
        JSObject r = new JSObject();
        r.put("ligado", ligado);
        r.put("fone", foneExterno(a) != null);
        return r;
    }

    @PluginMethod
    public void iniciar(PluginCall call) {
        final boolean alto = Boolean.TRUE.equals(call.getBoolean("altoFalante", false));
        getActivity().runOnUiThread(() -> {
            try {
                AudioManager a = am();
                if (foco == null) {
                    foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                        .setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .build();
                    a.requestAudioFocus(foco);
                }
                a.setMode(AudioManager.MODE_IN_COMMUNICATION);
                usarSaida(alto && foneExterno(a) == null);
                getActivity().setVolumeControlStream(AudioManager.STREAM_VOICE_CALL);
                ativo = true;
                call.resolve(situacao());
            } catch (Exception e) { call.reject("Não deu para preparar o som da ligação", e); }
        });
    }

    @PluginMethod
    public void altoFalante(PluginCall call) {
        final boolean ligado = Boolean.TRUE.equals(call.getBoolean("ligado", false));
        getActivity().runOnUiThread(() -> {
            try {
                AudioManager a = am();
                if (!ativo) { a.setMode(AudioManager.MODE_IN_COMMUNICATION); ativo = true; }
                usarSaida(ligado);
                call.resolve(situacao());
            } catch (Exception e) { call.reject("Não deu para trocar a saída do som", e); }
        });
    }

    @PluginMethod
    public void estado(PluginCall call) { call.resolve(situacao()); }

    @PluginMethod
    public void terminar(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            soltar();
            call.resolve();
        });
    }

    private void soltar() {
        try {
            AudioManager a = am();
            if (Build.VERSION.SDK_INT >= 31) a.clearCommunicationDevice();
            else a.setSpeakerphoneOn(false);
            a.setMode(AudioManager.MODE_NORMAL);
            if (foco != null) { a.abandonAudioFocusRequest(foco); foco = null; }
            getActivity().setVolumeControlStream(AudioManager.USE_DEFAULT_STREAM_TYPE);
        } catch (Exception ignored) { }
        ativo = false;
    }

    @Override
    protected void handleOnDestroy() { if (ativo) soltar(); }
}
