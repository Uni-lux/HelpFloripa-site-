package br.com.helpfloripa.app;

import android.content.Context;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

/**
 * Saída do som das ligações (19/12/2026, pedido do dono: "alto-falante bem profissional"). O navegador não deixa o
 * site escolher entre alto-falante e telefone; o app escolhe por aqui. Usado por chamadas.js:
 *
 *   AudioLigacao.iniciar({ alto })   começa: modo de chamada, botões de volume no volume da ligação e a saída padrão
 *                                    (fone Bluetooth/com fio se houver; senão alto-falante no vídeo e telefone na voz)
 *   AudioLigacao.rota({ rota })      "alto" | "fone" (telefone, no ouvido) | "bluetooth" | "fio"
 *   AudioLigacao.reaplicar()         aplica de novo (o som da conversa começa depois e o WebView pode mexer na saída)
 *   AudioLigacao.proximidade({ ligar }) tela apaga encostada no rosto (só faz sentido no telefone)
 *   AudioLigacao.parar()             devolve tudo como estava
 *   evento "mudou"                   { rota, disponiveis: [{ id, nome }] } quando um fone entra ou sai
 *
 * Fone que entra vira a saída na hora (como no telefone do celular); fone que sai volta para a saída padrão.
 */
@CapacitorPlugin(name = "AudioLigacao")
public class AudioLigacaoPlugin extends Plugin {

    private AudioManager am;
    private final Handler h = new Handler(Looper.getMainLooper());
    private boolean ativo = false;
    private String padrao = "fone";
    private String pedida = "fone";
    private long pedidaEm; // a pessoa escolheu agora: o fone "entrando" por causa da própria troca não desfaz a escolha
    private int modoAntes = AudioManager.MODE_NORMAL;
    private PowerManager.WakeLock prox;
    private AudioDeviceCallback ouvinte;

