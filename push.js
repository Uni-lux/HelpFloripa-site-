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
import { PUSH_VAPID, REGIAO_FUNCOES } from "./servidor.js?v=8";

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
// App novo (20/12/2026): desenha as notificações sozinho (Notificador.java: foto, Responder, Curtir, ligação em tela cheia).
const nativoApp = () => { try { return !!(ehApp() && topo().Capacitor?.Plugins?.HFNotif); } catch { return false; } };
const semNativo = (dados, t) => nativoApp() && !(dados.pushTokens || []).some((x) => x?.t === t && Number(x.nativo) >= 2);
const CH_DESLIGADO = (uid) => "hf-push-desligado-" + uid; // desligou neste aparelho de propósito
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
  // Chegou mensagem ao celular: o Mensagens (aqui ou num quadro da rede.html) confere se ela já está na tela.
  P.addListener("pushNotificationReceived", (n) => {
    const d = n?.data || {};
    if (d.tipo !== "mensagem" || !d.conversa) return;
    [w, ...[...w.document.querySelectorAll("iframe")].map((f) => f.contentWindow)].forEach((j) => { try { j.__hfChegouMsg?.(String(d.conversa)); } catch {} });
  })?.catch?.(() => {});
}

// ---------- número no ícone do app (19/12/2026, pedido do dono: "como no WhatsApp e no Instagram") ----------
// O servidor soma +1 em usuarios/{uid}.pushBadge a cada notificação mandada (functions/push.js) e manda o número junto:
// no app do Android ele vira o número da notificação (o Android mostra no ícone); no app instalado pelo navegador o
// sw.js põe com navigator.setAppBadge. Abrir o Help Floripa zera: o número sai do ícone e o contador volta a 0.
// No app, as notificações que já foram vistas saem da gaveta do Android (como no Instagram).
let zerouEm = 0, escondidaEm = 0;
async function zerarContador(fb, uid, forcar = false) {
  if (document.visibilityState !== "visible") return;
  const w = topo();
  try { await w.navigator.clearAppBadge?.(); } catch {}
  const P = pluginApp();
  let tinha = forcar;
  if (P) {
    try { const r = await P.getDeliveredNotifications(); tinha = tinha || (r?.notifications || []).length > 0; } catch {}
    // App novo: tira as vistas menos uma ligação tocando (o "tirar todas" apagava a ligação e não dava mais para atender).
    const N = w.Capacitor?.Plugins?.HFNotif;
    try { if (N?.limparVistas) await N.limparVistas(); else await P.removeAllDeliveredNotifications(); }
    catch { try { await P.removeAllDeliveredNotifications(); } catch {} }
  }
  // Só grava quando pode haver algo a zerar (1 gravação, no máximo a cada 30 s).
  if (!tinha || Date.now() - zerouEm < 30000) return;
  zerouEm = Date.now();
  try { await fb.setDoc(fb.doc(fb.db, "usuarios", uid), { pushBadge: 0 }, { merge: true }); } catch {}
}
export function ligarContador(fb, uid, dados) {
  const w = topo();
  if (w !== window) return; // uma janela só (a de cima)
  zerarContador(fb, uid, Number(dados?.pushBadge) > 0);
  if (w.__hfContador === uid) return;
  w.__hfContador = uid;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { escondidaEm = Date.now(); return; }
    // Voltou depois de um tempo fora: pode ter chegado notificação nesse meio.
    zerarContador(fb, uid, escondidaEm && Date.now() - escondidaEm > 20000);
  });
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

