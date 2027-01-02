import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, disableNetwork, enableNetwork, getDoc, doc, getDocs, collection, query, where, limit, updateDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";

// App Check: prova para o Firebase que o acesso vem do seu site (e não de um robô).
// Usa o Fraud Defense (antes "reCAPTCHA Enterprise", chave "Help Floripa" do tipo Web, domínio helpfloripa.com.br).
// A chave do site é pública. Passo a passo: _regras/APPCHECK-LEIA-ME.md. Vazia = o site funciona sem App Check.
const CHAVE_APP_CHECK = "6Lf45kMuAAAAANkd9brN8OmQUIO49vJjvTMqj7Dk";

// Firebase Storage: fotos, vídeos e arquivos guardados fora dos documentos (sem o limite de 1 MB por documento,
// com vídeos no Diário, no Flash, no chat e no suporte). LIGADO em 23/11/2026 (Blaze, bucket em US-EAST1, regras publicadas).
// Para ligar: siga _regras/STORAGE-LEIA-ME.md (publicar o storage.rules) e troque para true.
// Desligado, o site guarda as fotos dentro dos documentos, como hoje. Ligado, tudo o que é novo vai para o Storage.
const USAR_STORAGE = true;

// "Exigir" do App Check ligado SÓ no Storage (o banco ainda deixa passar)? Troque para true no mesmo dia, para o vigia
// (app-check-vigia.js) recarregar e mostrar "Atualize o app" a quem falhar. Com o banco no Exigir ele descobre sozinho.
const APP_CHECK_EXIGIDO = false;

const statusElement = document.getElementById("firebase-status");

function setStatus(message, type = "info") {
  if (!statusElement) return;
  statusElement.textContent = message;
  statusElement.dataset.status = type;
}

const firebaseConfig = {
  apiKey: "AIzaSyBbRxwW0RdSNxRtdC6vKt3Ql66Y1lyVvO8",
  authDomain: "helpfloripa-61e0d.firebaseapp.com",
  projectId: "helpfloripa-61e0d",
  storageBucket: "helpfloripa-61e0d.firebasestorage.app",
  messagingSenderId: "1011152435942",
  appId: "1:1011152435942:web:4746d789487866c9861927"
};

import { contaNaHora } from "./conta-na-hora.js?v=1";

