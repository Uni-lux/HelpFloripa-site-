package br.com.helpfloripa.app;

import android.content.ComponentName;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.telecom.PhoneAccountHandle;
import android.telecom.TelecomManager;
import java.util.Collections;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * O que este celular sabe das ligações, num lugar só (23/12/2026): a que acabou não toca de novo e a que a pessoa silenciou não
 * volta a tocar. Quem toca é o TocandoServico; quem conversa é a LigacaoNativa.
 *
 * As ligações NÃO entram mais no "sistema de telefone" do Android (Telecom, de 22 a 23/12/2026). Entrando, o Android avisa todos
 * os apps que o telefone está tocando, com número privado, e apps de despertador/identificador com propaganda abriam a tela
 * deles por cima da nossa. Não voltar a usar.
 */
final class Chamadas {
    private Chamadas() {}
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static final long LEMBRA_MS = 120000;
    private static final Set<String> acabadas = Collections.newSetFromMap(new ConcurrentHashMap<>());
    private static final Set<String> silenciadas = Collections.newSetFromMap(new ConcurrentHashMap<>());
    private static final Set<String> naPagina = Collections.newSetFromMap(new ConcurrentHashMap<>());

    private static void lembrar(Set<String> s, String id) {
        if (id != null && !id.isEmpty() && s.add(id)) H.postDelayed(() -> s.remove(id), LEMBRA_MS);
    }
    static boolean acabou(String id) { return id != null && acabadas.contains(id); }
    static boolean silenciada(String id) { return id != null && silenciadas.contains(id); }
    static void silenciar(String id) { lembrar(silenciadas, id); }
    /** A página já recebeu esta ligação e está mostrando (celular sem a ligação do app). */
    static void paginaCuida(String id) { lembrar(naPagina, id); }

    /** Atendida, recusada ou acabada neste celular: para de tocar, e um aviso atrasado dela não toca mais. */
    static void resolvida(Context c, String id) {
        if (id == null || id.isEmpty()) return;
        lembrar(acabadas, id);
        TocandoServico.parar(c, id);
    }
    /** O aviso de fim chegou (desistiram, outro aparelho atendeu). Não vale para a ligação que está em andamento aqui. */
    static void acabouLa(Context c, String id) {
        LigacaoNativa l = LigacaoNativa.atual();
        if (l != null && !l.terminou() && l.id.equals(id)) return;
        resolvida(c, id);
        ChamadaActivity.fechar(id);
    }

    /**
     * Celular em que quem atende é a página (sem a ligação do app) e ela está na frente: a página toca. Sem sinal dela em 4 s
     * (carregando, travada, sem conexão), toca pelo app.
     */
    static void conferirPagina(Context ctx, Map<String, String> d) {
        final Context c = ctx.getApplicationContext();
        final String id = Notificador.valor(d.get("chamada"), "");
        H.postDelayed(() -> {
            if (id.isEmpty() || naPagina.contains(id) || LigacaoServico.ligado()) return;
            TocandoServico.tocar(c, d);
        }, 4000);
    }

    /** Apaga a "conta de telefone" que a versão anterior deixou no Android. */
    static void sairDoSistema(Context ctx) {
        try {
            TelecomManager t = ctx.getSystemService(TelecomManager.class);
            if (t != null) t.unregisterPhoneAccount(new PhoneAccountHandle(new ComponentName(ctx.getPackageName(), ctx.getPackageName() + ".ConexaoServico"), "help-floripa"));
        } catch (Exception ignored) {}
    }
}