// Muda a lista de aparelhos a partir da que está NA CONTA agora. Antes saía da cópia que a página tinha lido (às vezes de horas atrás
// ou guardada no aparelho): ligar no celular tirava o computador da lista, e ele parava de receber sem ninguém desligar.
async function mudarAparelhos(uid, mudar) {
  const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  const ref = f.doc(window.firebaseDb, "usuarios", uid);
  return f.runTransaction(window.firebaseDb, async (t) => {
    const d = (await t.get(ref)).data() || {};
    const novo = mudar(Array.isArray(d.pushTokens) ? d.pushTokens : [], d.pushPref || {});
    if (novo) t.set(ref, novo, { merge: true });
    return novo;
  });
}
// Guarda o token deste aparelho na conta (tira repetidos e deixa os 5 mais novos).
async function gravarToken(fb, uid, dados, token) {
  const meu = { t: token, em: Date.now(), app: nomeAparelho(), ...(ehApp() ? { tipo: "android" } : {}), ...(nativoApp() ? { nativo: 2 } : {}) }, antigo = tokenDoAparelho(uid);
  const r = await mudarAparelhos(uid, (lista, pref) => ({
    pushTokens: [meu, ...lista.filter((x) => x?.t && x.t !== token && x.t !== antigo)].slice(0, MAX_APARELHOS),
    pushPref: { ...pref, ligado: true }
  }));
  dados.pushTokens = r.pushTokens; dados.pushPref = r.pushPref;
  try { localStorage.removeItem(CH_DESLIGADO(uid)); localStorage.setItem(CH_TOKEN(uid), token); localStorage.setItem("hf-push-renovado-" + uid, String(Date.now())); } catch {}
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
  dados.pushTokens = (await mudarAparelhos(uid, (lista) => ({ pushTokens: lista.filter((x) => x?.t && x.t !== t) }))).pushTokens;
  try { localStorage.removeItem(CH_TOKEN(uid)); localStorage.setItem(CH_DESLIGADO(uid), "1"); } catch {}
  if (ehApp()) { try { await pluginApp().unregister(); } catch {} return "desligado"; }
  if (!teste() && PUSH_VAPID) {
    try { const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js"); await m.deleteToken(m.getMessaging(window.firebaseApp)); } catch {}
  }
  return "desligado";
}

// Saiu da conta neste aparelho (confirmar.js): ele sai da lista da conta, para as mensagens dela não chegarem mais aqui
// (outra pessoa pode usar o celular). Entrando de novo, com a permissão já dada, liga sozinho (convidarPush).
export async function largarAparelho(uid) {
  const t = tokenDoAparelho(uid);
  if (!t) return;
  await mudarAparelhos(uid, (lista) => (lista.some((x) => x?.t === t) ? { pushTokens: lista.filter((x) => x?.t !== t) } : null));
  try { localStorage.removeItem(CH_TOKEN(uid)); } catch {}
}

// O que receber (vale para todos os aparelhos da conta).
export async function salvarPrefPush(fb, uid, dados, pref) {
  const pushPref = { ...(dados.pushPref || {}), ...pref };
  await fb.setDoc(fb.doc(fb.db, "usuarios", uid), { pushPref: { ...pref } }, { merge: true }); // só o que mudou (outro aparelho pode ter mexido no resto)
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
      if (Date.now() - ultimo < 864e5 && !semNativo(dados, tokenDoAparelho(uid))) return;
      const r = await tokenDoApp();
      if (r.token && (r.token !== tokenDoAparelho(uid) || !(dados.pushTokens || []).some((x) => x?.t === r.token) || semNativo(dados, r.token))) await gravarToken(fb, uid, dados, r.token);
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

// ---------- Pedir as notificações logo no começo (15/12/2026) ----------
// Assim que a pessoa entra (conta aberta), uma vez: no app do Android pede direto a permissão do sistema (como os outros
// apps); no navegador mostra um cartão "Ative as notificações" com o botão (o navegador só deixa pedir com um toque).
// Permissão já dada sem o token guardado = liga sozinho. "Agora não" = pergunta de novo em 3 dias, no máximo 3 vezes;
// bloqueado nas configurações = não insiste. Só uma janela pergunta (na rede.html os quadros dividem a vez).
const CH_CONVITE = (uid) => "hf-push-convite-" + uid;
const lerConvite = (uid) => { try { return JSON.parse(localStorage.getItem(CH_CONVITE(uid)) || "{}") || {}; } catch { return {}; } };
const gravarConvite = (uid, v) => { try { localStorage.setItem(CH_CONVITE(uid), JSON.stringify(v)); } catch {} };
export async function convidarPush(fb, uid, dados = {}) {
  try {
    const t = topo();
    if (t.__hfPushConvite) return; t.__hfPushConvite = true;
    // nos testes com o token de mentira, só quando o teste pede (hf-push-convite-teste)
    if (teste()) { try { if (localStorage.getItem("hf-push-convite-teste") !== "1") return; } catch { return; } }
    if (/\/(login|cadastre-se|verificar-email|conta|conta-acao|recuperar-senha|admin|offline)\.html/.test(location.pathname)) return;
    if (dados.pushPref?.ligado === false) return; // desligou de propósito nas Configurações
    try { if (localStorage.getItem(CH_DESLIGADO(uid)) === "1") return; } catch {} // desligou só neste aparelho (voltava a ligar sozinho)
    const estado = estadoPush(uid, dados);
    if (estado === "ligado") { await convidarTelaCheia(uid); return; }
    if (estado === "bloqueado" || estado === "indisponivel" || estado === "instalar") return;
    const permitido = ehApp() ? permApp() === "granted" : Notification.permission === "granted";
    if (permitido) { if (await ativarPush(fb, uid, dados) === "ligado") await convidarTelaCheia(uid); return; }
    const c = lerConvite(uid);
    if ((c.n || 0) >= 3 || Date.now() - (c.em || 0) < 3 * 864e5) return;
    gravarConvite(uid, { n: (c.n || 0) + 1, em: Date.now() });
    if (ehApp()) { if (await ativarPush(fb, uid, dados).catch(() => "") === "ligado") await convidarTelaCheia(uid); return; }
    await new Promise((ok) => setTimeout(ok, 2500));
    cartaoConvite(async () => ativarPush(fb, uid, dados));
  } catch (e) { console.warn("[Notificações]", e?.message || e); }
}
// ---------- Android 14+: ligação em tela cheia (20/12/2026) ----------
// Do Android 14 em diante o sistema só deixa a ligação tocar em tela cheia (com o celular bloqueado) se a pessoa permitir
// "Notificações em tela cheia" no ajuste do app. Nenhum app consegue ligar isso sozinho: o máximo é abrir o ajuste certo.
// Depois de ligar as notificações, se não estiver permitido, o cartão explica e "Permitir" abre o ajuste (HFNotif, só no
// app novo). "Agora não" = de novo em 3 dias, no máximo 3 vezes; voltando do ajuste com a permissão dada, o cartão some.
// Abaixo do Android 14 o app responde "liberado" e nada aparece. Também nas Configurações › Notificações no celular.
const pluginNotif = () => { try { return topo().Capacitor?.Plugins?.HFNotif || null; } catch { return null; } };
export async function telaCheiaLiberada() {
  const P = pluginNotif(); if (!P?.estado) return null; // navegador ou app antigo: não se aplica
  try { const r = await P.estado(); return r?.telaCheia !== false; } catch { return null; }
}
// Som e vibração das mensagens: quem escolhe é o Android (canal da notificação).
export function abrirAjusteSom() { try { return topo().Capacitor.Plugins.HFNotif.ajusteNotif({ canal: "mensagens" }).catch(() => {}); } catch { return null; } }
export async function abrirAjusteTelaCheia() { try { await pluginNotif()?.ajusteTelaCheia?.(); } catch {} }
const CH_TELA = (uid) => "hf-telacheia-convite-" + uid;
async function convidarTelaCheia(uid) {
  try {
    if (!ehApp() || await telaCheiaLiberada() !== false) return;
    let c = {}; try { c = JSON.parse(localStorage.getItem(CH_TELA(uid)) || "{}") || {}; } catch {}
    if ((c.n || 0) >= 3 || Date.now() - (c.em || 0) < 3 * 864e5) return;
    try { localStorage.setItem(CH_TELA(uid), JSON.stringify({ n: (c.n || 0) + 1, em: Date.now() })); } catch {}
    await new Promise((ok) => setTimeout(ok, 1500));
    cartaoConvite(abrirAjusteTelaCheia, {
      titulo: "Ligações em tela cheia",
      texto: "Para a ligação tocar e aparecer na tela mesmo com o celular bloqueado, permita “Notificações em tela cheia” no ajuste que vai abrir.",
      botao: "Permitir", rotulo: "Permitir ligações em tela cheia", fica: true,
      icone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
      conferir: async () => await telaCheiaLiberada() !== false
    });
  } catch (e) { console.warn("[Notificações]", e?.message || e); }
}
function cartaoConvite(ativar, op = {}) {
  if (document.getElementById("hfPushConvite")) return;
  const css = document.createElement("style");
  css.textContent = `#hfPushConvite { position: fixed; left: 50%; bottom: calc(76px + var(--sab, env(safe-area-inset-bottom, 0px))); z-index: 99980; width: min(420px, calc(100vw - 24px));
  transform: translate(-50%, 24px); opacity: 0; transition: transform .3s ease, opacity .25s; display: grid; grid-template-columns: 44px 1fr; gap: 4px 12px; align-items: center;
  padding: 14px 14px 12px; border-radius: 20px; background: #111; color: #fff; border: 1px solid rgba(255,255,255,.12); box-shadow: 0 18px 50px -14px rgba(0,0,0,.7);
  font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
#hfPushConvite.on { transform: translate(-50%, 0); opacity: 1; }
#hfPushConvite .ic { grid-row: span 2; width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: rgba(0,173,238,.14); color: #00adee; }
#hfPushConvite strong { font-size: 15px; } #hfPushConvite p { margin: 0; color: #a9b6bf; font-size: 13px; }
#hfPushConvite .bt { grid-column: 1 / -1; display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }
#hfPushConvite button { min-height: 40px; padding: 0 16px; border-radius: 999px; border: 0; font: inherit; font-weight: 700; cursor: pointer; }
#hfPushConvite .nao { background: transparent; color: #cfd8de; } #hfPushConvite .sim { background: #00adee; color: #001a24; }`;
  const el = document.createElement("div"); el.id = "hfPushConvite"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", op.rotulo || "Ativar notificações");
  el.innerHTML = `<span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${op.icone || '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'}</svg></span>
<strong></strong><p></p>
<div class="bt"><button type="button" class="nao">Agora não</button><button type="button" class="sim"></button></div>`;
  el.querySelector("strong").textContent = op.titulo || "Ative as notificações";
  el.querySelector("p").textContent = op.texto || "Saiba na hora das mensagens, ligações, pedidos e respostas do suporte, mesmo com o Help Floripa fechado.";
  el.querySelector(".sim").textContent = op.botao || "Ativar";
  document.head.appendChild(css); document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("on"));
  let aoVoltar = null;
  const sair = () => {
    if (aoVoltar) document.removeEventListener("visibilitychange", aoVoltar);
    el.classList.remove("on"); setTimeout(() => { el.remove(); css.remove(); }, 320);
  };
  // "fica": o botão abre um ajuste do celular; o cartão espera a pessoa voltar e só some se a permissão foi dada
  if (op.conferir) {
    aoVoltar = async () => { if (document.visibilityState === "visible" && await op.conferir().catch(() => false)) sair(); };
    document.addEventListener("visibilitychange", aoVoltar);
  }
  el.querySelector(".nao").addEventListener("click", sair);
  el.querySelector(".sim").addEventListener("click", async () => {
    const b = el.querySelector(".sim"); b.disabled = true;
    if (!op.fica) b.textContent = "Ativando…";
    try { await ativar(); } catch (e) { console.warn("[Notificações]", e?.message || e); }
    if (op.fica) { b.disabled = false; return; }
    sair();
  });
}
