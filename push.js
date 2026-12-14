// =====================================================
// Notificações com o app fechado (Etapa B): liga/desliga neste aparelho e guarda o token do Firebase Cloud Messaging
// em usuarios/{uid}.pushTokens [{t, em, app}] (até 5 aparelhos; o dono grava a própria conta, sem regra nova).
// As escolhas ficam em usuarios/{uid}.pushPref {ligado, mensagens, chamadas, seguidores, publicacoes, social, avisos}.
// Quem manda são as Cloud Functions (functions/push.js + index.js); o sw.js mostra a notificação e abre a página.
// Sem a chave PUSH_VAPID (servidor.js) não oferece nada. Nos testes: localStorage hf-push-teste = "1" (token de mentira).
// Sem dependências do rede.js: recebe as funções do Firestore (fb) e o usuário (eu).
// APP DO ANDROID (Play Store, app-android/ com Capacitor): o site está dentro do app e usa o plugin PushNotifications
// (não precisa da chave PUSH_VAPID). O token vai com tipo "android" e o servidor manda no formato do Android
// (functions/push.js corpoAndroid); tocar na notificação abre a página (ligarToqueApp, chamado pelo firebase.js).
// =====================================================
import { PUSH_VAPID, REGIAO_FUNCOES } from "./servidor.js?v=4";

export const CATEGORIAS_PUSH = [
  ["mensagens", "Mensagens", "Conversas e pedidos no chat"],
  ["chamadas", "Ligações", "Ligação de voz e vídeo tocando e ligações perdidas"],
  ["seguidores", "Seguidores", "Quem começou a seguir você"],
  ["publicacoes", "Publicações", "Estrelas, comentários, respostas e marcações"],
  ["social", "Social", "Pedidos para o seu social"],
  ["avisos", "Avisos e suporte", "Respostas do suporte e avisos da equipe"]
];
const MAX_APARELHOS = 5;
const CH_TOKEN = (uid) => "hf-push-token-" + uid;
const teste = () => { try { return localStorage.getItem("hf-push-teste") === "1"; } catch { return false; } };

// ---------- App do Android ----------
function topo() { try { return window.top && window.top.document ? window.top : window; } catch { return window; } }
function pluginApp() {
  try {
    const c = topo().Capacitor;
    if (c?.isNativePlatform?.() && c.Plugins?.PushNotifications) return c.Plugins.PushNotifications;
  } catch {}
  return null;
}
export const ehApp = () => !!pluginApp();
const CH_PERM_APP = "hf-push-perm-app";
const permApp = () => { try { return localStorage.getItem(CH_PERM_APP) || "prompt"; } catch { return "prompt"; } };
const guardarPermApp = (v) => { try { localStorage.setItem(CH_PERM_APP, v); } catch {} };

// Canais do Android (cada um com som/importância próprios; a pessoa pode mexer nas configurações do Android).
async function criarCanais(P) {
  const canais = [
    { id: "mensagens", name: "Mensagens", description: "Conversas e pedidos no chat", importance: 4 },
    { id: "chamadas", name: "Ligações", description: "Ligação de voz e vídeo tocando", importance: 5 },
    { id: "geral", name: "Avisos", description: "Seguidores, publicações, social, suporte e avisos da equipe", importance: 3 }
  ];
  for (const c of canais) { try { await P.createChannel({ ...c, visibility: 1, vibration: true, lights: true, lightColor: "#00ADEE" }); } catch {} }
}

// Pede a permissão do Android e devolve o token do aparelho (ou o estado, se a pessoa não deixou).
async function tokenDoApp() {
  const P = pluginApp();
  // Versão do app sem o google-services.json: pedir as notificações fecharia o app. Pergunta antes (versões antigas
  // do app não têm a pergunta: seguem).
  const ts = topo().Capacitor?.Plugins?.TelaSegura;
  if (ts?.pushPronto) {
    const r = await ts.pushPronto().catch(() => null);
    if (r && r.pronto === false) throw new Error("As notificações ainda não foram ligadas nesta versão do app. Atualize o app pela Play Store.");
  }
  let perm = await P.checkPermissions();
  if (perm.receive !== "granted" && perm.receive !== "denied") perm = await P.requestPermissions();
  guardarPermApp(perm.receive);
  if (perm.receive !== "granted") return { estado: perm.receive === "denied" ? "bloqueado" : "desligado" };
  await criarCanais(P);
  const alca = [];
  try {
    const token = await new Promise(async (ok, falhou) => {
      const t = setTimeout(() => falhou(new Error("O celular não entregou o endereço de notificação. Confira a internet e tente de novo.")), 20000);
      alca.push(await P.addListener("registration", (r) => { clearTimeout(t); ok(r?.value || ""); }));
      alca.push(await P.addListener("registrationError", (e) => { clearTimeout(t); falhou(new Error(e?.error || "Falha ao registrar as notificações.")); }));
      await P.register();
    });
    return { token };
  } finally { alca.forEach((a) => { try { a.remove(); } catch {} }); }
}