const app = initializeApp(firebaseConfig);
let appCheck = null;
if (CHAVE_APP_CHECK) {
  try {
    appCheck = initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(CHAVE_APP_CHECK), isTokenAutoRefreshEnabled: true });
    window.firebaseAppCheck = appCheck; // documentos.js manda a prova junto com o arquivo
  } catch (e) { console.warn("[Firebase] App Check não iniciou:", e); }
}
const auth = contaNaHora({ initializeAuth, getAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence }, app); // sem esperar a internet para abrir
// Cache no aparelho (IndexedDB): ao trocar de página, o Firebase retoma as consultas e cobra só o
// que mudou (até 30 min), em vez de ler tudo de novo. Vale para várias abas abertas ao mesmo tempo.
let db;
// Dentro da gaveta de mensagens (a página de mensagens aberta por cima de outra página do site),
// o cache fica só na memória: a página de fora já usa o cache do aparelho, e dois "donos" do mesmo
// cache na mesma aba podiam deixar consultas presas (ex.: o "Avaliar agora" não abria).
// Os quadros da rede social numa página só (rede.html) também ficam só com a memória: com as 4 abas usando o mesmo cache
// do aparelho, elas disputavam quem é a "principal" e, com as fotos dentro dos documentos, o Diário chegou a levar mais de
// 2 minutos para aparecer (medido em 04/11/2026; o Firebase repetia "Failed to obtain primary lease"). Não ligar de novo.
const embutidaNoSite = window.top !== window.self;
// 14/12/2026: os quadros da rede voltaram a usar o cache do aparelho. Com as fotos no Storage (documentos leves), medido
// no teste: Diário igual (0,35 s), nenhum "primary lease" e, sem internet, o Diário e o Perfil abrem com o que já foi
// baixado (antes ficavam vazios e mostravam "client is offline"). A gaveta do chat continua só com a memória.
let naRede = false; try { naRede = embutidaNoSite && window.parent === window.top && !!window.top.__hfShell; } catch {}
// Saiu da conta neste aparelho (confirmar.js, sairDaConta): apaga a cópia do banco antes de abrir de novo, para nada da
// conta anterior ficar guardado aqui. Outra aba ainda usando a cópia: segue só com a memória nesta página.
let semCopia = false;
try {
  if (!embutidaNoSite && localStorage.getItem("hf-limpar-banco")) {
    localStorage.removeItem("hf-limpar-banco");
    semCopia = !(await new Promise((ok) => {
      const r = indexedDB.deleteDatabase(`firestore/[DEFAULT]/${firebaseConfig.projectId}/main`);
      r.onsuccess = () => ok(true); r.onerror = r.onblocked = () => ok(false);
      setTimeout(() => ok(false), 1500);
    }));
  }
} catch {}
try { db = semCopia || (embutidaNoSite && !naRede) ? getFirestore(app) : initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { console.warn("[Firebase] Cache local indisponível, seguindo sem ele:", e?.message); db = getFirestore(app); }

// Sem internet (14/12/2026): o Firebase passava ~10 s tentando conectar antes de usar a cópia do aparelho (a página
// ficava em "Carregando..."). Com o aparelho offline, a rede do Firebase é desligada na hora: tudo vem da cópia na hora;
// quando a conexão volta, liga de novo e o que ficou pendente (gravações) é enviado sozinho.
let redeFirebase = true;
const acertarRedeFirebase = () => {
  const on = navigator.onLine !== false;
  if (on === redeFirebase) return;
  redeFirebase = on;
  (on ? enableNetwork(db) : disableNetwork(db)).catch(() => {});
};
window.firebaseApp = app;
window.firebaseAuth = auth;
window.firebaseDb = db;
// O login e o banco ficam prontos na hora; o Storage (fotos e vídeos) chega por fora (22/12/2026, auditoria: com a internet
// ruim, a espera pelo código do Storage atrasava o login e a proteção das páginas mandava quem já estava dentro para a
// tela de entrar). Quem precisa dele espera window.firebaseStoragePronto. Desligado, nem o código dele é baixado.
window.firebaseStoragePronto = (async () => {
  if (!USAR_STORAGE) return null;
  try {
    const { getStorage } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js");
    const storage = getStorage(app);
    // Sem internet o envio tenta de novo por até 10 min (padrão): 45 s basta, depois o site avisa ou usa a reserva.
    storage.maxUploadRetryTime = 45000;
    storage.maxOperationRetryTime = 30000;
    window.firebaseStorage = storage;
    return storage;
  } catch (e) { console.warn("[Firebase] Storage indisponível, seguindo sem ele:", e?.message || e); return null; }
})();
acertarRedeFirebase();
addEventListener("online", acertarRedeFirebase);
addEventListener("offline", acertarRedeFirebase);
// Conexão presa (20/12/2026, relato do dono: no Wi-Fi ruim as mensagens novas e o "entregue/lida" não chegavam, no 4G sim).
// Às vezes a ligação com o Firebase fica "pendurada": nada avisa que caiu, as escutas param de receber e só voltam quando
// o Firebase percebe (pode levar minutos). window.__hfReconectar() desliga e liga a rede do Firebase: as escutas
// recomeçam na hora e só o que mudou vem de novo. Usado ao trocar de rede (Wi-Fi ↔ 4G), ao voltar para o app depois de um
// tempo escondido e pelo vigia do chat (mensagens-app.js), que confere com o servidor de tempos em tempos.
let reconectando = null, ultimaReconexao = 0;
window.__hfReconectar = (motivo = "") => {
  if (reconectando || navigator.onLine === false || !redeFirebase) return reconectando || Promise.resolve(false);
  if (Date.now() - ultimaReconexao < 8000) return Promise.resolve(false);
  ultimaReconexao = Date.now();
  console.info("[Firebase] Reconectando", motivo);
  reconectando = disableNetwork(db).catch(() => {}).then(() => enableNetwork(db)).catch(() => {}).then(() => true)
    .finally(() => { reconectando = null; });
  return reconectando;
};
// Só quando o TIPO de rede muda (Wi-Fi ↔ dados móveis). O evento "change" também vem quando só a velocidade estimada
// muda — com Wi-Fi instável, várias vezes por minuto — e cada religada travava as mensagens por um instante (20/12/2026,
// "as mensagens tão com lags"). Sem o tipo (navegador que não informa), não religa por aqui.
try {
  const con = navigator.connection;
  let tipoRede = con?.type || "";
  con?.addEventListener?.("change", () => {
    const t = con.type || "";
    if (!t || t === tipoRede) return;
    tipoRede = t;
    setTimeout(() => window.__hfReconectar("troca de rede"), 800);
  });
} catch {}
// Voltou ao app depois de 3 min ou mais no fundo (o Android costuma ter derrubado a conexão sem avisar). Antes eram
// 45 s: qualquer olhada em outro app religava tudo e atrasava as primeiras mensagens.
let escondidaDesde = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { escondidaDesde = Date.now(); return; }
  if (escondidaDesde && Date.now() - escondidaDesde > 180000) window.__hfReconectar("voltou ao app");
  escondidaDesde = 0;
});
console.info("[Firebase] Inicializado com sucesso:", app.name, firebaseConfig.projectId);
setStatus(`Firebase conectado (${firebaseConfig.projectId})`, "ok");

