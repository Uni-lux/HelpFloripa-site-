package br.com.helpfloripa.app;
/** O serviço do app de verdade (LocalVivoServico) no simulador Robolectric, contra o emulador do Firebase com as regras. Rodar: ./android/rodar.sh */
import static org.junit.Assert.*;
import android.app.*; import android.content.*; import android.location.*; import android.os.Looper;
import com.google.android.gms.tasks.*; import com.google.firebase.*; import com.google.firebase.auth.*; import com.google.firebase.firestore.*;
import java.net.*; import java.util.*; import java.util.function.*;
import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.android.controller.ServiceController; import org.robolectric.annotation.*; import org.robolectric.shadows.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, application = Application.class)
public class EsperaServicoTest {
  static <T> T ext(Object o) { return org.robolectric.shadow.api.Shadow.extract(o); }
  static final String BASE = "http://127.0.0.1:8085/v1/projects/demo-hf/databases/(default)/documents/";
  static String rest(String m, String cam, String corpo) throws Exception {
    if (m.equals("PATCH")) { String[] q = cam.split("\\?updateMask.fieldPaths="); String nome = "projects/demo-hf/databases/(default)/documents/" + q[0];
      corpo = "{\"writes\":[{\"update\":{\"name\":\"" + nome + "\"," + corpo.substring(1) + (q.length > 1 ? ",\"updateMask\":{\"fieldPaths\":[\"" + q[1] + "\"]}" : "") + "}]}"; cam = ":commit"; m = "POST"; }
    HttpURLConnection c = (HttpURLConnection) new URL(cam.equals(":commit") ? BASE.substring(0, BASE.length() - 1) + cam : BASE + cam).openConnection(Proxy.NO_PROXY); c.setRequestMethod(m);
    c.setRequestProperty("Authorization", "Bearer owner"); c.setRequestProperty("Content-Type", "application/json"); if (corpo != null) { c.setDoOutput(true); c.getOutputStream().write(corpo.getBytes("UTF-8")); }
    int r = c.getResponseCode(); java.io.InputStream i = r < 400 ? c.getInputStream() : c.getErrorStream(); Scanner s = new Scanner(i, "UTF-8").useDelimiter("\\A"); return r + " " + (s.hasNext() ? s.next() : "");
  }
  static boolean ate(BooleanSupplier b, int seg) throws Exception { long t = System.currentTimeMillis(); while (System.currentTimeMillis() - t < seg * 1000L) { ShadowLooper.shadowMainLooper().idle(); if (b.getAsBoolean()) return true; Thread.sleep(50); } return false; }
  static boolean online(String uid) { try { return rest("GET", "entregadores_online/" + uid, null).startsWith("200"); } catch (Exception e) { return false; } }
  static String iso(long m) { return java.time.Instant.ofEpochMilli(m).toString(); }
  static void pedido(String id, String cli, String para, double lat, String veic, long quando) throws Exception {
    String g = EsperaCorridas.geohash(lat, -48.55, 4), l = "{\"mapValue\":{\"fields\":{\"lat\":{\"doubleValue\":" + lat + "},\"lng\":{\"doubleValue\":-48.55},\"nome\":{\"stringValue\":\"Região de Centro\"}}}}";
    String r = rest("PATCH", "corridas/" + id, "{\"fields\":{\"clienteId\":{\"stringValue\":\"" + cli + "\"},\"paraId\":{\"stringValue\":\"" + para + "\"},\"status\":{\"stringValue\":\"procurando\"},\"veiculo\":{\"stringValue\":\"" + veic + "\"},\"servico\":{\"stringValue\":\"corrida\"},\"geo4\":{\"stringValue\":\"" + g + "\"},\"raioKm\":{\"integerValue\":\"5\"},\"valor\":{\"integerValue\":\"20\"},\"criadoEm\":{\"timestampValue\":\"" + iso(quando) + "\"},\"origem\":" + l + ",\"destino\":" + l + "}}");
    if (!r.startsWith("200")) throw new Exception(r);
  }
  static void status(String id, String s) throws Exception { rest("PATCH", "corridas/" + id + "?updateMask.fieldPaths=status", "{\"fields\":{\"status\":{\"stringValue\":\"" + s + "\"}}}"); }
  static void diz(boolean c, String t) { System.out.println((c ? "  OK " : "  XX ") + t); if (!c) falhas++; } static int falhas = 0;
  @Test public void espera() throws Exception {
    Application app = RuntimeEnvironment.getApplication(); ShadowApplication sa = ext(app);
    sa.grantPermissions("android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION", "android.permission.POST_NOTIFICATIONS");
    if (FirebaseApp.getApps(app).isEmpty()) FirebaseApp.initializeApp(app, new FirebaseOptions.Builder().setApiKey("demo").setApplicationId("1:1:android:1").setProjectId("demo-hf").build());
    FirebaseFirestore fs = FirebaseFirestore.getInstance(); fs.useEmulator("127.0.0.1", 8085); fs.setFirestoreSettings(new FirebaseFirestoreSettings.Builder(fs.getFirestoreSettings()).setLocalCacheSettings(MemoryCacheSettings.newBuilder().build()).build());
    FirebaseAuth au = FirebaseAuth.getInstance(); au.useEmulator("127.0.0.1", 9099); Task<AuthResult> t = au.signInWithEmailAndPassword("edu@teste.com", "teste123"); ate(t::isComplete, 30); if (!t.isSuccessful()) throw t.getException();
    String uid = au.getUid(); rest("DELETE", "entregadores_online/" + uid, null);
    String ent = "{\"fields\":{\"uid\":{\"stringValue\":\"" + uid + "\"},\"status\":{\"stringValue\":\"ativo\"},\"veiculo\":{\"stringValue\":\"carro\"}}}"; rest("PATCH", "entregadores/" + uid, ent);
    LocationManager lm = app.getSystemService(LocationManager.class); ShadowLocationManager slm = ext(lm); slm.setProviderEnabled("gps", true);
    NotificationManager nm = app.getSystemService(NotificationManager.class); ShadowNotificationManager sn = ext(nm);
    Function<String, Notification> av = id -> sn.getNotification("ped_" + id, 7340);
    List<String> sv = Arrays.asList("corrida", "entrega"); long agora = System.currentTimeMillis(); String x = "z" + agora;
    pedido(x + "antigopedido", "cli", "", -27.595, "carro", agora - 50 * 60000); pedido(x + "motopedido1", "cli", "", -27.595, "moto", agora); pedido(x + "longepedido", "cli", "", -27.75, "carro", agora); pedido(x + "meupedido01", uid, "", -27.595, "carro", agora);
    diz(!LocalVivoServico.esperar(app, "outro", agora + 9999999, "carro", sv), "conta diferente da do app: recusa");
    diz(LocalVivoServico.esperar(app, uid, agora + 9999999, "carro", sv), "começou"); LocalVivoServico.paginaAVista(false);
    ServiceController<LocalVivoServico> sc = Robolectric.buildService(LocalVivoServico.class, new Intent(app, LocalVivoServico.class)).create().startCommand(0, 1);
    diz("Você está online".equals(String.valueOf(((ShadowService) ext(sc.get())).getLastForegroundNotification().extras.getCharSequence("android.title"))), "notificação fixa: Você está online");
    BiConsumer<Double, Float> gps = (la, pr) -> { Location l = new Location("gps"); l.setLatitude(la); l.setLongitude(-48.55); l.setAccuracy(pr); l.setTime(System.currentTimeMillis()); l.setElapsedRealtimeNanos(android.os.SystemClock.elapsedRealtimeNanos()); slm.simulateLocation(l); ShadowLooper.shadowMainLooper().idle(); };
    gps.accept(-27.595, 8f); diz(ate(() -> online(uid), 15), "presença aceita pelas regras"); String pr = rest("GET", "entregadores_online/" + uid, null); diz(pr.contains("-27.595") && pr.contains("\"carro\"") && pr.replaceAll("\\s", "").contains("\"ocupado\":{\"booleanValue\":false}"), "com veículo, posição arredondada e livre");
    pedido(x + "bompedido01", "cli", "", -27.60, "carro", System.currentTimeMillis()); diz(ate(() -> av.apply(x + "bompedido01") != null, 15), "pedido novo perto: avisa");
    Notification n = av.apply(x + "bompedido01"); if (n != null) { System.out.println("     " + n.extras.getCharSequence("android.title") + " | " + n.extras.getCharSequence("android.text") + " | canal " + n.getChannelId()); diz(nm.getNotificationChannel(n.getChannelId()).getImportance() == NotificationManager.IMPORTANCE_HIGH, "canal com som");
      String u = ((ShadowPendingIntent) ext(n.contentIntent)).getSavedIntent().getStringExtra(MainActivity.EXTRA_URL); diz(("entregador.html?pedido=" + x + "bompedido01").equals(u), "o toque abre o pedido"); }
    diz(av.apply(x + "antigopedido") == null && av.apply(x + "motopedido1") == null && av.apply(x + "longepedido") == null && av.apply(x + "meupedido01") == null, "vencido, de moto, longe e o meu: não avisa");
    status(x + "bompedido01", "aceita"); diz(ate(() -> av.apply(x + "bompedido01") == null, 15), "outra pessoa aceitou: o aviso some");
    pedido(x + "diretoped01", "cli", uid, -27.75, "carro", System.currentTimeMillis()); diz(ate(() -> av.apply(x + "diretoped01") != null, 15), "chamado direto avisa mesmo longe"); 
    MainActivity.naFrente = true; LocalVivoServico.paginaAVista(true); diz(ate(() -> av.apply(x + "diretoped01") == null, 5), "abriu a página: limpa os avisos"); pedido(x + "natelaped01", "cli", "", -27.595, "carro", System.currentTimeMillis()); diz(!ate(() -> av.apply(x + "natelaped01") != null, 3), "com a página na tela, quem avisa é ela"); MainActivity.naFrente = false; LocalVivoServico.paginaAVista(false);
    String cor = x + "levandoped1"; rest("PATCH", "corridas/" + cor, "{\"fields\":{\"clienteId\":{\"stringValue\":\"cli\"},\"entregadorId\":{\"stringValue\":\"" + uid + "\"},\"status\":{\"stringValue\":\"aceita\"}}}");
    diz(LocalVivoServico.iniciarCorrida(app, cor, agora + 9999999, uid), "aceitou: começa a corrida"); sc.startCommand(0, 2);
    diz(ate(() -> { try { return rest("GET", "entregadores_online/" + uid, null).replaceAll("\\s", "").contains("\"ocupado\":{\"booleanValue\":true}"); } catch (Exception e) { return false; } }, 15), "presença passa a ocupado"); diz(ate(() -> { try { return rest("GET", "corridas/" + cor, null).contains("\"pos\""); } catch (Exception e) { return false; } }, 10), "e a posição vai para o pedido");
    pedido(x + "duranteped1", "cli", "", -27.595, "carro", System.currentTimeMillis()); diz(!ate(() -> av.apply(x + "duranteped1") != null, 3), "levando: não toca outro pedido");
    status(cor, "concluida"); LocalVivoServico.tirarCorrida(cor); diz(ate(() -> av.apply(x + "duranteped1") != null, 10) && LocalVivoServico.naEspera(), "acabou: volta a esperar e avisa o que está aberto");
    LocalVivoServico.pararEspera(); LocalVivoServico.esperar(app, uid, agora + 8888888, "carro", sv); sc.startCommand(0, 3); ate(() -> false, 2); diz(LocalVivoServico.naEspera() && online(uid), "desligou e ligou depressa: continua online");
    sc.withIntent(new Intent(app, LocalVivoServico.class).setAction("hf.local.OFFLINE")).startCommand(0, 4); diz(ate(() -> !online(uid), 15) && !LocalVivoServico.naEspera() && "pessoa".equals(LocalVivoServico.fimDaEspera()) && av.apply(x + "duranteped1") == null, "Ficar offline na notificação: sai da lista e limpa os avisos");
    ate(() -> false, 1);
    LocalVivoServico.esperar(app, uid, System.currentTimeMillis() + 9999999, "carro", sv); sc.withIntent(new Intent(app, LocalVivoServico.class)).startCommand(0, 5); gps.accept(-27.5951, 8f); diz(ate(() -> online(uid), 15), "online de novo");
    rest("PATCH", "entregadores/" + uid, ent.replace("ativo", "suspenso")); LocalVivoServico.esperar(app, uid, System.currentTimeMillis() + 9999998, "carro", sv); sc.startCommand(0, 6); gps.accept(-27.5952, 8f); diz(ate(() -> !LocalVivoServico.naEspera(), 15) && "recusado".equals(LocalVivoServico.fimDaEspera()) && sn.getNotification("fim_espera", 7340) != null, "cadastro suspenso: a espera acaba e avisa");
    rest("PATCH", "entregadores/" + uid, ent); LocalVivoServico.esperar(app, uid, System.currentTimeMillis() + 1500, "carro", sv); sc.startCommand(0, 7); Thread.sleep(1600); ShadowLooper.shadowMainLooper().idleFor(java.time.Duration.ofSeconds(16)); diz(!LocalVivoServico.naEspera() && "tempo".equals(LocalVivoServico.fimDaEspera()), "passou do tempo: fica offline");
    rest("DELETE", "entregadores/" + uid, null); assertEquals(0, falhas);
  }
}
