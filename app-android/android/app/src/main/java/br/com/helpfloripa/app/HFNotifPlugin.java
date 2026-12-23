package br.com.helpfloripa.app;

import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Notificações desenhadas pelo app (Notificador.java). O site (push.js) vê que o plugin existe e grava o aparelho com
 * nativo: 2 (o servidor passa a mandar as notificações novas). Também: tirar a notificação de uma conversa que a pessoa
 * abriu ou de uma ligação que a tela do site atendeu (limpar), e saber se a ligação pode tocar em tela cheia.
 */
@CapacitorPlugin(name = "HFNotif")
public class HFNotifPlugin extends Plugin {

    private static HFNotifPlugin instancia;
    @Override
    public void load() { instancia = this; }

    /**
     * Ligação em andamento (LigacaoServico): {ativo, nome, foto, video, desde (ms, 0 = ainda não conectou), situacao}.
     * Mostra a notificação fixa com o tempo e o Encerrar e mantém o microfone vivo com o app no fundo.
     */
    @PluginMethod
    public void emLigacao(PluginCall call) {
        boolean ativo = Boolean.TRUE.equals(call.getBoolean("ativo", false));
        JSObject r = new JSObject();
        if (!ativo) { LigacaoServico.desligar(getContext()); MainActivity.ligacaoVideo(false); r.put("ok", true); call.resolve(r); return; }
        MainActivity.ligacaoVideo(Boolean.TRUE.equals(call.getBoolean("video", false)));
        String foto = call.getString("foto", "");
        if (foto == null || !foto.startsWith("https://firebasestorage.googleapis.com/")) foto = "";
        long desde = 0;
        try { Double d = call.getDouble("desde"); if (d != null) desde = d.longValue(); } catch (Exception ignored) {}
        r.put("ok", LigacaoServico.ligar(getContext(), corta(call.getString("nome", ""), 60), foto,
            Boolean.TRUE.equals(call.getBoolean("video", false)), desde, corta(call.getString("situacao", ""), 60)));
        call.resolve(r);
    }
    /** A janelinha flutuante está ligada para o app nas configurações do celular (Xiaomi/Samsung às vezes desligam). */
    @PluginMethod
    public void pip(PluginCall call) {
        JSObject r = new JSObject();
        r.put("existe", JanelaPip.existe(getContext()));
        r.put("permitida", MainActivity.pipPermitida());
        call.resolve(r);
    }
    @PluginMethod
    public void ajustePip(PluginCall call) { MainActivity.abrirAjustePip(); call.resolve(); }

    private static String corta(String s, int n) { return s == null ? "" : s.length() > n ? s.substring(0, n) : s; }

    /** O Encerrar da notificação da ligação (ou o app tirado dos recentes) avisa o site: chamadas.js encerra. */
    static void avisarLigacao(String acao) {
        HFNotifPlugin p = instancia;
        if (p == null) return;
        JSObject d = new JSObject(); d.put("acao", acao);
        // Sem guardar para depois: um "encerrar" sem ninguém ouvindo ficava guardado e derrubava a PRÓXIMA ligação.
        try { p.notifyListeners("ligacao", d, false); } catch (Exception ignored) {}
    }

    @PluginMethod
    public void limpar(PluginCall call) {
        String tag = call.getString("tag");
        if (tag != null && tag.startsWith("chamada-")) Telefonia.paginaCuida(tag.substring(8)); // a página está mostrando esta ligação
        Notificador.tirar(getContext(), tag);
        call.resolve();
    }

    /** Conversa aberta e à vista no Mensagens ("" = nenhuma): só dela a notificação não aparece (HFMensageiro). */
    @PluginMethod
    public void conversa(PluginCall call) {
        String id = call.getString("id", "");
        MainActivity.conversaAberta = id == null ? "" : id;
        if (!MainActivity.conversaAberta.isEmpty()) Notificador.tirar(getContext(), "conv-" + MainActivity.conversaAberta);
        call.resolve();
    }

    /** Alguém entrou ou saiu da conta (firebase.js): entrado, o app abre sem a abertura animada (MainActivity). */
    @PluginMethod
    public void sessao(PluginCall call) {
        boolean logado = Boolean.TRUE.equals(call.getBoolean("logado", false));
        String uid = call.getString("uid", "");
        android.content.SharedPreferences sp = getContext().getSharedPreferences(MainActivity.PREFS_SESSAO, android.content.Context.MODE_PRIVATE);
        // Saiu da conta: some também o que chegou pelo "Compartilhar". Só na saída: quem compartilhou SEM estar entrado
        // passa pelo login e continua de onde parou.
        if (!logado && sp.getBoolean("logado", false)) Recebido.limpar(getContext(), 0);
        sp.edit().putBoolean("logado", logado).putString("uid", logado && uid != null ? uid : "").apply();
        if (!logado) Notificador.esquecerTudo(getContext());
        Notificador.esquecerListaAntiga(getContext());
        call.resolve();
    }
    /** O aviso é para quem está entrado agora neste celular? (sem saber = mostra, como antes) */
    static boolean daContaDaqui(android.content.Context c, String u) {
        android.content.SharedPreferences sp = c.getSharedPreferences(MainActivity.PREFS_SESSAO, android.content.Context.MODE_PRIVATE);
        if (!sp.getBoolean("logado", true)) return false;
        String eu = sp.getString("uid", "");
        return u == null || u.isEmpty() || eu.isEmpty() || eu.equals(u);
    }

