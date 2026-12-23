package br.com.helpfloripa.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.Person;
import androidx.core.app.RemoteInput;
import androidx.core.graphics.drawable.IconCompat;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Notificações do app no modelo dos apps grandes, com o estilo do Help Floripa (20/12/2026, pedido do dono):
 * - Mensagem: foto de quem mandou, conversa em bolhas (MessagingStyle, as últimas mensagens juntas), Responder (escreve
 *   na própria notificação), Curtir (reage com ❤️) e Marcar como lida. Som de mensagem do celular, canal próprio.
 * - Ligação: toca com o toque de chamada do celular, em tela cheia com a tela bloqueada (CallStyle), Atender e Recusar.
 *   Some quando a ligação para (chamada_fim) e vira "Chamada perdida" com Retornar.
 * - Outros avisos (seguidor, estrelas, suporte...): foto de quem fez e o texto; tocar abre a página.
 * O servidor (functions/push.js corpoAndroidNativo) manda só "data" com prioridade alta; os botões mandam a ação para a
 * função notifAcao com a assinatura que veio junto (AcaoNotif.java).
 */
public final class Notificador {
    static final String SITE = "https://helpfloripa.com.br/";
    static final String CANAL_MSG = "hf_mensagens", CANAL_LIG = "hf_ligacoes", CANAL_LIG_HF = "hf_ligacoes_hf", CANAL_GERAL = "hf_avisos",
        CANAL_TELA = "hf_ligacao_tela";
    static final String GRUPO_MSG = "hf_conversas";
    static final int CIANO = 0xFF00ADEE;
    private static final String PREFS = "hf_notif";

    private Notificador() {}