// Vigia do App Check: sem a prova do site, avisa a equipe e, com o Exigir ligado, recarrega 1 vez e depois mostra
// "Atualize o app" (app-check-vigia.js).
if (appCheck || window.__hfTesteAppCheck)
  import("./app-check-vigia.js?v=7").then((m) => m.vigiarAppCheck(appCheck, { db, exigido: APP_CHECK_EXIGIDO })).catch((e) => console.warn("[App Check]", e?.message || e));

// Listas (<select>) e horários no visual do site, no lugar das janelas do celular (campos.js).
import("./campos.js?v=4").then((m) => m.ligarCampos()).catch((e) => console.warn("[Campos]", e?.message || e));
// "Voltar" fecha a janela que está aberta por cima, em vez de sair da página (voltar.js).
import("./voltar.js?v=34").then((m) => m.ligarVoltar()).catch((e) => console.warn("[Voltar]", e?.message || e));
// Capa dos vídeos (no lugar da capa cinza com ▶ do celular): capas-videos.js.
import("./capas-videos.js?v=4").catch((e) => console.warn("[Capas]", e?.message || e));
// "Voltar" que tiraria a pessoa do site pergunta antes ("Sair do Help Floripa?").
import("./confirmar.js?v=33").then((m) => m.guardarSaida()).catch((e) => console.warn("[Saída]", e?.message || e));

// Aviso temporário de manutenção (liga e desliga no próprio manutencao.js).
// Service worker (sw.js): guarda no aparelho as páginas, os arquivos com ?v= (não mudam) e as fotos já vistas; sem
// internet abre o que já foi baixado (14/12/2026).
if ("serviceWorker" in navigator && (location.protocol === "https:" || /^(127\.0\.0\.1|localhost)$/.test(location.hostname)))
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch((e) => console.warn("[App]", e?.message || e));
import("./sem-menu-imagem.js?v=15").catch(() => {});
// Sem internet: pílula "mostrando o que já foi baixado" e as páginas principais guardadas no aparelho (sem-internet.js).
import("./sem-internet.js?v=9").then((m) => m.ligarSemInternet()).catch(() => {});
import("./fotos-suaves.js?v=2").catch(() => {}); // fotos entram suaves (brilho até chegar, depois desfocada → nítida)
import("./manutencao.js?v=2").then((m) => m.avisoManutencao()).catch((e) => console.warn("[Manutenção]", e?.message || e));