    @Override
    public void load() {
        am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    // ---------- o que existe agora ----------
    private static String tipoDe(int t) {
        switch (t) {
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE: return "fone";
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER: return "alto";
            case AudioDeviceInfo.TYPE_BLUETOOTH_SCO: return "bluetooth";
            case AudioDeviceInfo.TYPE_WIRED_HEADSET:
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
            case AudioDeviceInfo.TYPE_USB_HEADSET: return "fio";
            default:
                if (Build.VERSION.SDK_INT >= 31 && (t == AudioDeviceInfo.TYPE_BLE_HEADSET || t == AudioDeviceInfo.TYPE_BLE_SPEAKER)) return "bluetooth";
                return null;
        }
    }

    /** Uma saída de cada tipo (a primeira que aparecer). */
    private List<AudioDeviceInfo> saidas() {
        List<AudioDeviceInfo> lista = new ArrayList<>();
        List<String> vistos = new ArrayList<>();
        AudioDeviceInfo[] todos;
        if (Build.VERSION.SDK_INT >= 31) todos = am.getAvailableCommunicationDevices().toArray(new AudioDeviceInfo[0]);
        else todos = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
        boolean temFio = false;
        for (AudioDeviceInfo d : todos) if ("fio".equals(tipoDe(d.getType()))) temFio = true;
        for (AudioDeviceInfo d : todos) {
            String t = tipoDe(d.getType());
            if (t == null || vistos.contains(t)) continue;
            // Antes do Android 12, com fone com fio ligado o "telefone" não existe de verdade (o som vai para o fio).
            if (Build.VERSION.SDK_INT < 31 && temFio && "fone".equals(t)) continue;
            vistos.add(t); lista.add(d);
        }
        return lista;
    }

    private AudioDeviceInfo saida(String tipo) {
        for (AudioDeviceInfo d : saidas()) if (tipo.equals(tipoDe(d.getType()))) return d;
        return null;
    }

    private String nomeDe(AudioDeviceInfo d) {
        String t = tipoDe(d.getType());
        if ("bluetooth".equals(t)) {
            CharSequence n = d.getProductName();
            String s = n == null ? "" : n.toString().trim();
            return s.isEmpty() || s.equalsIgnoreCase(Build.MODEL) ? "Fone Bluetooth" : s;
        }
        if ("fio".equals(t)) return "Fone de ouvido";
        if ("alto".equals(t)) return "Alto-falante";
        return "Telefone";
    }

    private String rotaAgora() {
        if (Build.VERSION.SDK_INT >= 31) {
            AudioDeviceInfo d = am.getCommunicationDevice();
            String t = d == null ? null : tipoDe(d.getType());
            if (t != null) return t;
        } else {
            if (am.isSpeakerphoneOn()) return "alto";
            if (am.isBluetoothScoOn()) return "bluetooth";
            if (saida("fio") != null) return "fio";
        }
        return saida("fone") != null ? "fone" : "alto";
    }

    private JSObject estado() {
        JSObject r = new JSObject();
        JSArray disp = new JSArray();
        for (AudioDeviceInfo d : saidas()) {
            JSObject o = new JSObject();
            o.put("id", tipoDe(d.getType()));
            o.put("nome", nomeDe(d));
            disp.put(o);
        }
        r.put("rota", ativo ? rotaAgora() : pedida);
        r.put("disponiveis", disp);
        r.put("ativo", ativo);
        return r;
    }

    // ---------- trocar a saída ----------
    private String externa() {
        if (saida("bluetooth") != null) return "bluetooth";
        if (saida("fio") != null) return "fio";
        return null;
    }

    @SuppressWarnings("deprecation")
    private void aplicar() {
        if (!ativo) return;
        String alvo = pedida;
        if (saida(alvo) == null) alvo = externa() != null ? externa() : (saida(padrao) != null ? padrao : "alto");
        if (Build.VERSION.SDK_INT >= 31) {
            AudioDeviceInfo d = saida(alvo);
            if (d != null && !am.setCommunicationDevice(d)) am.clearCommunicationDevice();
            return;
        }
        switch (alvo) {
            case "alto":
                if (am.isBluetoothScoOn()) { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
                am.setSpeakerphoneOn(true);
                break;
            case "bluetooth":
                am.setSpeakerphoneOn(false);
                am.startBluetoothSco();
                am.setBluetoothScoOn(true);
                break;
            default: // telefone ou fone com fio: o Android escolhe sozinho entre os dois
                if (am.isBluetoothScoOn()) { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
                am.setSpeakerphoneOn(false);
        }
    }

    /** Aplica agora e de novo um pouco depois: o WebView liga o som da conversa por conta própria e pode mexer na saída. */
    private void aplicarFirme() {
        aplicar();
        h.postDelayed(this::aplicar, 600);
        h.postDelayed(this::aplicar, 1600);
    }

    private void avisar() { notifyListeners("mudou", estado()); }

    // ---------- chamados pelo site ----------
    @PluginMethod
    public void iniciar(PluginCall call) {
        final boolean alto = Boolean.TRUE.equals(call.getBoolean("alto", false));
        h.post(() -> {
            try {
                if (!ativo) {
                    modoAntes = am.getMode();
                    ativo = true;
                    ouvir(true);
                }
                am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                if (getActivity() != null) getActivity().setVolumeControlStream(AudioManager.STREAM_VOICE_CALL);
                padrao = alto ? "alto" : (saida("fone") != null ? "fone" : "alto");
                String ext = externa();
                pedida = ext != null ? ext : padrao;
                aplicarFirme();
                call.resolve(estado());
            } catch (Exception e) {
                call.reject("Não foi possível escolher a saída do som", e);
            }
        });
    }

    @PluginMethod
    public void rota(PluginCall call) {
        final String r = call.getString("rota", "");
        h.post(() -> {
            if (!ativo) { call.reject("A ligação não começou"); return; }
            if (saida(r) == null) { call.reject("Essa saída não está disponível"); return; }
            pedida = r; pedidaEm = android.os.SystemClock.elapsedRealtime();
            aplicarFirme();
            // A troca leva um instante no Android: responde com o estado depois que ela assenta.
            h.postDelayed(() -> { call.resolve(estado()); avisar(); }, 250);
        });
    }

    @PluginMethod
    public void reaplicar(PluginCall call) {
        h.post(() -> { aplicarFirme(); call.resolve(estado()); });
    }

    @PluginMethod
    public void estado(PluginCall call) {
        h.post(() -> call.resolve(estado()));
    }

    @PluginMethod
    public void proximidade(PluginCall call) {
        final boolean ligar = Boolean.TRUE.equals(call.getBoolean("ligar", false));
        h.post(() -> {
            try {
                if (ligar && ativo) {
                    if (prox == null) {
                        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
                        if (pm != null && pm.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK))
                            prox = pm.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "helpfloripa:ligacao");
                    }
                    // Com limite (2 h): se algo der errado, o aparelho não fica preso com o sensor ligado.
                    if (prox != null && !prox.isHeld()) prox.acquire(2 * 60 * 60 * 1000L);
                } else soltarProx();
                JSObject r = new JSObject();
                r.put("ligado", prox != null && prox.isHeld());
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Sensor de proximidade indisponível", e);
            }
        });
    }

    @PluginMethod
    public void parar(PluginCall call) {
        h.post(() -> { limpar(); call.resolve(); });
    }

    // ---------- fones que entram e saem ----------
    private void ouvir(boolean sim) {
        if (sim && ouvinte == null) {
            ouvinte = new AudioDeviceCallback() {
                @Override
                public void onAudioDevicesAdded(AudioDeviceInfo[] add) {
                    if (!ativo) return;
                    if (android.os.SystemClock.elapsedRealtime() - pedidaEm > 3000) for (AudioDeviceInfo d : add) {
                        String t = tipoDe(d.getType());
                        if ("bluetooth".equals(t) || "fio".equals(t)) { pedida = t; break; }
                    }
                    aplicarFirme();
                    h.postDelayed(AudioLigacaoPlugin.this::avisar, 300);
                }

                @Override
                public void onAudioDevicesRemoved(AudioDeviceInfo[] rem) {
                    if (!ativo) return;
                    if (saida(pedida) == null) pedida = externa() != null ? externa() : padrao;
                    aplicarFirme();
                    h.postDelayed(AudioLigacaoPlugin.this::avisar, 300);
                }
            };
            am.registerAudioDeviceCallback(ouvinte, h);
        } else if (!sim && ouvinte != null) {
            am.unregisterAudioDeviceCallback(ouvinte);
            ouvinte = null;
        }
    }

    private void soltarProx() {
        try { if (prox != null && prox.isHeld()) prox.release(); } catch (Exception ignore) {}
    }

    @SuppressWarnings("deprecation")
    private void limpar() {
        h.removeCallbacksAndMessages(null);
        soltarProx();
        if (!ativo) return;
        ativo = false;
        ouvir(false);
        try {
            if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice();
            if (am.isBluetoothScoOn()) { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
            am.setSpeakerphoneOn(false);
            am.setMode(modoAntes == AudioManager.MODE_IN_COMMUNICATION ? AudioManager.MODE_NORMAL : modoAntes);
        } catch (Exception ignore) {}
        if (getActivity() != null) getActivity().setVolumeControlStream(AudioManager.USE_DEFAULT_STREAM_TYPE);
        pedida = "fone";
    }

    /** O app fechou no meio da ligação: devolve o som ao normal. (Página que recarregou: chamadas.js chama parar().) */
    @Override
    protected void handleOnDestroy() { limpar(); }
}