    /**
     * Canal das ligações. O som de um canal não muda depois de criado: onde o toque do celular não toca de verdade (Toque.java)
     * vale um canal com o toque do Help Floripa. Se a pessoa já escolheu um som neste canal, fica o dela.
     */
    static String canalLigacao(Context ctx) {
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            NotificationChannel c = nm.getNotificationChannel(CANAL_LIG);
            if (c != null && !RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE).equals(c.getSound())) return CANAL_LIG;
        } catch (Exception ignored) {}
        return Toque.doCelular(ctx) != null ? CANAL_LIG : CANAL_LIG_HF;
    }
    static void criarCanais(Context ctx) {
        if (pastaFotos == null) pastaFotos = new java.io.File(ctx.getCacheDir(), "fotos-notif");
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel msg = new NotificationChannel(CANAL_MSG, "Mensagens", NotificationManager.IMPORTANCE_HIGH);
        msg.setDescription("Conversas no Mensagens do Help Floripa");
        msg.enableVibration(true);
        msg.setVibrationPattern(new long[]{0, 180, 120, 180});
        msg.enableLights(true);
        msg.setLightColor(CIANO);
        msg.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_COMMUNICATION_INSTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        String idLig = canalLigacao(ctx);
        NotificationChannel lig = new NotificationChannel(idLig, "Ligações", NotificationManager.IMPORTANCE_HIGH);
        lig.setDescription("Ligação de voz e vídeo tocando");
        lig.enableVibration(true);
        lig.setVibrationPattern(new long[]{0, 900, 600, 900, 600, 900});
        lig.setSound(CANAL_LIG_HF.equals(idLig) ? Toque.nosso(ctx) : RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        lig.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        lig.setBypassDnd(false);
        lig.setDescription("Som e vibração das ligações chegando");
        // A ligação na tela (TocandoServico): sem som próprio, porque o toque é do serviço (o som e a vibração são os do canal acima).
        NotificationChannel tela = new NotificationChannel(CANAL_TELA, "Ligação na tela", NotificationManager.IMPORTANCE_HIGH);
        tela.setDescription("Mostra quem está ligando, com Atender e Recusar. Desligado, a ligação não aparece.");
        tela.setSound(null, null); tela.enableVibration(false);
        tela.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel geral = new NotificationChannel(CANAL_GERAL, "Avisos", NotificationManager.IMPORTANCE_DEFAULT);
        geral.setDescription("Seguidores, publicações, social, suporte e avisos da equipe");
        nm.createNotificationChannel(msg);
        nm.createNotificationChannel(lig);
        nm.createNotificationChannel(tela);
        nm.deleteNotificationChannel(CANAL_LIG_HF.equals(idLig) ? CANAL_LIG : CANAL_LIG_HF); // só um "Ligações" nos ajustes
        nm.createNotificationChannel(geral);
    }

    // ---------- foto ----------
    /** Foto redonda de quem mandou (só do Storage do site); sem foto, as iniciais num círculo em degradê ciano. */
    // Fotos já baixadas (memória + pasta do cache do app): a notificação não espera a internet de novo.
    private static final android.util.LruCache<String, Bitmap> memFotos = new android.util.LruCache<>(40);
    static volatile java.io.File pastaFotos;
    private static java.io.File arqFoto(String url) {
        if (pastaFotos == null) return null;
        return new java.io.File(pastaFotos, chaveFoto(url) + ".png"); // (pelo hashCode, dois endereços podiam trocar de foto)
    }
    /** Qual foto está na mão: "" enquanto só há as iniciais (quando ela baixar, o atalho da conversa é refeito). */
    static String marcaFoto(Map<String, String> d) { return fotoGuardada(d.get("foto")) == null ? "" : chaveFoto(d.get("foto")); }
    /** Só o que já está guardado (sem internet); null se ainda não foi baixada. */
    private static String chaveFoto(String url) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(url.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder();
            for (int i = 0; i < 16; i++) b.append(String.format("%02x", h[i]));
            return b.toString();
        } catch (Exception e) { return Integer.toHexString(url.hashCode()) + "_" + url.length(); }
    }
    static Bitmap fotoGuardada(String url) {
        if (url == null || url.isEmpty()) return null;
        Bitmap b = memFotos.get(url);
        if (b != null) return b;
        java.io.File f = arqFoto(url);
        if (f != null && f.exists()) { b = BitmapFactory.decodeFile(f.getPath()); if (b != null) memFotos.put(url, b); }
        return b;
    }
    static Bitmap foto(String url, String nome) {
        Bitmap g = fotoGuardada(url);
        if (g != null) return g;
        Bitmap b = null;
        if (url != null && url.startsWith("https://firebasestorage.googleapis.com/")) {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(4000);
                c.setReadTimeout(4000);
                try (InputStream in = c.getInputStream(); java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream()) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) > 0 && o.size() <= 6 * 1024 * 1024) o.write(buf, 0, n);
                    if (o.size() <= 6 * 1024 * 1024) b = decodificar(o.toByteArray());
                }
            } catch (Exception | OutOfMemoryError ignored) {
            } finally { if (c != null) c.disconnect(); }
        }
        if (b == null) return iniciais(nome);
        Bitmap r = redonda(b);
        memFotos.put(url, r);
        try {
            java.io.File f = arqFoto(url);
            if (f != null) { f.getParentFile().mkdirs(); try (java.io.FileOutputStream o = new java.io.FileOutputStream(f)) { r.compress(Bitmap.CompressFormat.PNG, 100, o); } }
        } catch (Exception ignored) {}
        return r;
    }

    /**
     * Foto de perfil já reduzida para o tamanho usado (256). Olha as medidas ANTES de abrir: uma foto enorme de propósito
     * (leve no arquivo, gigante na memória) fechava o app de quem recebia a mensagem ou a ligação.
     */
    private static Bitmap decodificar(byte[] dados) {
        BitmapFactory.Options m = new BitmapFactory.Options();
        m.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(dados, 0, dados.length, m);
        int passo = reducao(m.outWidth, m.outHeight);
        if (passo == 0) return null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inSampleSize = passo;
        return BitmapFactory.decodeByteArray(dados, 0, dados.length, o);
    }
    /** Quanto reduzir ao abrir (1, 2, 4...); 0 = não abre (sem medida ou grande demais). */
    static int reducao(int larg, int alt) {
        if (larg <= 0 || alt <= 0 || (long) larg * alt > 60_000_000L) return 0;
        int passo = 1;
        while (Math.min(larg, alt) / (passo * 2) >= 256) passo *= 2;
        return passo;
    }

    static Bitmap redonda(Bitmap src) {
        int t = Math.min(src.getWidth(), src.getHeight());
        int lado = Math.min(t, 256);
        Bitmap out = Bitmap.createBitmap(lado, lado, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        Bitmap q = Bitmap.createBitmap(src, (src.getWidth() - t) / 2, (src.getHeight() - t) / 2, t, t);
        q = Bitmap.createScaledBitmap(q, lado, lado, true);
        p.setShader(new BitmapShader(q, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
        c.drawCircle(lado / 2f, lado / 2f, lado / 2f, p);
        return out;
    }

    static Bitmap iniciais(String nome) {
        int lado = 192;
        Bitmap out = Bitmap.createBitmap(lado, lado, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        Paint fundo = new Paint(Paint.ANTI_ALIAS_FLAG);
        fundo.setShader(new LinearGradient(0, 0, lado, lado, 0xFF00ADEE, 0xFF0B4F7A, Shader.TileMode.CLAMP));
        c.drawCircle(lado / 2f, lado / 2f, lado / 2f, fundo);
        Paint txt = new Paint(Paint.ANTI_ALIAS_FLAG);
        txt.setColor(Color.WHITE);
        txt.setTextSize(lado * 0.38f);
        txt.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        txt.setTextAlign(Paint.Align.CENTER);
        String ini = siglas(nome);
        Paint.FontMetrics fm = txt.getFontMetrics();
        c.drawText(ini, lado / 2f, lado / 2f - (fm.ascent + fm.descent) / 2f, txt);
        return out;
    }

    static String siglas(String nome) {
        if (nome == null) return "HF";
        String[] p = nome.trim().split("\\s+");
        StringBuilder s = new StringBuilder();
        for (String x : p) {
            if (x.isEmpty() || x.length() <= 2 && p.length > 2) continue;
            s.appendCodePoint(Character.toUpperCase(x.codePointAt(0)));
            if (s.length() >= 2) break;
        }
        return s.length() == 0 ? "HF" : s.toString();
    }

    // ---------- abrir o app ----------
    static PendingIntent abrir(Context ctx, String url, int codigo, String chamada) {
        Intent i = MainActivity.abrirPagina(ctx, url);
        i.setAction("hf.ABRIR." + codigo);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (chamada != null) i.putExtra(MainActivity.EXTRA_CHAMADA, chamada);
        return PendingIntent.getActivity(ctx, codigo, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent acao(Context ctx, String acao, Map<String, String> d, int codigo, boolean mutavel) {
        Intent i = new Intent(ctx, AcaoNotif.class);
        i.setAction("hf.acao." + acao + "." + codigo);
        i.putExtra("acao", acao);
        for (String k : new String[]{"u", "conversa", "msg", "chamada", "tk", "acaoUrl", "titulo", "tag", "foto", "url", "modo", "de", "nome"}) {
            String v = d.get(k);
            if (v != null) i.putExtra(k, v);
        }
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (mutavel && Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : PendingIntent.FLAG_IMMUTABLE);
        return PendingIntent.getBroadcast(ctx, codigo, i, f);
    }

    static int id(String tag) { return tag == null ? 1 : (tag.hashCode() & 0x7fffffff); }

    // ---------- histórico curto de cada conversa (para as bolhas) ----------
    static JSONArray historico(Context ctx, String conv) {
        try { return new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("c_" + conv, "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }
    static void guardarHistorico(Context ctx, String conv, JSONArray h) {
        JSONArray cortado = new JSONArray();
        for (int i = Math.max(0, h.length() - 7); i < h.length(); i++) cortado.put(h.opt(i));
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("c_" + conv, cortado.toString()).apply();
    }
    static void esquecer(Context ctx, String conv) {
        if (conv == null) return;
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("c_" + conv).apply();
    }

    // ---------- mensagem ----------
    static void mensagem(Context ctx, Map<String, String> d) {
        criarCanais(ctx);
        String conv = d.get("conversa"), nome = valor(d.get("titulo"), "Help Floripa"), texto = valor(d.get("texto"), "Nova mensagem");
        if (!ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("mostrar_texto", true)) texto = "Nova mensagem";
        // Aparece NA HORA com a foto guardada ou as iniciais; a foto nova entra depois, sem tocar de novo (como na ligação).
        // Antes esperava a foto baixar (até 8 s numa internet ruim).
        final Bitmap guardada = fotoGuardada(d.get("foto"));
        Bitmap bmp = guardada != null ? guardada : iniciais(nome);
        Person quem = new Person.Builder().setName(nome).setKey(valor(d.get("de"), conv)).setIcon(IconCompat.createWithBitmap(bmp)).build();
        JSONArray h = historico(ctx, conv);
        try { h.put(new JSONObject().put("t", texto).put("w", System.currentTimeMillis()).put("eu", false)); } catch (Exception ignored) {}
        guardarHistorico(ctx, conv, h);
        mostrarConversa(ctx, d, quem, bmp, historico(ctx, conv), false);
        if (guardada != null || d.get("foto") == null || d.get("foto").isEmpty()) return;
        Bitmap nova = foto(d.get("foto"), nome);
        if (fotoGuardada(d.get("foto")) == null || !ativa(ctx, "conv-" + conv)) return; // não baixou, ou a pessoa já abriu/tirou
        Person comFoto = new Person.Builder().setName(nome).setKey(valor(d.get("de"), conv)).setIcon(IconCompat.createWithBitmap(nova)).build();
        mostrarConversa(ctx, d, comFoto, nova, historico(ctx, conv), true);
    }

    /** O app foi aberto: as notificações vistas saem, MENOS a de uma ligação tocando (sem ela não dava mais para atender). */
    static void limparVistas(Context ctx) {
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            for (android.service.notification.StatusBarNotification n : nm.getActiveNotifications()) {
                String t = n.getTag();
                if (t != null && t.startsWith("chamada-") || n.isOngoing()) continue;
                nm.cancel(t, n.getId());
            }
        } catch (Exception ignored) {}
        esquecerConversas(ctx);
    }
    private static void esquecerConversas(Context ctx) {
        android.content.SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        android.content.SharedPreferences.Editor e = sp.edit();
        for (String k : sp.getAll().keySet()) if (k.startsWith("c_")) e.remove(k);
        e.apply();
    }
    /** Saiu da conta: notificações, últimas mensagens e fotos dela não ficam no celular. */
    static void esquecerTudo(Context ctx) {
        try { NotificationManagerCompat.from(ctx).cancelAll(); } catch (Exception ignored) {}
        esquecerConversas(ctx);
        Pessoas.esquecer(ctx);
        memFotos.evictAll();
        EscolhaMidia.limpar(ctx, 0); // fotos tiradas ou escolhidas
        java.io.File[] fs = new java.io.File(ctx.getCacheDir(), "fotos-notif").listFiles();
        if (fs != null) for (java.io.File f : fs) { try { f.delete(); } catch (Exception ignored) {} }
    }

    /** O que a versão com a lista de conversas nativa (tirada em 22/12/2026) deixou no celular: fotos e escolhas. */
    static void esquecerListaAntiga(Context ctx) {
        try {
            ctx.getSharedPreferences("hf_lista_conversas", Context.MODE_PRIVATE).edit().clear().apply();
            java.io.File[] fs = new java.io.File(ctx.getCacheDir(), "fotos-lista").listFiles();
            if (fs != null) for (java.io.File f : fs) f.delete();
        } catch (Exception ignored) {}
    }

    /** Configurações do Mensagens → "Mostrar o texto na notificação" (deste celular). Desligado = "Nova mensagem". */
    static void mostrarTexto(Context ctx, boolean sim) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("mostrar_texto", sim).apply();
    }

    /** Desenha a conversa (também depois de responder: a resposta aparece como "Você", sem tocar de novo). */
    static void mostrarConversa(Context ctx, Map<String, String> d, Person quem, Bitmap bmp, JSONArray h, boolean silenciosa) {
        String conv = d.get("conversa"), tag = "conv-" + conv;
        Person eu = new Person.Builder().setName("Você").setKey("eu").build();
        NotificationCompat.MessagingStyle estilo = new NotificationCompat.MessagingStyle(eu);
        for (int i = 0; i < h.length(); i++) {
            JSONObject m = h.optJSONObject(i);
            if (m == null) continue;
            estilo.addMessage(m.optString("t"), m.optLong("w"), m.optBoolean("eu") ? null : quem);
        }
        int cod = id(tag);
        String url = valor(d.get("url"), "mensagens.html?conversa=" + conv);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CANAL_MSG)
            .setSmallIcon(R.drawable.ic_stat_hf)
            .setColor(CIANO)
            .setLargeIcon(bmp)
            .setStyle(estilo)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .addPerson(quem)
            .setGroup(GRUPO_MSG)
            .setAutoCancel(true)
            .setOnlyAlertOnce(silenciosa)
            .setSilent(silenciosa)
            .setContentIntent(abrir(ctx, url, cod, null));
        if (d.get("tk") != null && d.get("acaoUrl") != null) {
            RemoteInput entrada = new RemoteInput.Builder(AcaoNotif.RESPOSTA).setLabel("Responder a " + primeiro(quem.getName())).build();
            NotificationCompat.Action responder = new NotificationCompat.Action.Builder(R.drawable.ic_stat_hf, "Responder", acao(ctx, "responder", d, cod + 1, true))
                .addRemoteInput(entrada).setAllowGeneratedReplies(true)
                .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_REPLY).setShowsUserInterface(false).build();
            NotificationCompat.Action curtir = new NotificationCompat.Action.Builder(R.drawable.ic_stat_hf, "Curtir ❤️", acao(ctx, "curtir", d, cod + 2, false))
                .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_THUMBS_UP).setShowsUserInterface(false).build();
            NotificationCompat.Action lida = new NotificationCompat.Action.Builder(R.drawable.ic_stat_hf, "Marcar como lida", acao(ctx, "lida", d, cod + 3, false))
                .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_MARK_AS_READ).setShowsUserInterface(false).build();
            b.addAction(responder).addAction(curtir).addAction(lida);
        }
        String badge = d.get("badge");
        if (badge != null) try { b.setNumber(Integer.parseInt(badge)); } catch (Exception ignored) {}
        Pessoas.ligar(ctx, b, conv, quem, bmp, marcaFoto(d));
        mostrar(ctx, tag, b.build());
        resumoDoGrupo(ctx);
    }

    /** Página leve da ligação (ligacao.html): atende sozinha, sem passar pelo Início nem pela lista de mensagens. */
    static String urlAtender(String id, String conv) {
        return "ligacao.html?atender=" + (id == null ? "" : id) + (conv == null || conv.isEmpty() ? "" : "&conversa=" + conv);
    }

    /**
     * Resumo das conversas (o Android junta as notificações de várias conversas embaixo do Help Floripa). Só com DUAS ou
     * mais conversas (20/12/2026, relato do dono): com o resumo e uma conversa só, vários celulares mostram o grupo
     * fechado e o toque ia para o resumo, que abria a lista de mensagens em vez da conversa. Com uma, o resumo sai.
     */
    static void resumoDoGrupo(Context ctx) {
        if (conversasNaTela(ctx) < 2) { NotificationManagerCompat.from(ctx).cancel("hf-resumo", id("hf-resumo")); return; }
        NotificationCompat.Builder r = new NotificationCompat.Builder(ctx, CANAL_MSG)
            .setSmallIcon(R.drawable.ic_stat_hf).setColor(CIANO)
            .setContentTitle("Help Floripa").setContentText("Novas mensagens")
            .setGroup(GRUPO_MSG).setGroupSummary(true).setSilent(true).setAutoCancel(true)
            .setContentIntent(abrir(ctx, "mensagens.html", 7, null));
        mostrar(ctx, "hf-resumo", r.build());
    }

    // ---------- ligação ----------
    /** Notificação da ligação chegando (TocandoServico). "canal" com som = quem toca é ela mesma. */
    static Notification montarChamada(Context ctx, Map<String, String> d, String canal, boolean muda) {
        criarCanais(ctx);
        String id = valor(d.get("chamada"), "");
        boolean video = "video".equals(d.get("modo"));
        String nome = nomeDaLigacao(d);
        Bitmap guardada = fotoGuardada(d.get("foto"));
        Bitmap bmp = guardada != null ? guardada : iniciais(nome);
        Person quem = new Person.Builder().setName(nome).setKey(valor(d.get("de"), id)).setIcon(IconCompat.createWithBitmap(bmp)).setImportant(true).build();
        int cod = id("chamada-" + id);
        // Atender pela notificação passa pela tela de ligação (ChamadaActivity com "atenderJa"), que atende na hora.
        Map<String, String> dj = new HashMap<>(d); dj.put("atenderJa", "1");
        Intent ij = ChamadaActivity.intent(ctx, dj); ij.setAction("hf.ATENDERJA." + id);
        PendingIntent atender = PendingIntent.getActivity(ctx, cod + 1, ij, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent tela = PendingIntent.getActivity(ctx, cod + 2, ChamadaActivity.intent(ctx, d), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent recusar = acao(ctx, "recusar", d, cod + 3, false);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, canal)
            .setSmallIcon(video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender)
            .setColor(CIANO)
            .setLargeIcon(bmp)
            .setContentTitle(nome)
            .setContentText(video ? "Chamada de vídeo · Help Floripa" : "Chamada de voz · Help Floripa")
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true).setAutoCancel(false)
            .setContentIntent(tela)
            .addPerson(quem)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            // A tela cheia fica sempre ligada (o Android exige para este estilo); silenciada, não abre de novo por ser a mesma.
            .setFullScreenIntent(tela, true)
            .setStyle(NotificationCompat.CallStyle.forIncomingCall(quem, recusar, atender).setIsVideo(video));
        if ("1".equals(d.get("_atualizar")) || muda) b.setOnlyAlertOnce(true); // só trocou a foto ou calou: não toca de novo
        if (muda) b.setSilent(true);
        Notification n = b.build();
        if (!muda && !CANAL_TELA.equals(canal)) n.flags |= Notification.FLAG_INSISTENT; // o toque do canal repete
        return n;
    }
    /** Reserva: o Android não deixou o serviço começar. A notificação toca pelo canal, com prazo. */
    static void chamadaSemServico(Context ctx, Map<String, String> d) {
        if (d == null) return;
        String id = d.get("chamada");
        if (Chamadas.acabou(id)) return;
        mostrar(ctx, "chamada-" + id, montarChamada(ctx, d, canalLigacao(ctx), Chamadas.silenciada(id)));
        Toque.acenderTela(ctx);
        Toque.garantir(ctx, id);
    }
    static void cancelar(Context ctx, String tag) { try { NotificationManagerCompat.from(ctx).cancel(tag, id(tag)); } catch (Exception ignored) {} }

    /** A notificação com esta marca ainda está na tela. */
    static boolean ativa(Context ctx, String tag) {
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            for (android.service.notification.StatusBarNotification n : nm.getActiveNotifications()) if (tag.equals(n.getTag())) return true;
        } catch (Exception ignored) {}
        return false;
    }

    static void chamadaPerdida(Context ctx, Map<String, String> d) {
        criarCanais(ctx);
        Chamadas.acabouLa(ctx, d.get("chamada"));
        String id = d.get("chamada"), conv = d.get("conversa");
        boolean video = "video".equals(d.get("modo"));
        String nome = nomeDaLigacao(d);
        // Uma por pessoa, com a conta: três ligações seguidas viravam três notificações iguais.
        String tag = "perdida-" + valor(d.get("de"), id);
        int cod = id(tag), quantas = 1;
        try {
            for (android.service.notification.StatusBarNotification n : ctx.getSystemService(NotificationManager.class).getActiveNotifications())
                if (tag.equals(n.getTag())) quantas = n.getNotification().extras.getInt("hf_quantas", 1) + 1;
        } catch (Exception ignored) {}
        Bitmap bmp = foto(d.get("foto"), nome);
        String url = "mensagens.html?conversa=" + (conv == null ? "" : conv);
        android.os.Bundle ex = new android.os.Bundle(); ex.putInt("hf_quantas", quantas);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CANAL_MSG)
            .setSmallIcon(R.drawable.ic_lig_perdida).setColor(0xFFE5484D).setLargeIcon(bmp)
            .setContentTitle(nome)
            .setContentText(quantas > 1 ? quantas + " chamadas perdidas" : video ? "Chamada de vídeo perdida" : "Chamada de voz perdida")
            .setCategory(NotificationCompat.CATEGORY_MISSED_CALL)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setNumber(quantas)
            .addExtras(ex)
            .setContentIntent(abrir(ctx, url, cod, null))
            .addAction(video ? R.drawable.ic_lig_video : R.drawable.ic_lig_atender, "Ligar de volta", RetornoActivity.botao(ctx, d, tag, cod + 1))
            .addAction(R.drawable.ic_lig_mensagem, "Mensagem", abrir(ctx, url, cod + 2, null));
        // Não tocou por causa da lua: diz o motivo e leva ao ajuste em que as ligações passam a tocar mesmo com ela ligada.
        if (Toque.caladoPelaLua(ctx)) {
            b.setContentText((quantas > 1 ? quantas + " chamadas perdidas" : "Chamada perdida") + " · não tocou: “Não perturbe” ligado");
            android.content.Intent aj = new android.content.Intent(android.provider.Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, ctx.getPackageName()).putExtra(android.provider.Settings.EXTRA_CHANNEL_ID, canalLigacao(ctx))
                .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            b.addAction(R.drawable.ic_lig_alto, "Deixar tocar", PendingIntent.getActivity(ctx, cod + 3, aj, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        mostrar(ctx, tag, b.build());
    }

    // ---------- outros avisos ----------
    static void aviso(Context ctx, Map<String, String> d) {
        criarCanais(ctx);
        boolean reacao = "reacao".equals(d.get("tipo")); // reagiram a uma mensagem minha: canal das mensagens
        String tag = valor(d.get("tag"), "hf-" + System.currentTimeMillis());
        String titulo = valor(d.get("titulo"), "Help Floripa");
        String texto = d.get("texto");
        if (reacao && !ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("mostrar_texto", true)) texto = "Reagiu à sua mensagem";
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, reacao ? CANAL_MSG : CANAL_GERAL)
            .setSmallIcon(R.drawable.ic_stat_hf).setColor(CIANO)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(texto))
            .setAutoCancel(true)
            .setContentIntent(abrir(ctx, d.get("url"), id(tag), null));
        if (d.get("de") != null) {
            Bitmap f = foto(d.get("foto"), titulo);
            b.setLargeIcon(f);
            // Reação: no modelo da conversa (foto da pessoa no lugar do ícone), como a mensagem.
            if (reacao && Pessoas.conversaOk(d.get("conversa"))) {
                String nome = valor(d.get("nome"), titulo);
                Person quem = new Person.Builder().setName(nome).setKey(d.get("de")).setIcon(IconCompat.createWithBitmap(f)).build();
                b.setStyle(new NotificationCompat.MessagingStyle(new Person.Builder().setName("Você").setKey("eu").build())
                    .addMessage(texto, System.currentTimeMillis(), quem)).setCategory(NotificationCompat.CATEGORY_MESSAGE);
                Pessoas.ligar(ctx, b, d.get("conversa"), quem, f, marcaFoto(d));
            }
        }
        mostrar(ctx, tag, b.build());
    }

    static void mostrar(Context ctx, String tag, Notification n) {
        try { NotificationManagerCompat.from(ctx).notify(tag, id(tag), n); } catch (SecurityException ignored) {}
    }

    static void tirar(Context ctx, String tag) {
        if (tag == null) return;
        NotificationManagerCompat.from(ctx).cancel(tag, id(tag));
        if (tag.startsWith("chamada-")) { TocandoServico.parar(ctx, tag.substring(8)); return; }
        if (tag.startsWith("conv-")) { esquecer(ctx, tag.substring(5)); resumoDoGrupo(ctx); }
    }

    /** Quantas conversas têm notificação na tela agora (Android 6+; antes conta como várias, igual era). */
    static int conversasNaTela(Context ctx) {
        if (Build.VERSION.SDK_INT < 23) return 2;
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            int n = 0;
            for (android.service.notification.StatusBarNotification x : nm.getActiveNotifications())
                if (x.getTag() != null && x.getTag().startsWith("conv-")) n++;
            return n;
        } catch (Exception e) { return 2; }
    }

    // ---------- ação para o servidor ----------
    /** Manda a ação para a função notifAcao. Só endereços do próprio projeto. Devolve true se o servidor aceitou. */
    static boolean enviar(String acaoUrl, String acao, String u, String c, String m, String tk, String texto) {
        if (acaoUrl == null || tk == null || u == null || c == null) return false;
        if (!acaoUrl.matches("^https://southamerica-east1-[a-z0-9-]+\\.cloudfunctions\\.net/notifAcao$")
            && !acaoUrl.matches("^http://(127\\.0\\.0\\.1|10\\.0\\.2\\.2):5001/.*")) return false;
        HttpURLConnection con = null;
        try {
            JSONObject j = new JSONObject().put("acao", acao).put("u", u).put("c", c).put("m", m == null ? "" : m).put("tk", tk);
            if (texto != null) j.put("texto", texto);
            con = (HttpURLConnection) new URL(acaoUrl).openConnection();
            con.setConnectTimeout(8000);
            con.setReadTimeout(8000);
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setRequestProperty("content-type", "application/json");
            try (OutputStream o = con.getOutputStream()) { o.write(j.toString().getBytes("UTF-8")); }
            return con.getResponseCode() == 200;
        } catch (Exception e) {
            return false;
        } finally { if (con != null) con.disconnect(); }
    }

    static String nomeDaLigacao(Map<String, String> d) {
        if (d.get("nome") != null && !d.get("nome").isEmpty()) return d.get("nome");
        String t = d.get("texto");
        if (t != null && t.endsWith(" está ligando para você")) return t.substring(0, t.length() - " está ligando para você".length());
        String n = d.get("titulo");
        return n == null || n.startsWith("Chamada") || n.startsWith("Ligação") ? "Help Floripa" : n;
    }

    static String valor(String v, String padrao) { return v == null || v.isEmpty() ? padrao : v; }
    static String primeiro(CharSequence n) { String s = n == null ? "" : n.toString().trim(); int i = s.indexOf(' '); return i > 0 ? s.substring(0, i) : s; }
}