// Portão da conta: quem entra com a conta desativada ou com a exclusão pedida vai para
// conta.html (reativar / recuperar). Confere uma vez por sessão do navegador.
const PAGINAS_LIVRES = ["conta.html", "login.html", "cadastre-se.html", "recuperar-senha.html", "conta-acao.html", "verificar-email.html", "termos.html", "privacidade.html", "ajuda.html", "contato.html", "suporte.html", "seguranca.html", "diretrizes.html"];
// E-mail confirmado é obrigatório para entrar na plataforma (pedido do dono, 03/11/2026): quem entrou com e-mail e senha e
// ainda não confirmou vai para verificar-email.html (de qualquer página, menos as de ler: termos, ajuda, contato...).
// Antes de barrar, recarrega o login (a pessoa pode ter confirmado em outro aparelho).
const LIVRES_SEM_EMAIL = ["verificar-email.html", "login.html", "cadastre-se.html", "recuperar-senha.html", "conta-acao.html", "termos.html", "privacidade.html", "ajuda.html", "contato.html", "diretrizes.html", "seguranca.html", "sobre.html", "como-ordenamos.html", "404.html", "link.html", "offline.html"];
const pedeSenha = (u) => (u.providerData || []).some((p) => p.providerId === "password");
async function barrarSemEmail(u, pagina) {
  if (u.emailVerified || !pedeSenha(u) || LIVRES_SEM_EMAIL.includes(pagina)) return false;
  const raiz = document.documentElement; raiz.style.visibility = "hidden";
  try { await u.reload(); } catch {}
  if (auth.currentUser?.emailVerified) { raiz.style.visibility = ""; return false; }
  const alvo = "verificar-email.html?continuar=" + encodeURIComponent(pagina + location.search);
  try { (window.top && window.top.location.origin === location.origin ? window.top : window).location.replace(alvo); } catch { location.replace(alvo); }
  return true;
}
// A conta guarda se o e-mail está confirmado (usuarios.emailConfirmado), para o painel mostrar: o valor vem do login
// (token) e as regras só aceitam o valor verdadeiro. Uma gravação por sessão, só quando mudou.
async function anotarEmail(u) {
  const chave = "hf-email-anotado-" + u.uid;
  try {
    const t = await u.getIdTokenResult(u.emailVerified);
    const v = t.claims.email_verified === true;
    if (sessionStorage.getItem(chave) === String(v) + "|" + (u.email || "")) return;
    // Lê a conta ANTES de gravar: sem o documento na cópia do aparelho, a gravação (merge) deixava ali uma conta só com
    // estes 3 campos e as leituras de logo depois (nesta página e no rede.js) vinham sem nome, cidade etc.
    await getDoc(doc(db, "usuarios", u.uid)).catch(() => null);
    // Junto vai o e-mail do login (contas antigas não tinham o e-mail gravado: o painel mostrava "—").
    await setDoc(doc(db, "usuarios", u.uid), { emailConfirmado: v, emailConferidoEm: serverTimestamp(), ...(u.email ? { email: u.email } : {}) }, { merge: true });
    sessionStorage.setItem(chave, String(v) + "|" + (u.email || ""));
  } catch (e) { /* conta ainda sem documento (cadastro em andamento) ou regras antigas: tenta na próxima página */ }
}