    /** O app foi aberto (push.js): tira as notificações vistas, menos uma ligação tocando. */
    @PluginMethod
    public void limparVistas(PluginCall call) { Notificador.limparVistas(getContext()); call.resolve(); }

    /**
     * Toque de ligação com o app aberto (chamadas.js, 20/12/2026): o mesmo toque de chamada do celular, em repetição, com
     * vibração. Antes o site tocava um bipe que parecia o "chamando…" de quem liga. {tocar: true|false}.
     */
    private static android.media.Ringtone toque;
    private static android.os.Vibrator vib;
    @PluginMethod
    public void toque(PluginCall call) {
        boolean tocar = Boolean.TRUE.equals(call.getBoolean("tocar", false));
        pararToque();
        if (tocar) tocarToque(getContext());
        call.resolve();
    }
    static void tocarToque(android.content.Context ctx) { tocarToque(ctx, true); }
    /** O toque nunca passa do tempo de uma ligação, aconteça o que acontecer com a tela. */
    private static final android.os.Handler LIMITE = new android.os.Handler(android.os.Looper.getMainLooper());
    private static final Runnable PARAR = HFNotifPlugin::pararToque;
    static synchronized boolean tocando() { return toque != null || vib != null; }
    static synchronized void tocarToque(android.content.Context ctx, boolean vibrar) {
        pararToque();
        LIMITE.postDelayed(PARAR, 50000);
        {
            try {
                android.media.AudioManager am = ctx.getSystemService(android.media.AudioManager.class);
                int modo = am != null ? am.getRingerMode() : android.media.AudioManager.RINGER_MODE_NORMAL;
                // "Não perturbe" ligado (só alarmes ou silêncio total): a tela aparece, mas sem som nem vibração.
                android.app.NotificationManager nm = ctx.getSystemService(android.app.NotificationManager.class);
                int filtro = nm != null ? nm.getCurrentInterruptionFilter() : android.app.NotificationManager.INTERRUPTION_FILTER_ALL;
                if (filtro == android.app.NotificationManager.INTERRUPTION_FILTER_NONE || filtro == android.app.NotificationManager.INTERRUPTION_FILTER_ALARMS) modo = android.media.AudioManager.RINGER_MODE_SILENT;
                if (modo == android.media.AudioManager.RINGER_MODE_NORMAL) {
                    toque = android.media.RingtoneManager.getRingtone(ctx, Toque.som(ctx));
                    if (toque != null) {
                        toque.setAudioAttributes(new android.media.AudioAttributes.Builder()
                            .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                        if (Build.VERSION.SDK_INT >= 28) toque.setLooping(true);
                        toque.play();
                    }
                }
                if (vibrar && modo != android.media.AudioManager.RINGER_MODE_SILENT) {
                    vib = ctx.getSystemService(android.os.Vibrator.class);
                    long[] ritmo = { 0, 800, 1000 };
                    if (vib != null && vib.hasVibrator()) {
                        if (Build.VERSION.SDK_INT >= 26) vib.vibrate(android.os.VibrationEffect.createWaveform(ritmo, 0));
                        else vib.vibrate(ritmo, 0);
                    }
                }
            } catch (Exception ignored) {}
        }
    }
    static synchronized void pararToque() {
        LIMITE.removeCallbacks(PARAR);
        Toque.daNotificacao = false;
        try { if (toque != null) toque.stop(); } catch (Exception ignored) {}
        try { if (vib != null) vib.cancel(); } catch (Exception ignored) {}
        toque = null; vib = null;
    }

    @Override
    protected void handleOnDestroy() { pararToque(); if (instancia == this) instancia = null; }

    @PluginMethod
    public void estado(PluginCall call) {
        JSObject r = new JSObject();
        r.put("nativo", 2);
        boolean telaCheia = true;
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = getContext().getSystemService(NotificationManager.class);
            telaCheia = nm != null && nm.canUseFullScreenIntent();
        }
        r.put("telaCheia", telaCheia);
        r.put("naoPerturbe", Toque.naoPerturbe(getContext())); // lua ligada: a ligação não toca
        r.put("permitidas", androidx.core.app.NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        r.put("ajustes", true); // este app tem o ajusteNotif e o texto
        call.resolve(r);
    }

    /** "Mostrar o texto na notificação" das Configurações do Mensagens ({mostrar}). */
    @PluginMethod
    public void texto(PluginCall call) {
        Notificador.mostrarTexto(getContext(), !Boolean.FALSE.equals(call.getBoolean("mostrar", true)));
        call.resolve();
    }

    /** Ajustes do Android: as notificações do app ou só o som/vibração de um canal ({canal: "mensagens"|"ligacoes"}). */
    @PluginMethod
    public void ajusteNotif(PluginCall call) {
        String c = call.getString("canal", "");
        String canal = "mensagens".equals(c) ? Notificador.CANAL_MSG : "ligacoes".equals(c) ? Notificador.canalLigacao(getContext()) : null;
        Notificador.criarCanais(getContext()); // o canal precisa existir para o ajuste abrir nele
        Intent i = new Intent(canal == null ? Settings.ACTION_APP_NOTIFICATION_SETTINGS : Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (canal != null) i.putExtra(Settings.EXTRA_CHANNEL_ID, canal);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject("ajuste", e); }
    }

    /** Android 14+: abre o ajuste "Notificações em tela cheia" do app (para a ligação aparecer com a tela bloqueada). */
    @PluginMethod
    public void ajusteTelaCheia(PluginCall call) {
        try {
            Intent i = Build.VERSION.SDK_INT >= 34
                ? new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getContext().getPackageName()))
                : new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception ignored) {}
        call.resolve();
    }
}