// Tocar numa notificação do app: abre a página certa (só páginas do próprio site). Uma vez por página, na janela de cima.
// Só a janela de cima ouve: um quadro (rede.html) pode sumir e a escuta morreria com ele. Na rede.html quem liga é o
// rede-app.js; nas outras páginas, o firebase.js da própria página.
export function ligarToqueApp() {
  const P = pluginApp();
  const w = topo();
  if (!P || w !== window || w.__hfToqueApp) return;
  w.__hfToqueApp = true;
  P.addListener("pushNotificationActionPerformed", (a) => {
    const url = String(a?.notification?.data?.url || "");
    // Só caminho do site (nada de "https://outro", "javascript:"...).
    if (!/^[a-z0-9-]+\.html([?#].*)?$/i.test(url)) return;
    try { w.location.href = new URL(url, w.location.origin + "/").href; } catch {}
  })?.catch?.(() => {});
}

// O aparelho consegue? (navegador com push + service worker + a chave do site)
export function pushDisponivel() {
  if (ehApp()) return true;
  if (!("serviceWorker" in navigator) || !("Notification" in window)) return false;
  if (teste()) return true;
  return !!PUSH_VAPID && "PushManager" in window;
}
// iPhone/iPad: só funciona com o site instalado na tela de início (iOS 16.4+).
export const precisaInstalar = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.matchMedia?.("(display-mode: standalone)").matches && !navigator.standalone;

export function tokenDoAparelho(uid) { try { return localStorage.getItem(CH_TOKEN(uid)) || ""; } catch { return ""; } }

// Ligado neste aparelho = permissão dada + token guardado + não desligado na conta.
export function estadoPush(uid, dados = {}) {
  if (ehApp()) {
    const p = permApp();
    if (p === "denied") return "bloqueado";
    const t = tokenDoAparelho(uid);
    return p === "granted" && t && (dados.pushTokens || []).some((x) => x?.t === t) && dados.pushPref?.ligado !== false ? "ligado" : "desligado";
  }
  if (!pushDisponivel()) return precisaInstalar() ? "instalar" : "indisponivel";
  if (Notification.permission === "denied") return "bloqueado";
  const t = tokenDoAparelho(uid);
  if (Notification.permission === "granted" && t && (dados.pushTokens || []).some((x) => x?.t === t) && dados.pushPref?.ligado !== false) return "ligado";
  return "desligado";
}

async function pegarToken() {
  if (teste()) return "teste-" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + "-aparelho";
  const reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(() => navigator.serviceWorker.ready);
  const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js");
  const messaging = m.getMessaging(window.firebaseApp);
  return m.getToken(messaging, { vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg });
}
const nomeAparelho = () => {
  if (ehApp()) return "Android · app";
  const ua = navigator.userAgent;
  const so = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Computador";
  const app = window.matchMedia?.("(display-mode: standalone)").matches ? "app" : "navegador";
  return `${so} · ${app}`;
};

// Guarda o token deste aparelho na conta (tira repetidos e deixa os 5 mais novos).
async function gravarToken(fb, uid, dados, token) {
  const lista = (dados.pushTokens || []).filter((x) => x?.t && x.t !== token && x.t !== tokenDoAparelho(uid));
  lista.unshift({ t: token, em: Date.now(), app: nomeAparelho(), ...(ehApp() ? { tipo: "android" } : {}) });
  const pushTokens = lista.slice(0, MAX_APARELHOS);
  const pushPref = { ...(dados.pushPref || {}), ligado: true };
  await fb.setDoc(fb.doc(fb.db, "usuarios", uid), { pushTokens, pushPref }, { merge: true });
  dados.pushTokens = pushTokens; dados.pushPref = pushPref;
  try { localStorage.setItem(CH_TOKEN(uid), token); localStorage.setItem("hf-push-renovado-" + uid, String(Date.now())); } catch {}
}

// Liga neste aparelho (pede a permissão do navegador). Devolve o estado novo.
export async function ativarPush(fb, uid, dados) {
  if (ehApp()) {
    const r = await tokenDoApp();
    if (!r.token) return r.estado || "desligado";
    await gravarToken(fb, uid, dados, r.token);
    return "ligado";
  }
  if (!pushDisponivel()) return estadoPush(uid, dados);
  const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (p !== "granted") return p === "denied" ? "bloqueado" : "desligado";
  const token = await pegarToken();
  if (!token) throw new Error("O navegador não entregou o endereço de notificação.");
  await gravarToken(fb, uid, dados, token);
  return "ligado";
}

// Desliga só neste aparelho (os outros continuam).
export async function desativarPush(fb, uid, dados) {
  const t = tokenDoAparelho(uid);
  const pushTokens = (dados.pushTokens || []).filter((x) => x?.t && x.t !== t);
  await fb.setDoc(fb.doc(fb.db, "usuarios", uid), { pushTokens }, { merge: true });
  dados.pushTokens = pushTokens;
  try { localStorage.removeItem(CH_TOKEN(uid)); } catch {}
  if (ehApp()) { try { await pluginApp().unregister(); } catch {} return "desligado"; }
  if (!teste() && PUSH_VAPID) {
    try { const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js"); await m.deleteToken(m.getMessaging(window.firebaseApp)); } catch {}
  }
  return "desligado";
}

// O que receber (vale para todos os aparelhos da conta).
export async function salvarPrefPush(fb, uid, dados, pref) {
  const pushPref = { ...(dados.pushPref || {}), ...pref };
  await fb.setDoc(fb.doc(fb.db, "usuarios", uid), { pushPref }, { merge: true });
  dados.pushPref = pushPref;
  return pushPref;
}

// Uma vez por dia (firebase.js): o token pode mudar; se mudou, grava o novo.
export async function renovarPush(fb, uid, dados) {
  try {
    if (ehApp()) {
      ligarToqueApp();
      // A permissão pode ter mudado nas configurações do Android.
      const perm = await pluginApp().checkPermissions().catch(() => null);
      if (perm?.receive) guardarPermApp(perm.receive);
      if (perm?.receive !== "granted" || !tokenDoAparelho(uid) || dados.pushPref?.ligado === false) return;
      const ultimo = Number(localStorage.getItem("hf-push-renovado-" + uid) || 0);
      if (Date.now() - ultimo < 864e5) return;
      const r = await tokenDoApp();
      if (r.token && (r.token !== tokenDoAparelho(uid) || !(dados.pushTokens || []).some((x) => x?.t === r.token))) await gravarToken(fb, uid, dados, r.token);
      else localStorage.setItem("hf-push-renovado-" + uid, String(Date.now()));
      return;
    }
    if (!pushDisponivel() || Notification.permission !== "granted" || !tokenDoAparelho(uid) || dados.pushPref?.ligado === false) return;
    const ultimo = Number(localStorage.getItem("hf-push-renovado-" + uid) || 0);
    if (Date.now() - ultimo < 864e5) return;
    const token = teste() ? tokenDoAparelho(uid) : await pegarToken();
    if (token && (token !== tokenDoAparelho(uid) || !(dados.pushTokens || []).some((x) => x?.t === token))) await gravarToken(fb, uid, dados, token);
    else localStorage.setItem("hf-push-renovado-" + uid, String(Date.now()));
  } catch (e) { console.warn("[Notificações]", e?.message || e); }
}

// "Enviar um teste": a Cloud Function pushTeste manda para os aparelhos da pessoa.
export async function enviarTeste() {
  const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js");
  const fns = f.getFunctions(window.firebaseApp, REGIAO_FUNCOES);
  if (window.__hfFuncoesEmulador) f.connectFunctionsEmulator(fns, "127.0.0.1", window.__hfFuncoesEmulador); // só nos testes
  const fn = f.httpsCallable(fns, "pushTeste");
  return (await fn({})).data;
}