onAuthStateChanged(auth, async (u) => {
  // App do Android: guarda se há alguém entrado. Entrado, o app abre direto (sem a abertura animada); a animação fica só
  // para quem vai para o login ou o cadastro (pedido do dono, 20/12/2026).
  try { if (window.top === window) window.Capacitor?.Plugins?.HFNotif?.sessao?.({ logado: !!u, uid: u?.uid || "" }); } catch {}
  // Saiu da conta: a ligação nativa do app sai junto (o celular não recebe mais ligações dessa conta).
  try { if (!u && window.top === window) window.Capacitor?.Plugins?.ChamadaNativa?.sair?.()?.catch?.(() => {}); } catch {}
  if (!u) return;
  const pagina = (location.pathname.split("/").pop() || "index.html").replace(/^[^.]+$/, "$&.html"); // as páginas públicas aparecem sem ".html"
  if (await barrarSemEmail(u, pagina)) { anotarEmail(u); return; }
  const emailAnotado = anotarEmail(u);
  if (PAGINAS_LIVRES.includes(pagina)) return;
  // Página da ligação (ligacao.html, aberta pelo "Atender" da notificação do app): só a chamada. Nada de janelas por
  // cima (avisos, convite das notificações, "complete sua cidade") nem leituras que disputam a internet com a ligação.
  if (pagina === "ligacao.html") {
    import("./chamadas.js?v=49").then((m) => m.ouvirChamadas(u.uid)).catch((e) => console.warn("[Chamadas]", e?.message || e));
    return;
  }
  avisosDaEquipe(u);
  // Ligações de voz e vídeo: a tela de chamada aparece em qualquer página quando alguém liga (chamadas.js).
  import("./chamadas.js?v=49").then((m) => m.ouvirChamadas(u.uid)).catch((e) => console.warn("[Chamadas]", e?.message || e));
  // Presença ("online agora"): a cada 4 min com a página à vista (presenca.js; respeita quem escondeu).
  import("./presenca.js?v=2").then((m) => m.ligarPresenca(db, u.uid)).catch((e) => console.warn("[Presença]", e?.message || e));
  // App do Android (Play Store): tocar numa notificação abre a página dela (push.js; só existe dentro do app).
  try { if ((window.top || window).Capacitor?.isNativePlatform?.()) import("./push.js?v=20").then((m) => m.ligarToqueApp()).catch(() => {}); } catch {}
  // Número no ícone do app (push.js): abrir qualquer página tira o número e as notificações já vistas.
  if (window.top === window) import("./push.js?v=20").then(async (m) => m.ligarContador({ ...(await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")), db }, u.uid, null)).catch(() => {});
  // Bloqueio de print (protecao.js) que ficou ligado da página anterior: desliga ao abrir uma página nova no app.
  try {
    const st = window.__hfTela;
    if (window.top === window && window.Capacitor?.isNativePlatform?.() && !(st && Object.keys(st.pedidos || {}).length)) {
      window.__hfTela = { pedidos: {}, ligado: false };
      window.Capacitor.Plugins?.TelaSegura?.ligar({ ligar: false })?.catch?.(() => {});
    }
  } catch {}
  // Localização em tempo real do chat: continua enviando a posição em qualquer página aberta (local-vivo.js; só carrega
  // se este aparelho está compartilhando algo agora).
  try {
    if ((JSON.parse(localStorage.getItem("hf-local-vivo-" + u.uid) || "[]") || []).some((x) => x && x.ate > Date.now()))
      import("./local-vivo.js?v=13").then(async (m) => m.continuarCompartilhando({ ...(await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")), db }, u.uid)).catch(() => {});
  } catch {}
  const chave = "hf-conta-ok-" + u.uid;
  try { if (sessionStorage.getItem(chave) === "1") return; } catch {}
  try {
    // A conta vem DO SERVIDOR: logo depois do login o anotarEmail grava a conta (merge) e o getDoc comum devolvia só os
    // campos dessa gravação (3 campos, sem estar marcado como cópia do aparelho). Com isso a janela "complete sua cidade"
    // abria para quem tem cidade, e a conferência de conta desativada/excluída olhava um documento incompleto.
    // Sem internet, cai na leitura comum.
    // Mesmo do servidor, enquanto a gravação está pendente a leitura vem só com os campos dela: aí espera a gravação
    // terminar e lê de novo.
    const lerConta = () => import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
      .then((f) => f.getDocFromServer(doc(db, "usuarios", u.uid))).catch(() => getDoc(doc(db, "usuarios", u.uid)));
    const contaCompleta = async () => {
      let x = await lerConta();
      if (x.metadata.hasPendingWrites && !(x.exists() && x.data().uid)) { await emailAnotado; x = await lerConta(); }
      return x;
    };
    const [s, sc] = await Promise.all([contaCompleta(), getDoc(doc(db, "sancoes", u.uid)).catch(() => null)]);
    const d = s.exists() ? s.data() : {};
    const sancao = sc?.exists() ? sc.data() : null;
    const suspenso = sancao && (sancao.tipo === "banimento" || (sancao.ate?.toMillis?.() ?? 0) > Date.now());
    const ate = d.desativacao?.ate?.toMillis?.();
    const pendente = suspenso || !!d.exclusao?.pedidaEm || (!!d.desativacao && (!d.desativacao.ate || ate > Date.now()));
    if (pendente || d.desativacao) {
      location.replace("conta.html?continuar=" + encodeURIComponent(pagina + location.search));
      return;
    }
    try { sessionStorage.setItem(chave, "1"); } catch {}
    // Pendências da própria conta (uma vez por sessão): publicações agendadas que já passaram da hora vão para o Diário
    // (agendadas.js) e o que uma suspensão já vencida escondeu volta (guardar.js).
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js").then(async (f) => {
      const fbx = { ...f, db };
      const [ag, gu] = await Promise.all([import("./agendadas.js?v=8"), import("./guardar.js?v=1")]);
      await ag.publicarVencidas(fbx, u.uid).catch(() => {});
      await gu.devolverVencidos(fbx, u.uid).catch(() => {});
    }).catch(() => {});
    // Notificações com o app fechado (push.js): o endereço do aparelho pode mudar; renova 1×/dia se estiver ligado.
    import("./push.js?v=20").then(async (m) => {
      const fbp = { ...(await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")), db };
      m.ligarContador(fbp, u.uid, d); // número no ícone do app: abrir zera
      await m.renovarPush(fbp, u.uid, d);
      // Primeira vez (ou ainda sem as notificações): pede logo no começo (no app, o pedido do próprio Android).
      setTimeout(() => m.convidarPush(fbp, u.uid, d), 4000);
    }).catch(() => {});
    // Cidade no padrão novo (estado + cidade do IBGE): converte a antiga ou pede para completar.
    // Cidade no padrão novo (estado + cidade do IBGE): converte a antiga ou pede para completar (só com a conta inteira).
    if (!s.metadata.fromCache && d.uid) import("./local-conta.js?v=11").then((m) => m.conferirLocal(db, u, d)).catch((e) => console.warn("[Local]", e?.message || e));
  } catch (e) { console.warn("[Conta] Não foi possível conferir o estado da conta:", e); }
});

// Avisos da equipe (painel do administrador): todos aparecem nas Notificações, no sino e em
// Mensagens (avisos-equipe.js). Os de alerta e os graves também abrem numa janela até a pessoa
// tocar em "Entendi". Confere no máximo a cada 10 minutos por aba.
async function avisosDaEquipe(u) {
  const chave = "hf-avisos-" + u.uid;
  try { if (Date.now() - Number(sessionStorage.getItem(chave) || 0) < 600000) return; sessionStorage.setItem(chave, String(Date.now())); } catch {}
  try {
    const s = await getDocs(query(collection(db, "avisos"), where("uid", "==", u.uid), where("lidoEm", "==", null), limit(10)));
    const docs = s.docs.filter((d) => d.data().tipo === "alerta" || d.data().tipo === "grave");
    if (!docs.length) return;
    const lista = docs.sort((a, b) => (a.data().em?.toMillis?.() ?? 0) - (b.data().em?.toMillis?.() ?? 0));
    // Janela no visual do site (comunicados.js): tipo, Suporte Help Floripa com selo, "1 de 3", Responder / Entendi.
    const { janelaAvisos } = await import("./comunicados.js?v=3");
    const abrir = () => janelaAvisos(lista.map((d) => ({ id: d.id, ...d.data() })), { aoLer: (a) => { const d = lista.find((x) => x.id === a.id); if (d) updateDoc(d.ref, { lidoEm: serverTimestamp() }).catch(() => {}); } });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", abrir); else abrir();
  } catch (e) { console.warn("[Avisos]", e); }
}

export { app, auth, db };
