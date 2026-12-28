// =====================================================
// Ligações de voz e de vídeo (1 a 1) entre quem já conversa no chat — WebRTC, sem dependência do rede.js.
// O áudio e o vídeo vão direto de um aparelho para o outro; o Firestore só faz a "campainha" (sinalização):
//   chamadas/{id} {de, para, conv, tipo audio|video, status chamando|aceita|recusada|encerrada|perdida|cancelada,
//                  oferta {type, sdp}, resposta {type, sdp}, criadoEm, aceitaEm, fimEm, encerradaPor}
//   chamadas/{id}/candidatos/{auto} {de, c {candidate, sdpMid, sdpMLineIndex}, em}
// Quem liga cria a chamada com a oferta; quem recebe vê a tela de chamada (em qualquer página do site, ouvirChamadas
// é ligado pelo firebase.js) e responde. Nada é gravado: o registro guarda só quem, quando e quanto durou.
// Redes que não deixam a conexão direta (alguns 4G e redes de empresa) precisam de um servidor TURN (repasse): o
// Cloudflare Realtime TURN, com credenciais de 4 h pedidas à Cloud Function credenciaisTurn (servidoresIce, Etapa C).
// =====================================================
import { collection, doc, runTransaction, updateDoc, getDoc, onSnapshot, addDoc, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TURN_LIGADO, REGIAO_FUNCOES, LIGACAO_NATIVA } from "./servidor.js?v=8";
import { criarMini } from "./chamada-mini.js?v=4";

// Servidores que ajudam os aparelhos a se acharem (grátis). O TURN vem do servidor (servidoresIce).
export const ICE = {
  stun: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }],
  turn: []
};
// Credenciais do TURN: pedidas uma vez e guardadas nesta aba até perto de vencer (4 h). Se a função falhar, a ligação
// segue sem TURN (conexão direta) e só tenta de novo em 10 min. Nunca segura a ligação mais de 3,5 s.
const CH_TURN = "hf-turn";
let turnPedido = null;
export function servidoresIce() {
  if (!TURN_LIGADO && !window.__hfTurnTeste) return Promise.resolve([]);
  try {
    const c = JSON.parse(sessionStorage.getItem(CH_TURN) || "null");
    if (c?.ate > Date.now() && Array.isArray(c.iceServers)) return Promise.resolve(c.iceServers);
    if (c?.falhou > Date.now()) return Promise.resolve([]);
  } catch {}
  turnPedido ||= (async () => {
    const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js");
    const fns = f.getFunctions(window.firebaseApp, REGIAO_FUNCOES);
    if (window.__hfFuncoesEmulador) f.connectFunctionsEmulator(fns, "127.0.0.1", window.__hfFuncoesEmulador); // só nos testes
    const r = (await f.httpsCallable(fns, "credenciaisTurn", { timeout: 8000 })({})).data;
    const lista = Array.isArray(r?.iceServers) ? r.iceServers.filter((x) => x && x.urls) : [];
    try { sessionStorage.setItem(CH_TURN, JSON.stringify({ iceServers: lista, ate: Number(r?.ate) || Date.now() + 3 * 3600e3 })); } catch {}
    return lista;
  })().catch((e) => {
    console.warn("[Chamada] TURN indisponível:", e?.code || e?.message || e);
    try { sessionStorage.setItem(CH_TURN, JSON.stringify({ falhou: Date.now() + 600000 })); } catch {}
    return [];
  }).finally(() => { turnPedido = null; });
  return Promise.race([turnPedido, new Promise((ok) => setTimeout(() => ok([]), 3500))]);
}
const TOCANDO_MS = 45000;   // sem atender em 45 s = chamada perdida
const CONECTAR_MS = 30000;  // atendeu mas a rede não liga os dois em 30 s = "A rede não deixou conectar"
const QUEDA_MS = 25000;     // caiu no meio (troca de rede, túnel): tenta reconectar e espera 25 s antes de encerrar
const RECONECTAR_MS = 2500; // caiu: depois de 2,5 s quem ligou pede um caminho novo (reconexão), e de novo a cada 7 s
const db = () => window.firebaseDb, auth = () => window.firebaseAuth;
let atual = null; // a chamada em andamento nesta janela (uma por vez)

// ---------- uma campainha por aparelho ----------
// Na rede numa página só (rede.html) as 4 abas são quadros e cada uma carrega o firebase.js; a gaveta do chat também.
// Antes cada janela ouvia as chamadas sozinha: uma ligação tocava 4 vezes (3 delas em quadros escondidos, que
// continuavam tocando por 45 s depois de atender). Agora as janelas do site combinam pela janela de cima:
// - só UMA ouve (a página de cima quando ela tem o site; senão o 1º quadro, e outro assume se ele sair);
// - "ocupado" vale para todas (uma ligação em andamento num quadro recusa a que chega em outro);
// - na rede, o quadro que recebe sobe por cima das abas (__hfShell.porCima) para a tela da chamada aparecer.
function comum() {
  const novo = () => ({ dono: null, emChamada: null });
  try { const t = window.top; void t.location.href; return (t.__hfLig ||= novo()); } catch { return (window.__hfLig ||= novo()); }
}
const vivo = (w, campo, valor) => { try { return !!w && !w.closed && w[campo] === valor; } catch { return false; } };
const ocupado = () => !!atual || (comum().emChamada !== window && vivo(comum().emChamada, "__hfEmChamada", true));
function marcarOcupado(sim, id) {
  window.__hfEmChamada = sim;
  const R = comum();
  if (sim) { R.emChamada = window; R.chamadaId = id || null; } else if (R.emChamada === window) { R.emChamada = null; R.chamadaId = null; }
}
// Ligação cruzada (22/12/2026): os dois tocam em "Ligar" ao mesmo tempo (comum quando a ligação cai e cada um tenta de novo).
// Antes cada aparelho respondia "Ocupado" ao outro e as duas caíam. Agora vale a de quem tem o uid menor (os dois lados
// chegam à mesma conta sozinhos; igual no app, LigacaoNativa.chegouOutra): esse ignora a que chega; o outro desiste da
// sua ("cruzada", gravada como "encerrada" para não virar chamada perdida) e atende a que vale.
// comum().saindo = a ligação que está saindo { para, tipo, ctx, ceder, cruzada } (quem ouve pode ser outra janela da rede).
const cruzadas = new Set(); // ids para atender sozinho
const casca = () => { try { return window.parent !== window && window.parent === window.top ? window.top.__hfShell || null : null; } catch { return null; } };
const porCima = (sim) => { try { casca()?.porCima?.(window, sim); } catch {} };
// Foto do perfil: só links do site/Storage ou data:image, e sem aspas (vai dentro de url("...") no estilo).
const fotoSegura = (f) => (typeof f === "string" && f.length < 900000 && /^(https:\/\/|data:image\/)/.test(f) ? f.replace(/["\\\n\r]/g, "") : "");

// ---------- saída do som (só no app do Android) ----------
// O navegador não deixa o site escolher entre alto-falante e telefone; o app escolhe pelo plugin AudioLigacao
// (AudioLigacaoPlugin.java). No navegador o botão não aparece. (19/12/2026, pedido do dono)
function pluginAudio() {
  try {
    const c = window.top?.Capacitor || window.Capacitor;
    return c?.isNativePlatform?.() && c.Plugins?.AudioLigacao ? c.Plugins.AudioLigacao : null;
  } catch { return null; }
}
// Página que abriu depois de uma ligação que não terminou direito (recarregou no meio): o som volta ao normal.
// Só sem ligação em andamento em nenhuma janela do site (na rede, outro quadro pode estar numa ligação).
setTimeout(() => {
  const au = pluginAudio(); if (!au || ocupado()) return;
  Promise.resolve(au.estado?.()).then((e) => { if (e?.ativo && !ocupado()) au.parar(); }).catch(() => {});
}, 1500);
const NOME_SAIDA = { alto: "Alto-falante", fone: "Telefone", bluetooth: "Bluetooth", fio: "Fone de ouvido" };
const ICONE_SAIDA = { alto: "alto", fone: "tel", bluetooth: "bluetooth", fio: "fone" };

// ---------- visual ----------
// Tela da ligação (09/11/2026, refeita no padrão dos apps grandes, com as cores da Help Floripa): topo com Minimizar,
// nome, situação e o selo de criptografia; no meio a foto (ou o vídeo); um aviso quando a outra pessoa silencia ou
// desliga a câmera; embaixo um cartão com Câmera · Silenciar · Virar · Encerrar. Minimizar vira uma pílula no alto
// (chamada-mini.js) e a pessoa continua usando o site; tocar na pílula volta para a ligação.
const CSS = `
.hfl { position: fixed; inset: 0; z-index: 9600; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; color: #fff; background: #03070a; font-family: inherit; overflow: hidden; -webkit-tap-highlight-color: transparent; }
.hfl.minimizada { display: none; }
.hfl-fundo { position: absolute; inset: -40px; background: var(--foto, radial-gradient(120% 80% at 50% 20%, #0a4a63 0%, #04141c 55%, #020508 100%)) center / cover; filter: blur(36px) brightness(.42) saturate(1.2); transform: scale(1.12); }
.hfl::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(90% 60% at 50% 0%, rgba(0, 173, 238, .16), transparent 70%); }
.hfl-topo, .hfl-meio, .hfl-rodape { position: relative; z-index: 2; }
.hfl audio { display: none; }
.hfl-remoto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; background: #000; z-index: 0; }
.hfl-remoto[hidden] { display: none; }
.hfl-local { position: absolute !important; z-index: 3; bottom: calc(var(--hfl-rod, 150px) + 12px); right: 14px; width: min(104px, 26vw); aspect-ratio: 3 / 4; border-radius: 18px; object-fit: cover; background: #111; border: 2px solid rgba(255, 255, 255, .5); box-shadow: 0 12px 30px rgba(0, 0, 0, .5); transform: scaleX(-1); touch-action: none; }
.hfl-local[hidden] { display: none; }
/* Câmera desligada na chamada de vídeo (17/11/2026, pedido dele): no lugar da minha imagem fica a minha foto, como no WhatsApp. */
.hfl-eu { position: absolute; z-index: 3; bottom: calc(var(--hfl-rod, 150px) + 12px); right: 14px; width: min(104px, 26vw); aspect-ratio: 3 / 4; border-radius: 18px; overflow: hidden;
  display: grid; place-items: center; align-content: center; gap: 8px; background: #141a1f; border: 2px solid rgba(255, 255, 255, .5); box-shadow: 0 12px 30px rgba(0, 0, 0, .5); }
.hfl-eu[hidden] { display: none; }
.hfl-eu-ft { width: 58px; height: 58px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(135deg, #0a4a63, #00adee) center / cover; font-weight: 800; font-size: 19px; color: #fff; }
.hfl-eu-off { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 700; color: rgba(255, 255, 255, .78); }
.hfl-eu-off svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.hfl-topo { display: grid; grid-template-columns: 48px 1fr 48px; align-items: start; gap: 6px; padding: calc(env(safe-area-inset-top, 0px) + 12px) 12px 14px; background: linear-gradient(rgba(0, 0, 0, .55), transparent); }
.hfl-min { width: 46px; height: 46px; border-radius: 50%; border: 0; display: grid; place-items: center; background: rgba(255, 255, 255, .14); color: #fff; cursor: pointer; backdrop-filter: blur(10px); }
.hfl-min svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.hfl-cab { display: grid; justify-items: center; gap: 3px; text-align: center; min-width: 0; }
.hfl-cab b { font-size: 21px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hfl-cab small { font-size: 11.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #7fe0ff; }
.hfl-cab .hfl-sit { font-size: 14px; opacity: .9; font-variant-numeric: tabular-nums; }
.hfl-cripto { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; opacity: .72; }
.hfl-cripto svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2.2; }
.hfl-meio { display: grid; place-items: center; align-content: center; gap: 16px; padding: 0 20px; min-height: 0; overflow: hidden; }
.hfl-foto { position: relative; width: min(156px, 24vh); height: min(156px, 24vh); border-radius: 50%; background: #0b3a52 center / cover; display: grid; place-items: center; font-size: 52px; font-weight: 800;
  box-shadow: 0 0 0 6px rgba(0, 173, 238, .18), 0 0 0 14px rgba(0, 173, 238, .07), 0 20px 50px rgba(0, 0, 0, .5); }
.hfl.tocando .hfl-foto { animation: hflPulso 1.6s ease-out infinite; }
@keyframes hflPulso { 0% { box-shadow: 0 0 0 0 rgba(0, 173, 238, .5), 0 0 0 0 rgba(0, 173, 238, .25), 0 20px 50px rgba(0, 0, 0, .5); } 100% { box-shadow: 0 0 0 26px rgba(0, 173, 238, 0), 0 0 0 48px rgba(0, 173, 238, 0), 0 20px 50px rgba(0, 0, 0, .5); } }
.hfl.com-video .hfl-meio { visibility: hidden; }
.hfl.com-video .hfl-fundo { display: none; }
.hfl-outro { position: absolute; z-index: 3; max-width: calc(100% - 28px); overflow: hidden; text-overflow: ellipsis; left: 50%; top: calc(env(safe-area-inset-top, 0px) + 112px); transform: translateX(-50%); display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: 999px; background: rgba(0, 0, 0, .62); backdrop-filter: blur(10px); font-size: 13px; font-weight: 700; white-space: nowrap; border: 1px solid rgba(255, 255, 255, .14); }
.hfl-outro[hidden] { display: none; }
.hfl-outro svg { width: 16px; height: 16px; fill: none; stroke: #ff6b6b; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.hfl-aviso { max-width: 320px; font-size: 13px; line-height: 1.45; text-align: center; opacity: .82; }
.hfl-rodape { padding: 0 14px calc(env(safe-area-inset-bottom, 0px) + 18px); }
/* Telas baixas (celular pequeno, tela dividida, teclado aberto): a gavetinha nunca sai da tela. */
@media (max-height: 600px) { .hfl-aviso { display: none; } .hfl-topo { padding-bottom: 6px; } .hfl-rodape { padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 8px); } .hfl-outro { top: calc(env(safe-area-inset-top, 0px) + 86px); } }
@media (max-height: 460px) { .hfl-cripto, .hfl-cab small { display: none; } .hfl-meio { visibility: hidden; } }
.hfl-pipav { display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(127, 227, 255, .45); background: rgba(0, 0, 0, .5); color: #7fe3ff; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; }
.hfl-pipav[hidden] { display: none; }
/* Janelinha flutuante do app (MainActivity põe html.hf-pip): só o vídeo da outra pessoa (ou a foto e o tempo). */
html.hf-pip .hfl .hfl-topo, html.hf-pip .hfl .hfl-rodape, html.hf-pip .hfl .hfl-local, html.hf-pip .hfl .hfl-eu,
html.hf-pip .hfl .hfl-outro, html.hf-pip .hfl .hfl-aviso, html.hf-pip .hfl .hfl-pipav { display: none !important; }
html.hf-pip .hfl { grid-template-rows: minmax(0, 1fr); }
html.hf-pip .hfl .hfl-meio { grid-row: 1; display: grid; place-items: center; visibility: visible; }
html.hf-pip .hfl .hfl-foto { width: 46vmin; height: 46vmin; font-size: 18vmin; animation: none; }
.hfl-bts { display: flex; justify-content: center; align-items: flex-start; gap: 14px; flex-wrap: wrap; max-width: 420px; margin: 0 auto; padding: 18px 14px 16px; border-radius: 28px;
  background: rgba(14, 22, 28, .78); border: 1px solid rgba(255, 255, 255, .08); backdrop-filter: blur(16px); box-shadow: 0 18px 40px rgba(0, 0, 0, .4); }
.hfl-bt { display: grid; justify-items: center; gap: 7px; min-width: 64px; padding: 0; border: 0; background: none; color: #fff; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.hfl-bt i { display: grid; place-items: center; width: 58px; height: 58px; border-radius: 50%; background: rgba(255, 255, 255, .14); font-style: normal; transition: transform .12s, background .15s; }
.hfl-bt:active i { transform: scale(.92); }
.hfl-bt.off i { background: #fff; color: #05080b; }
.hfl-bt.on i { background: #00adee; color: #fff; }
.hfl-bt.fim i { background: #e5484d; } .hfl-bt.atender i { background: #22c55e; }
.hfl-bt[hidden] { display: none; }
.hfl-bt svg { width: 25px; height: 25px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.hfl-bt.fim svg { transform: rotate(135deg); }
/* Topo sempre em 3 colunas fixas: antes, com o Minimizar escondido (páginas com [hidden]{display:none!important}),
   o nome caía na 1ª coluna de 48 px e ficava espremido à esquerda. */
.hfl-min { grid-column: 1; } .hfl-cab { grid-column: 2; }
.hfl-min[hidden] { display: grid !important; visibility: hidden; }
/* Recebendo: arrastar para atender (direita) ou recusar (esquerda), como nos celulares; tocar nas pontas também vale. */
.hfl-entrada { display: grid; gap: 18px; justify-items: center; max-width: 420px; margin: 0 auto; }
.hfl-entrada[hidden], .hfl-bts[hidden] { display: none !important; }
.hfl-rapidos { display: flex; gap: 34px; justify-content: center; }
.hfl-rapido { display: grid; justify-items: center; gap: 6px; border: 0; background: none; color: #fff; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; padding: 0; opacity: .92; }
.hfl-rapido i { width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center; background: rgba(255, 255, 255, .13); backdrop-filter: blur(10px); }
.hfl-rapido.on i { background: #fff; color: #05080b; }
.hfl-rapido svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.hfl-desliza { --p: 0; position: relative; width: min(340px, calc(100vw - 32px)); height: 78px; border-radius: 999px; touch-action: none; user-select: none; -webkit-user-select: none;
  background: linear-gradient(90deg, rgba(229, 72, 77, calc(.15 + max(0, -1 * var(--p)) * .7)), rgba(255, 255, 255, .08) 50%, rgba(34, 197, 94, calc(.15 + max(0, var(--p)) * .7)));
  border: 1px solid rgba(255, 255, 255, .14); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); box-shadow: 0 16px 40px rgba(0, 0, 0, .4); }
.hfl-desliza .hfl-bt { position: absolute; top: 7px; min-width: 0; gap: 0; }
.hfl-desliza .hfl-bt i { width: 62px; height: 62px; }
.hfl-desliza .hfl-bt span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.hfl-desliza .hfl-bt.fim { left: 7px; } .hfl-desliza .hfl-bt.atender { right: 7px; }
.hfl-ds-dica { position: absolute; top: 50%; transform: translateY(-50%); font-size: 12.5px; font-weight: 700; color: rgba(255, 255, 255, .75); display: flex; align-items: center; gap: 2px; pointer-events: none; transition: opacity .15s; }
.hfl-ds-dica.esq { left: 74px; } .hfl-ds-dica.dir { right: 74px; }
.hfl-ds-dica svg:nth-child(2) { animation-delay: .15s; } .hfl-ds-dica svg:nth-child(3) { animation-delay: .3s; }
.hfl-ds-dica.esq svg:nth-child(1) { animation-delay: .3s; } .hfl-ds-dica.esq svg:nth-child(3) { animation-delay: 0s; }
.hfl-ds-dica svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; animation: hflSeta 1.4s ease-in-out infinite; }
.hfl-ds-dica.esq svg { animation-name: hflSetaE; }
@keyframes hflSeta { 0%, 100% { transform: translateX(0); opacity: .4; } 50% { transform: translateX(4px); opacity: 1; } }
@keyframes hflSetaE { 0%, 100% { transform: translateX(0); opacity: .4; } 50% { transform: translateX(-4px); opacity: 1; } }
.hfl-ds-bola { position: absolute; left: 50%; top: 7px; width: 62px; height: 62px; margin-left: -31px; border-radius: 50%; display: grid; place-items: center; cursor: grab;
  background: #fff; color: #0a8fd0; box-shadow: 0 8px 22px rgba(0, 0, 0, .35); touch-action: none; will-change: transform; pointer-events: none; }
.hfl-desliza { cursor: grab; }
.hfl-desliza.segurando { cursor: grabbing; }
.hfl-desliza.segurando .hfl-ds-bola { box-shadow: 0 0 0 8px rgba(255, 255, 255, .14), 0 10px 26px rgba(0, 0, 0, .45); }
.hfl-ds-dica svg { animation: none !important; }
.hfl-ds-bola svg { width: 28px; height: 28px; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
.hfl.tocando .hfl-ds-bola:not(.mexendo) svg { animation: hflTreme 1.6s ease-in-out infinite; }
@keyframes hflTreme { 0%, 60%, 100% { transform: rotate(0); } 65% { transform: rotate(-14deg); } 70% { transform: rotate(14deg); } 75% { transform: rotate(-10deg); } 80% { transform: rotate(10deg); } 85% { transform: rotate(0); } }
.hfl-ds-bola.p-ok { color: #16a34a; } .hfl-ds-bola.p-fim { color: #e5484d; }
.hfl-ds-bola.p-fim svg { transform: rotate(135deg); }
.hfl-ds-ajuda { width: min(340px, calc(100vw - 32px)); display: grid; grid-template-columns: 76px 1fr 76px; align-items: center; margin-top: -8px; font-size: 12px; text-align: center; }
.hfl-ds-ajuda span { opacity: .6; } .hfl-ds-ajuda .fim, .hfl-ds-ajuda .ok { opacity: 1; font-weight: 800; font-size: 12.5px; }
.hfl-ds-ajuda .fim { color: #ff8a8d; } .hfl-ds-ajuda .ok { color: #6ee7a0; }
/* Respostas rápidas (recusar e mandar uma mensagem) */
.hfl-msgs { position: absolute; z-index: 5; left: 0; right: 0; bottom: 0; padding: 10px 14px calc(env(safe-area-inset-bottom, 0px) + 16px); border-radius: 24px 24px 0 0;
  background: rgba(14, 22, 28, .97); border-top: 1px solid rgba(255, 255, 255, .1); box-shadow: 0 -18px 40px rgba(0, 0, 0, .45); animation: hflSobe .2s ease-out; }
@keyframes hflSobe { from { transform: translateY(30px); opacity: 0; } }
.hfl-msgs h3 { margin: 6px 4px 10px; font-size: 15px; }
.hfl-msgs button { display: block; width: 100%; text-align: left; padding: 14px 14px; margin: 0 0 6px; border: 0; border-radius: 14px; background: rgba(255, 255, 255, .07); color: #fff; font: inherit; font-size: 14.5px; cursor: pointer; }
.hfl-msgs button:active { background: rgba(255, 255, 255, .14); }
.hfl-msgs .cancelar { text-align: center; background: none; color: #7fe0ff; font-weight: 700; }
/* ---------- Gavetinha dos controles (19/12/2026, pedido do dono: compacta, puxa e abre) ----------
   Fechada: uma barra de vidro baixa só com os ícones e o Encerrar em pílula vermelha; a alça em cima.
   Puxar para cima (ou tocar na alça): abre com os nomes, a qualidade da conexão e as opções extras.
   Puxar para baixo: fecha. A escolha fica para as próximas ligações da aba (sessionStorage). */
.hfl-bts.gav { display: block; max-width: 440px; padding: 6px 10px 12px; border-radius: 30px; background: rgba(10, 16, 21, .72);
  border: 1px solid rgba(255, 255, 255, .09); box-shadow: 0 18px 44px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .06);
  touch-action: none; user-select: none; -webkit-user-select: none; transition: transform .22s cubic-bezier(.2, .8, .2, 1); }
.hfl-bts.gav.arrastando { transition: none; }
.hfl-alca { display: grid; place-items: center; width: 100%; height: 22px; margin: 0 0 4px; padding: 0; border: 0; background: none; cursor: grab; color: rgba(255, 255, 255, .5); }
.hfl-alca::before { content: ""; width: 38px; height: 4px; border-radius: 4px; background: currentColor; transition: width .2s, background .2s; }
.hfl-alca:hover::before, .hfl-bts.gav.arrastando .hfl-alca::before { width: 48px; background: #7fe0ff; }
.hfl-alca:focus-visible { outline: 2px solid #00adee; outline-offset: 2px; border-radius: 10px; }
.hfl-linha { display: flex; justify-content: space-around; align-items: flex-start; gap: 6px; }
.hfl-linha > .hfl-bt { flex: 1 1 0; min-width: 0; max-width: 82px; gap: 6px; }
.hfl-linha > .hfl-bt i { width: 50px; height: 50px; background: rgba(255, 255, 255, .1); }
.hfl-linha > .hfl-bt.on i { background: #00adee; }
.hfl-linha > .hfl-bt.off i { background: #fff; }
.hfl-linha > .hfl-bt.fim { flex: 1.35 1 0; max-width: 104px; }
.hfl-linha > .hfl-bt.fim i { width: 100%; max-width: 88px; border-radius: 25px; background: linear-gradient(180deg, #f0565b, #d73a40); box-shadow: 0 8px 20px rgba(229, 72, 77, .35); }
.hfl-linha > .hfl-bt span { font-size: 11.5px; line-height: 1.15; text-align: center; overflow-wrap: anywhere; font-weight: 700; }
/* fechada: só os ícones (o nome continua para o leitor de tela) */
.hfl-bts.gav:not(.aberta) .hfl-linha > .hfl-bt span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.hfl-gav-mais { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows .26s ease, opacity .2s ease; }
.hfl-bts.gav.aberta .hfl-gav-mais { grid-template-rows: 1fr; opacity: 1; }
.hfl-gav-mais > div { min-height: 0; overflow: hidden; }
.hfl-gav-sep { height: 1px; margin: 14px 6px 12px; background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .14), transparent); }
.hfl-conexao { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 0 0 12px; font-size: 12.5px; color: rgba(255, 255, 255, .78); font-variant-numeric: tabular-nums; }
.hfl-sinal { display: inline-flex; align-items: flex-end; gap: 2px; height: 13px; }
.hfl-sinal i { width: 3px; border-radius: 2px; background: rgba(255, 255, 255, .25); }
.hfl-sinal i:nth-child(1) { height: 5px; } .hfl-sinal i:nth-child(2) { height: 9px; } .hfl-sinal i:nth-child(3) { height: 13px; }
.hfl-conexao[data-n="3"] .hfl-sinal i, .hfl-conexao[data-n="2"] .hfl-sinal i:nth-child(-n+2), .hfl-conexao[data-n="1"] .hfl-sinal i:first-child { background: #3ddc84; }
.hfl-conexao[data-n="1"] .hfl-sinal i:first-child { background: #ffb020; }
.hfl-conexao b { color: #fff; }
.hfl-extras { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; }
.hfl-extra { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 42px; padding: 0 12px; border: 1px solid rgba(255, 255, 255, .1); border-radius: 14px;
  background: rgba(255, 255, 255, .06); color: #fff; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.hfl-extra:active { background: rgba(255, 255, 255, .14); }
.hfl-extra[aria-pressed="true"] { border-color: rgba(0, 173, 238, .6); background: rgba(0, 173, 238, .16); color: #bfefff; }
.hfl-extra[hidden] { display: none; }
.hfl-extra svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@media (prefers-reduced-motion: reduce) { .hfl-bts.gav, .hfl-gav-mais { transition: none; } }
/* Com a tela da ligação aberta, os avisos da página (mensagem nova, "salvo"...) não ficam por cima dos botões dela. */
html:has(.hfl:not(.minimizada)) :is(.toast, .vt-toast, .cm-toast, .ad-toast, .hf-novas) { display: none !important; }
.hfl-saidas { z-index: 30; background: #0e161c; }
.hfl-saidas button { display: flex; align-items: center; gap: 12px; }
.hfl-saidas button.cancelar { justify-content: center; }
.hfl-saidas button svg { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.hfl-saidas button .nm { flex: 1; } .hfl-saidas button .ok { color: #00adee; opacity: 0; } .hfl-saidas button[aria-checked="true"] .ok { opacity: 1; }
.hfl-saidas button[aria-checked="true"] { background: rgba(0, 173, 238, .16); }
.hfl-bt.saida.mais i::after { content: ""; position: absolute; right: 6px; bottom: 6px; width: 7px; height: 7px; border-radius: 50%; background: currentColor; opacity: .75; }
.hfl-bt.saida i { position: relative; }
.hfl.recebendo .hfl-aviso { display: none; }
@media (prefers-reduced-motion: reduce) { .hfl.tocando .hfl-foto { animation: none; } .hfl-ds-dica svg, .hfl.tocando .hfl-ds-bola svg { animation: none !important; } }`;
let cssOk = false;
function css() { if (cssOk) return; cssOk = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const SVG = {
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
  micOff: '<path d="M3 3l18 18M9 9v2a3 3 0 005 2.2M15 9.3V6a3 3 0 00-6-.3M5.5 11a6.5 6.5 0 0010.6 5M18.5 11a6.4 6.4 0 01-.6 2.7M12 17.5V21"/>',
  cam: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/>',
  camOff: '<path d="M3 3l18 18M8 6h5.5A2.5 2.5 0 0116 8.5V11l5-3v9l-3.5-2M16 16v-.5a2.5 2.5 0 01-2.5 2.5h-8A2.5 2.5 0 013 15.5v-7A2.5 2.5 0 015 6.1"/>',
  virar: '<path d="M4 9a8 8 0 0114-3l2 2M20 15a8 8 0 01-14 3l-2-2M20 4v4h-4M4 20v-4h4"/>',
  minimizar: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  msg: '<path d="M4 5.5h16v10H9l-5 4z"/>',
  sino: '<path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15zM10 20a2 2 0 004 0"/>',
  sinoOff: '<path d="M3 3l18 18M8.5 5.6A6 6 0 0118 11v4M6 11v5.5L4.5 18H17M10 20a2 2 0 004 0"/>',
  alto: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
  bluetooth: '<path d="M7 7.5l10 9-5 4.5V3l5 4.5-10 9"/>',
  fone: '<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3.5" y="14" width="4" height="6.5" rx="1.5"/><rect x="16.5" y="14" width="4" height="6.5" rx="1.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  previa: '<rect x="3" y="5" width="18" height="14" rx="3"/><rect x="12" y="11" width="6.5" height="5.5" rx="1.5"/>',
  site: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.6h.01M10 6.6h.01"/>',
  seta: '<path d="M9 6l6 6-6 6"/>', setaE: '<path d="M15 6l-6 6 6 6"/>'
};
const svg = (nome) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[nome]}</svg>`;
function botao(cls, icone, rotulo, fn) {
  const b = el("button", "hfl-bt " + cls); b.type = "button"; b.setAttribute("aria-label", rotulo);
  const i = el("i"); i.innerHTML = svg(icone); b.append(i, el("span", null, rotulo));
  b.addEventListener("click", fn); return b;
}
function trocarBotao(b, icone, rotulo) { b.querySelector("i").innerHTML = svg(icone); b.lastChild.textContent = rotulo; b.setAttribute("aria-label", rotulo); }
// Nome e sobrenome (pula da/de/dos): "Bianca suelane da Silva Dantas" → "Bianca Dantas" (o nome inteiro cortava no topo).
const nomeCurto = (n) => { const ps = String(n || "").trim().split(/\s+/).filter(Boolean); return ps.length <= 2 ? ps.join(" ") : `${ps[0]} ${ps[ps.length - 1]}`; };
const iniciais = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase();
const relogio = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); const mm = String(Math.floor(s / 60) % 60).padStart(2, "0"), ss = String(s % 60).padStart(2, "0"); return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`; };

// Tela da chamada (a mesma para quem liga e para quem recebe).
function montarTela({ nome, foto, tipo, recebendo }) {
  css();
  foto = fotoSegura(foto);
  const t = el("div", "hfl tocando"); t.setAttribute("role", "dialog"); t.setAttribute("aria-modal", "true"); t.setAttribute("aria-label", `Chamada com ${nome}`);
  t.dataset.semVoltar = "1";
  const fundo = el("div", "hfl-fundo"); if (foto) fundo.style.setProperty("--foto", `url("${foto}")`);
  const remoto = el("video", "hfl-remoto"); remoto.autoplay = true; remoto.playsInline = true; remoto.muted = true; remoto.hidden = true; // o som vai pelo <audio>
  const somRemoto = el("audio"); somRemoto.autoplay = true; somRemoto.volume = 1; somRemoto.muted = false;
  const local = el("video", "hfl-local"); local.autoplay = true; local.playsInline = true; local.muted = true; local.hidden = true; // aparece com a câmera ligada
  // Minha foto no lugar da minha imagem quando a câmera está desligada (só na chamada de vídeo).
  const eu = el("div", "hfl-eu"); eu.hidden = true; eu.setAttribute("aria-label", "Sua câmera está desligada");
  const euFt = el("div", "hfl-eu-ft"); const euOff = el("span", "hfl-eu-off"); euOff.innerHTML = svg("camOff"); euOff.append("Câmera off");
  eu.append(euFt, euOff);
  const meuUid = auth()?.currentUser?.uid;
  if (meuUid) nomeDe(meuUid).then((q) => (q.depois || Promise.resolve(q))).then((q) => { if (q?.foto) { euFt.style.backgroundImage = `url("${q.foto}")`; euFt.textContent = ""; } else euFt.textContent = iniciais(q?.nome || "Você"); }).catch(() => {});
  const topo = el("div", "hfl-topo");
  const bMin = el("button", "hfl-min"); bMin.type = "button"; bMin.innerHTML = svg("minimizar"); bMin.setAttribute("aria-label", "Minimizar a ligação"); bMin.title = "Minimizar"; bMin.hidden = true;
  const cab = el("div", "hfl-cab");
  const rotTipo = el("small", null, tipo === "video" ? "Chamada de vídeo" : "Chamada de voz");
  const nomeEl = el("b", null, nomeCurto(nome)); nomeEl.title = nome;
  const situacao = el("span", "hfl-sit", recebendo ? "Chamando você…" : "Chamando…");
  const cripto = el("span", "hfl-cripto"); cripto.innerHTML = svg("cadeado"); cripto.append("Criptografada de aparelho a aparelho");
  // App com a janelinha flutuante desligada nas configurações (Xiaomi/Samsung): atalho para ligar (só na chamada de vídeo).
  const pipAv = el("button", "hfl-pipav", "Janelinha flutuante desligada · Ativar"); pipAv.type = "button"; pipAv.hidden = true;
  pipAv.addEventListener("click", () => { try { pluginNotif()?.ajustePip?.(); } catch {} });
  cab.append(rotTipo, nomeEl, situacao, cripto, pipAv);
  topo.append(bMin, cab, el("span"));
  const outro = el("div", "hfl-outro"); outro.hidden = true; outro.setAttribute("role", "status");
  const meio = el("div", "hfl-meio"); const ft = el("div", "hfl-foto");
  if (foto) ft.style.backgroundImage = `url("${foto}")`; else ft.textContent = iniciais(nome);
  const aviso = el("p", "hfl-aviso", "Ligação pelo Help Floripa: nada é gravado. Não passe senhas nem códigos por ligação.");
  meio.append(ft, aviso);
  const rodape = el("div", "hfl-rodape"); const bts = el("div", "hfl-bts"); rodape.appendChild(bts);
  if (recebendo) t.classList.add("recebendo");
  t.append(fundo, remoto, somRemoto, local, eu, topo, outro, meio, rodape);
  document.body.appendChild(t);
  // A minha imagem fica logo acima da gavetinha (embaixo à direita), sem tampar o nome e os avisos.
  const medirRod = () => t.style.setProperty("--hfl-rod", rodape.offsetHeight + "px");
  try { new ResizeObserver(medirRod).observe(rodape); } catch { medirRod(); }
  return { t, remoto, somRemoto, local, eu, situacao, bts, aviso, outro, bMin, nome, foto, ft, nomeEl, fundo, rodape, pipAv };
}

// Tela de quem RECEBE: Mensagem · Silenciar o toque em cima e, embaixo, a bola para arrastar: direita atende,
// esquerda recusa (passou de 62% do caminho = vale; menos que isso a bola volta). As pontas também são botões
// (tocar nelas atende/recusa), para quem usa leitor de tela ou mouse.
function montarEntrada(tela, { video, aoAtender, aoRecusar, aoMensagem, aoSilenciar }) {
  const caixa = el("div", "hfl-entrada");
  const rapidos = el("div", "hfl-rapidos");
  const rapido = (icone, rotulo, fn) => { const b = el("button", "hfl-rapido"); b.type = "button"; b.setAttribute("aria-label", rotulo); const i = el("i"); i.innerHTML = svg(icone); b.append(i, el("span", null, rotulo)); b.addEventListener("click", () => fn(b)); return b; };
  const bMsg = rapido("msg", "Mensagem", () => aoMensagem());
  const bSil = rapido("sinoOff", "Silenciar", (b) => { aoSilenciar(); b.classList.add("on"); b.lastChild.textContent = "Silenciado"; b.disabled = true; });
  rapidos.append(bMsg, bSil);
  const trilho = el("div", "hfl-desliza"); trilho.setAttribute("role", "group"); trilho.setAttribute("aria-label", "Arraste para a direita para atender ou para a esquerda para recusar");
  const bFim = botao("fim", "tel", "Recusar", () => aoRecusar());
  const bOk = botao("atender", video ? "cam" : "tel", "Atender", () => aoAtender());
  const dE = el("span", "hfl-ds-dica esq"); dE.innerHTML = svg("setaE") + svg("setaE") + svg("setaE");
  const dD = el("span", "hfl-ds-dica dir"); dD.innerHTML = svg("seta") + svg("seta") + svg("seta");
  const bola = el("div", "hfl-ds-bola"); bola.innerHTML = svg(video ? "cam" : "tel"); bola.setAttribute("aria-hidden", "true");
  trilho.append(bFim, dE, bola, dD, bOk);
  const ajuda = el("div", "hfl-ds-ajuda"); ajuda.append(el("span", "fim", "Recusar"), el("span", null, "Arraste para o lado"), el("span", "ok", "Atender"));
  caixa.append(rapidos, trilho, ajuda);
  tela.rodape.insertBefore(caixa, tela.bts); tela.bts.hidden = true;
  // Arrastar a bola (12/11/2026, refeito): o dedo pode começar em QUALQUER ponto do trilho (antes só na bola de 62 px), o
  // movimento é ouvido na janela inteira (não se perde se o dedo sair do trilho nem se o navegador recusar a captura) e
  // tem reserva com toque (navegadores antigos). Volta, conclusão e as setas são animadas quadro a quadro
  // (requestAnimationFrame): funcionam mesmo com "remover animações" ligado no celular, que zera transições do CSS.
  let arr = null, feito = false, xAtual = 0, animando = 0, limpar = () => {};
  trilho.dataset.semDeslizar = ""; tela.t.dataset.semDeslizar = ""; tela.t.dataset.semPuxar = ""; // nem a troca de abas nem o "puxar" pegam esse gesto
  const max = () => Math.max(40, trilho.clientWidth / 2 - 38);
  const pos = (x) => {
    xAtual = x; bola.style.transform = `translateX(${x}px)`;
    const p = Math.max(-1, Math.min(1, x / max())); trilho.style.setProperty("--p", p.toFixed(3));
    bola.classList.toggle("p-ok", p > .25); bola.classList.toggle("p-fim", p < -.25);
    dE.style.opacity = dD.style.opacity = String(1 - Math.min(1, Math.abs(p) * 2));
  };
  const animar = (de, para, ms, mola, fim) => {
    const id = ++animando, t0 = performance.now();
    const passo = (t) => {
      if (id !== animando) return;
      const k = Math.min(1, (t - t0) / ms);
      // mola: passa um pouco do ponto e volta (como os celulares); senão, suave no fim
      const e = mola ? 1 - Math.cos(k * Math.PI * 2.2) * Math.exp(-5 * k) : 1 - Math.pow(1 - k, 3);
      pos(de + (para - de) * e);
      if (k < 1) requestAnimationFrame(passo); else { pos(para); fim?.(); }
    };
    requestAnimationFrame(passo);
  };
  const comecar = (x, id) => {
    if (feito) return;
    animando++; arr = { x0: x - xAtual, id };
    bola.classList.add("mexendo"); trilho.classList.add("segurando");
    try { navigator.vibrate?.(8); } catch {}
  };
  const mover = (x) => { if (arr) pos(Math.max(-max(), Math.min(max(), x - arr.x0))); };
  const soltar = (x) => {
    if (!arr) return;
    const xs = Math.max(-max(), Math.min(max(), x - arr.x0)); arr = null;
    bola.classList.remove("mexendo"); trilho.classList.remove("segurando");
    const p = xs / max();
    if (Math.abs(p) >= .55) {
      feito = true; try { navigator.vibrate?.(25); } catch {}
      animar(xs, p > 0 ? max() : -max(), 140, false, () => (p > 0 ? aoAtender : aoRecusar)());
      return;
    }
    animar(xs, 0, 420, true);
  };
  if (window.PointerEvent) {
    trilho.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || e.target.closest(".hfl-bt")) return; // os botões das pontas continuam sendo toques
      e.preventDefault(); comecar(e.clientX, e.pointerId);
      try { trilho.setPointerCapture(e.pointerId); } catch {}
    });
    const moveP = (e) => { if (arr && e.pointerId === arr.id) { e.preventDefault(); mover(e.clientX); } };
    const fimP = (e) => { if (arr && e.pointerId === arr.id) soltar(e.clientX); };
    addEventListener("pointermove", moveP, { capture: true, passive: false });
    addEventListener("pointerup", fimP, true); addEventListener("pointercancel", fimP, true);
    limpar = () => { removeEventListener("pointermove", moveP, { capture: true }); removeEventListener("pointerup", fimP, true); removeEventListener("pointercancel", fimP, true); };
  } else {
    trilho.addEventListener("touchstart", (e) => { if (e.target.closest(".hfl-bt")) return; comecar(e.touches[0].clientX, "t"); }, { passive: true });
    trilho.addEventListener("touchmove", (e) => { if (arr) { e.preventDefault(); mover(e.touches[0].clientX); } }, { passive: false });
    trilho.addEventListener("touchend", (e) => soltar(e.changedTouches[0].clientX));
    trilho.addEventListener("touchcancel", (e) => soltar(e.changedTouches[0].clientX));
  }
  // Setas que "andam" mostrando para onde arrastar (por quadro: não dependem das animações do sistema).
  let fase = 0;
  const setas = () => {
    if (!caixa.isConnected) return;
    if (!arr && !feito) {
      fase = (fase + 1) % 90;
      [...dD.children].forEach((s, i) => { const k = (Math.sin((fase / 90) * Math.PI * 2 - i * .9) + 1) / 2; s.style.opacity = String(.3 + k * .7); s.style.transform = `translateX(${k * 4}px)`; });
      [...dE.children].forEach((s, i) => { const k = (Math.sin((fase / 90) * Math.PI * 2 - (2 - i) * .9) + 1) / 2; s.style.opacity = String(.3 + k * .7); s.style.transform = `translateX(${-k * 4}px)`; });
    }
    requestAnimationFrame(setas);
  };
  requestAnimationFrame(setas);
  return {
    // Atendeu: some a entrada e aparecem os controles da ligação (no mesmo cartão de quem ligou).
    fechar() { limpar(); caixa.remove(); tela.bts.hidden = false; },
    travar() { feito = true; trilho.style.pointerEvents = "none"; bMsg.disabled = true; }
  };
}

// Responder com uma mensagem pronta, sem recusar (vai para a conversa, como nos celulares). Só nas conversas do site.
const RESPOSTAS = ["Não posso falar agora. Te ligo daqui a pouco.", "Agora não consigo atender. Pode mandar mensagem?", "Estou dirigindo, já te retorno.", "Estou numa reunião, falo com você depois."];
function escolherResposta(tela) {
  return new Promise((ok) => {
    const f = el("div", "hfl-msgs"); f.setAttribute("role", "dialog"); f.setAttribute("aria-label", "Responder com uma mensagem");
    f.appendChild(el("h3", null, "Responder com uma mensagem"));
    const sair = (v) => { f.remove(); ok(v); };
    RESPOSTAS.forEach((r) => { const b = el("button", null, r); b.type = "button"; b.addEventListener("click", () => sair(r)); f.appendChild(b); });
    const c = el("button", "cancelar", "Voltar"); c.type = "button"; c.addEventListener("click", () => sair(null)); f.appendChild(c);
    tela.t.appendChild(f);
  });
}
async function mandarResposta(conv, eu, texto) {
  const fb = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  const { comRitmo } = await import("./ritmo.js?v=8");
  const f = { ...fb, db: db() };
  const ref = doc(db(), "conversas", conv);
  // Ligação do chat da equipe (equipe_dm) não tem conversa do site: antes a tela dizia "mensagem enviada" sem enviar nada.
  if (!(await getDoc(ref)).exists()) throw new Error("sem-conversa");
  await comRitmo(f, eu, "msg", (lote) => { lote.set(doc(collection(db(), "conversas", conv, "mensagens")), { remetenteId: eu, texto, criadoEm: serverTimestamp() });
    lote.set(ref, { ultimaMensagem: texto.slice(0, 120), ultimaMensagemRemetenteId: eu, atualizadoEm: serverTimestamp(), vistoEm: { [eu]: serverTimestamp() }, falaram: { [eu]: true } }, { merge: true }); }); // o resumo vai no mesmo envio da mensagem (as regras conferem)
}

// Junta os caminhos (ICE) no próprio SDP antes de mandar, por até "ms": assim a outra ponta recebe os caminhos JUNTO com a
// oferta/resposta, mesmo que a escuta dos candidatos falhe ou o outro aparelho esteja com uma versão antiga do site
// (09/11/2026: quem ligava com o app aberto há horas ficava preso em "Conectando…" quando a outra pessoa atendia).
// Os caminhos continuam indo também um a um pela subcoleção (os que chegam depois).
// Espera os caminhos (ICE) entrarem na oferta/resposta. Com o caminho pela internet (srflx) já achado, segue 250 ms
// depois (antes esperava o tempo todo: "Conectando…" ficava 2,5 s na tela de quem atende); os que chegarem depois vão
// pela lista de candidatos.
function esperarCaminhos(pc, ms) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((ok) => {
    const t0 = Date.now(); let t2 = null;
    const t = setTimeout(fim, ms);
    function fim() { clearTimeout(t); clearTimeout(t2); pc.removeEventListener("icegatheringstatechange", ver); pc.removeEventListener("icecandidate", cand); ok(); }
    function ver() { if (pc.iceGatheringState === "complete") fim(); }
    function cand(e) { if (!t2 && / typ srflx/.test(e.candidate?.candidate || "")) t2 = setTimeout(fim, Math.max(250, 300 - (Date.now() - t0))); }
    pc.addEventListener("icegatheringstatechange", ver);
    pc.addEventListener("icecandidate", cand);
  });
}
const sdpDe = (pc, d) => { const l = pc.localDescription; return l?.sdp && l.sdp.length <= 30000 ? { type: l.type, sdp: l.sdp } : { type: d.type, sdp: d.sdp }; };

// Campainha: tom curto repetido (WebAudio) + vibração; para quando atende, recusa ou some.
function campainha(recebendo) {
  let ctx = null, timer = null;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  // Num quadro que ainda não recebeu toque o navegador cria o som "suspenso": tenta liberar (e de novo a cada toque).
  const liberar = () => { try { if (ctx?.state === "suspended") ctx.resume().catch(() => {}); } catch {} };
  liberar(); addEventListener("pointerdown", liberar, true);
  // Quem recebe (23/12/2026, relato do dono: "parece o despertador"): os dois bipes agudos viraram uma melodia macia de sinos.
  const nota = (hz, t, vol, dur) => {
    [[1, 1], [2, .28], [3, .08]].forEach(([k, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = hz * k; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / k ** .5);
      o.start(t); o.stop(t + dur + 0.05);
    });
  };
  const tocar = () => {
    liberar();
    // Vibrar só depois de algum toque na página (sem isso o navegador recusa e anota erro no console).
    if (recebendo && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate([400, 200, 400]);
    if (!ctx) return;
    const t0 = ctx.currentTime;
    if (recebendo) { [[523.25, 0], [659.25, .16], [783.99, .32], [1046.5, .48], [783.99, .8], [880, .96]].forEach(([hz, d]) => nota(hz, t0 + d, .15, .75)); return; }
    [0, 0.45].forEach((d) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 440; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.08, t0 + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.35);
      o.start(t0 + d); o.stop(t0 + d + 0.4);
    });
  };
  tocar(); timer = setInterval(tocar, recebendo ? 2600 : 3000);
  // Devolve a promessa do fechamento: quem atende espera o som da campainha soltar o alto-falante ANTES de pedir o
  // microfone (no Android, o som da campainha ainda aberto deixava a voz de quem ligou mais baixa para quem atende).
  let fechou = null;
  return () => { if (fechou) return fechou; clearInterval(timer); removeEventListener("pointerdown", liberar, true); try { navigator.vibrate?.(0); } catch {}
    fechou = (async () => { try { if (ctx && ctx.state !== "closed") await ctx.close(); } catch {} })(); return fechou; };
}

function erroMidia(e, tipo) {
  if (e?.name === "NotAllowedError") return tipo === "video" ? "Libere a câmera e o microfone para fazer a chamada de vídeo." : "Libere o microfone para fazer a ligação.";
  if (e?.name === "NotFoundError") return tipo === "video" ? "Não encontramos câmera ou microfone neste aparelho." : "Não encontramos microfone neste aparelho.";
  return "Não foi possível usar o microfone/câmera agora.";
}
// Câmera: 720p a 30 quadros e foco/exposição/balanço de branco automáticos e contínuos onde o aparelho deixa (antes a
// câmera ficava com o foco travado em alguns Android e a imagem "não focava").
const VIDEO = (frente) => ({ facingMode: frente ? "user" : "environment", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } });
async function ajustarCamera(track) {
  try {
    const c = track?.getCapabilities?.() || {}, adv = {};
    if (c.focusMode?.includes("continuous")) adv.focusMode = "continuous";
    if (c.exposureMode?.includes("continuous")) adv.exposureMode = "continuous";
    if (c.whiteBalanceMode?.includes("continuous")) adv.whiteBalanceMode = "continuous";
    if (Object.keys(adv).length) await track.applyConstraints({ advanced: [adv] });
  } catch {}
}
const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const pedirMidia = async (tipo, frente = true) => {
  const m = await navigator.mediaDevices.getUserMedia({ audio: AUDIO, video: tipo === "video" ? VIDEO(frente) : false });
  m.getVideoTracks().forEach(ajustarCamera);
  return m;
};

// ---------- motor comum (os dois lados) ----------
// ctx: a chamada (tela, tipo, estado do outro lado). quemLiga: cria a oferta.
function iniciarConexao(ref, eu, ctx, midia, turn = [], quemLiga = false) {
  const tela = ctx.tela, tipo = ctx.tipo;
  const pc = new RTCPeerConnection({ iceServers: [...ICE.stun, ...ICE.turn, ...turn] });
  midia.getTracks().forEach((tr) => pc.addTrack(tr, midia));
  // Ligação de voz já nasce com um lugar para vídeo (sem câmera): assim dá para ligar a câmera no meio da ligação sem
  // renegociar pelo banco (replaceTrack). Quem atende abre o mesmo lugar nos dois sentidos (veja receber).
  if (tipo !== "video" && quemLiga) pc.addTransceiver("video", { direction: "sendrecv" });
  // Canal direto entre os aparelhos (não passa pelo banco): avisa quando um silencia o microfone ou liga/desliga a câmera.
  // "negotiated" com o mesmo id dos dois lados (um aparelho antigo sem o canal só não recebe os avisos).
  try {
    const canal = pc.createDataChannel("hf", { negotiated: true, id: 0 });
    canal.onopen = () => ctx.enviarEstado?.();
    canal.onmessage = (ev) => { try { const d = JSON.parse(ev.data); if (d?.t === "estado") { ctx.outro = { mic: d.mic !== false, cam: !!d.cam, fundo: !!d.fundo }; pintarOutro(ctx); } else if (d?.t === "fim") ctx.aoFimRemoto?.(); } catch {} };
    ctx.canal = canal;
  } catch {}
  if (tipo === "video") { tela.local.srcObject = midia; tela.local.hidden = false; }
  const remota = new MediaStream();
  ctx.remota = remota;
  // O som do outro lado vai SEMPRE pelo <audio> (o vídeo fica mudo): antes, na chamada de vídeo, o som ia pelo <video>
  // e ligar a câmera numa ligação de voz tocaria o som duas vezes. Alguns navegadores mandam a trilha sem a "stream".
  pc.ontrack = (ev) => {
    (ev.streams[0]?.getTracks() || [ev.track]).forEach((tr) => { if (tr && !remota.getTracks().includes(tr)) remota.addTrack(tr); });
    if (tela.somRemoto.srcObject !== remota) tela.somRemoto.srcObject = remota;
    tela.somRemoto.volume = 1; tela.somRemoto.muted = false;
    tela.somRemoto.play?.().catch(() => {}); // o autoplay sozinho falha no iPhone quando a trilha chega depois
    if (ev.track.kind === "video") {
      if (tela.remoto.srcObject !== remota) tela.remoto.srcObject = remota;
      ev.track.onunmute = () => pintarOutro(ctx);
      ev.track.onmute = () => pintarOutro(ctx);
      pintarOutro(ctx);
    }
  };
  // Candidatos: os meus vão para a subcoleção; os do outro lado entram na conexão.
  const fila = []; let pronto = false;
  // Para explicar uma falha: que caminhos este aparelho achou (host = rede local, srflx = internet pelo STUN,
  // relay = servidor de repasse/TURN) e se chegou algum do outro lado.
  const diag = { tipos: new Set(), remotos: 0 };
  pc.onicecandidate = (ev) => {
    if (!ev.candidate) return;
    const tipo = ev.candidate.type || (/ typ (\w+)/.exec(ev.candidate.candidate || "") || [])[1]; if (tipo) diag.tipos.add(tipo);
    const c = ev.candidate.toJSON(); const dados = { de: eu, c: { candidate: c.candidate, sdpMid: c.sdpMid ?? null, sdpMLineIndex: c.sdpMLineIndex ?? null }, em: serverTimestamp() };
    if (pronto) addDoc(collection(ref, "candidatos"), dados).catch(() => {}); else fila.push(dados);
  };
  const liberarFila = () => { pronto = true; fila.splice(0).forEach((d) => addDoc(collection(ref, "candidatos"), d).catch(() => {})); };
  const pendentes = []; let temRemota = false;
  // Ouvir os caminhos do outro lado. BUG ANTIGO (09/11/2026): quem ligava começava a ouvir ANTES de a chamada existir
  // no banco; a regra (que lê a chamada) recusava, a escuta morria calada e quem ligou NUNCA recebia os caminhos de
  // quem atendeu. No Wi-Fi às vezes conectava assim mesmo; no 4G/5G ficava em "Conectando…". Agora quem liga só começa
  // a ouvir depois de gravar a chamada (ouvirCandidatos), e uma escuta recusada tenta de novo (até 5 vezes).
  let pararCand = () => {}, tentativas = 0, parado = false;
  const ouvirCandidatos = () => {
    if (parado) return;
    pararCand = onSnapshot(collection(ref, "candidatos"), (s) => s.docChanges().forEach((ch) => {
      if (ch.type !== "added") return; const d = ch.doc.data(); if (d.de === eu || !d.c) return;
      diag.remotos++;
      if (temRemota) pc.addIceCandidate(d.c).catch(() => {}); else pendentes.push(d.c);
    }), (e) => {
      console.warn("[Chamada] caminhos do outro lado:", e?.code || e);
      if (!parado && ++tentativas <= 5) setTimeout(ouvirCandidatos, 600 * tentativas);
    });
  };
  const remotaPronta = () => { temRemota = true; pendentes.splice(0).forEach((c) => pc.addIceCandidate(c).catch(() => {})); };
  return { pc, liberarFila, remotaPronta, ouvirCandidatos, pararCand: () => { parado = true; pararCand(); }, diag, remota };
}

// O que a outra pessoa está fazendo: vídeo dela na tela quando a câmera está ligada (e chegando imagem), foto quando
// está desligada, e o aviso "Fulano silenciou o microfone" / "desligou a câmera".
function pintarOutro(ctx) {
  const tela = ctx.tela; if (!tela) return;
  const o = ctx.outro || {};
  const vid = ctx.remota?.getVideoTracks()[0];
  const camOutro = o.cam !== undefined ? o.cam : ctx.tipo === "video";
  const mostra = !!vid && camOutro && !vid.muted && ctx.conectado !== false;
  tela.remoto.hidden = !mostra;
  tela.t.classList.toggle("com-video", mostra);
  if (mostra) tela.remoto.play?.().catch(() => {});
  const primeiro = String(tela.nome || "").split(" ")[0] || "A pessoa";
  const avisos = [];
  if (o.mic === false) avisos.push(`${primeiro} silenciou o microfone`);
  else if (o.fundo) avisos.push(`${primeiro} saiu do app · a imagem volta quando voltar`);
  else if (ctx.tipo === "video" && o.cam === false) avisos.push(`${primeiro} desligou a câmera`);
  tela.outro.hidden = !avisos.length;
  tela.outro.innerHTML = avisos.length ? svg(o.mic === false ? "micOff" : "camOff") : "";
  if (avisos.length) tela.outro.append(avisos[0]);
  ctx.mini?.video(mostra ? ctx.remota : null);
}

// Botão da saída do som (app). Sem fone: toque troca entre Alto-falante e Telefone. Com fone Bluetooth/com fio: toque
// abre a lista (Fone · Alto-falante · Telefone) com a escolha marcada, como no telefone do celular.
// Vídeo começa no alto-falante, voz no telefone (fone conectado tem preferência, o Android avisa quando entra ou sai).
// Pelo telefone e com a câmera desligada, a tela apaga encostada no rosto (sensor de proximidade).
function saidaDoSom(ctx, camLigada) {
  const au = pluginAudio(); if (!au) return null;
  const tela = ctx.tela;
  let est = { rota: ctx.tipo === "video" ? "alto" : "fone", disponiveis: [] }, proxLigada = null, ocupadoRota = false;
  let iniciado = false; // só depois que o app aceitou começar (se falhou, o botão fica escondido e nada mais é pedido)
  const tem = (id) => est.disponiveis.some((d) => d.id === id);
  const externa = () => est.disponiveis.find((d) => d.id === "bluetooth" || d.id === "fio");
  const b = botao("saida", "alto", "Alto-falante", () => abrir());
  b.hidden = true;
  const pintar = () => {
    const ext = externa(), r = est.rota;
    // Sem telefone (tablet) e sem fone: só existe uma saída, não há o que escolher.
    b.hidden = !ext && !(tem("alto") && tem("fone"));
    b.classList.toggle("mais", !!ext);
    if (ext) {
      const nome = r === "bluetooth" || r === "fio" ? (est.disponiveis.find((d) => d.id === r)?.nome || NOME_SAIDA[r]) : NOME_SAIDA[r] || "Som";
      trocarBotao(b, ICONE_SAIDA[r] || "alto", r === "bluetooth" ? "Bluetooth" : r === "fio" ? "Fone" : r === "alto" ? "Alto-falante" : "Telefone");
      b.setAttribute("aria-label", `Saída do som: ${nome}. Tocar para escolher`); b.removeAttribute("aria-pressed");
      b.classList.toggle("on", r !== "fone");
    } else {
      trocarBotao(b, "alto", "Alto-falante");
      b.setAttribute("aria-pressed", r === "alto" ? "true" : "false");
      b.classList.toggle("on", r === "alto");
    }
    proximidade();
  };
  const proximidade = () => {
    if (!iniciado) return;
    const ligar = est.rota === "fone" && !camLigada() && !ctx.tela?.t.classList.contains("minimizada");
    if (ligar === proxLigada) return; proxLigada = ligar;
    Promise.resolve(au.proximidade?.({ ligar })).catch(() => {});
  };
  // O botão mostra a escolha da pessoa na hora. O Android leva até uns 2 s para assentar a saída e, nesse meio tempo, avisa a
  // de antes: o botão ligava e desligava sozinho (23/12/2026, relato do dono). Nesses segundos vale a escolha dela.
  let escolha = null, escolhaAte = 0;
  const receber = (e) => {
    if (!iniciado || atual !== ctx || !e || !Array.isArray(e.disponiveis)) return;
    const vale = escolha && Date.now() < escolhaAte && e.disponiveis.some((d) => d.id === escolha);
    est = { rota: vale ? escolha : e.rota, disponiveis: e.disponiveis }; pintar();
  };
  const ir = async (rota) => {
    if (rota === est.rota) return;
    escolha = rota; escolhaAte = Date.now() + 2500; est = { ...est, rota }; pintar();
    if (ocupadoRota) return; // a troca em andamento termina e aplica esta escolha em seguida
    ocupadoRota = true;
    try {
      let pedida;
      do { pedida = escolha; receber(await au.rota({ rota: pedida })); } while (pedida !== escolha && atual === ctx);
      // Assentou: confere a saída de verdade (se o celular não trocou, o botão mostra).
      setTimeout(() => { if (atual === ctx && Date.now() >= escolhaAte) Promise.resolve(au.estado?.()).then(receber).catch(() => {}); }, 2700);
    }
    catch {
      escolha = null; Promise.resolve(au.estado?.()).then(receber).catch(() => {}); tela.situacao.dataset.aviso = "Não foi possível trocar a saída do som"; setTimeout(() => delete tela.situacao.dataset.aviso, 2500); }
    finally { ocupadoRota = false; }
  };
  const abrir = () => {
    if (!externa()) return ir(est.rota === "alto" ? "fone" : "alto");
    if (tela.t.querySelector(".hfl-saidas")) return;
    const folha = el("div", "hfl-msgs hfl-saidas"); folha.setAttribute("role", "dialog"); folha.setAttribute("aria-label", "Saída do som");
    folha.appendChild(el("h3", null, "Saída do som"));
    const fechar = () => { folha.remove(); document.removeEventListener("pointerdown", fora, true); document.removeEventListener("keydown", esc, true); };
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); fechar(); } };
    const fora = (e) => { if (!folha.contains(e.target) && !b.contains(e.target)) fechar(); };
    const ordem = ["bluetooth", "fio", "alto", "fone"];
    for (const d of [...est.disponiveis].sort((x, y) => ordem.indexOf(x.id) - ordem.indexOf(y.id))) {
      const op = el("button"); op.type = "button"; op.setAttribute("role", "menuitemradio"); op.setAttribute("aria-checked", d.id === est.rota ? "true" : "false");
      op.innerHTML = svg(ICONE_SAIDA[d.id] || "alto"); op.append(el("span", "nm", d.nome || NOME_SAIDA[d.id] || d.id));
      const ok = el("span", "ok"); ok.innerHTML = svg("check"); op.appendChild(ok);
      op.addEventListener("click", () => { fechar(); ir(d.id); });
      folha.appendChild(op);
    }
    const canc = el("button", "cancelar", "Fechar"); canc.type = "button"; canc.addEventListener("click", fechar); folha.appendChild(canc);
    tela.t.appendChild(folha);
    document.addEventListener("pointerdown", fora, true); document.addEventListener("keydown", esc, true);
    ctx.fecharSaidas = fechar;
  };
  Promise.resolve(au.iniciar({ alto: ctx.tipo === "video" }))
    .then((e) => {
      // A ligação já acabou enquanto o app começava: devolve o som (só se não há outra ligação em andamento).
      if (atual !== ctx) { if (!atual) Promise.resolve(au.parar()).catch(() => {}); return; }
      iniciado = true; receber(e);
    })
    .catch(() => { b.hidden = true; });
  Promise.resolve(au.addListener?.("mudou", receber)).then((h) => { if (atual === ctx) ctx.audioOuvinte = h; else h?.remove?.(); }).catch(() => {});
  ctx.audioParar = () => { ctx.fecharSaidas?.(); try { ctx.audioOuvinte?.remove?.(); } catch {} ctx.audioOuvinte = null; Promise.resolve(au.parar()).catch(() => {}); };
  // O som da conversa começa quando conecta: aplica a saída de novo (o WebView pode ter mexido nela).
  ctx.audioReaplicar = () => { if (iniciado) Promise.resolve(au.reaplicar?.()).then(receber).catch(() => {}); };
  return {
    botao: b,
    // Ligou a câmera numa ligação pelo telefone: vai para o alto-falante (com o celular longe do rosto). Desligou: fica.
    camera(antes, agora) { if (!antes && agora && est.rota === "fone") ir("alto"); else proximidade(); },
    atualizar: proximidade
  };
}

// Gavetinha dos controles: fechada (só ícones) ou aberta (nomes, conexão e extras). Abre puxando para cima ou tocando na
// alça; fecha puxando para baixo. Os botões continuam tocáveis com ela fechada (o gesto começa fora deles ou na alça).
function montarGaveta(ctx, botoes, pintarControles) {
  const tela = ctx.tela, bts = tela.bts;
  let aberta = false; try { aberta = sessionStorage.getItem("hf-lig-gaveta") === "aberta"; } catch {}
  const alca = el("button", "hfl-alca"); alca.type = "button";
  const linha = el("div", "hfl-linha"); linha.append(...botoes);
  const mais = el("div", "hfl-gav-mais"); const dentro = el("div"); mais.appendChild(dentro);
  const conexao = el("div", "hfl-conexao"); conexao.setAttribute("role", "status");
  const sinal = el("span", "hfl-sinal"); sinal.append(el("i"), el("i"), el("i"));
  const txtCon = el("span", null, "Medindo a conexão…"); conexao.append(sinal, txtCon);
  const extra = (icone, rotulo, fn) => { const b = el("button", "hfl-extra"); b.type = "button"; b.innerHTML = svg(icone); b.append(rotulo); b.addEventListener("click", fn); return b; };
  const usarSite = extra("site", "Usar o app", () => { mudar(false); minimizar(ctx); });
  const previa = extra("previa", "Minha imagem", () => { ctx.semPrevia = !ctx.semPrevia; pintarControles(); });
  const extras = el("div", "hfl-extras"); extras.append(usarSite, previa);
  dentro.append(el("div", "hfl-gav-sep"), conexao, extras);
  bts.classList.add("gav"); bts.replaceChildren(alca, linha, mais);
  const mudar = (sim) => {
    aberta = sim;
    bts.classList.toggle("aberta", sim);
    alca.setAttribute("aria-expanded", sim ? "true" : "false");
    alca.setAttribute("aria-label", sim ? "Fechar as opções da ligação" : "Abrir as opções da ligação");
    mais.inert = !sim;
    try { sessionStorage.setItem("hf-lig-gaveta", sim ? "aberta" : "fechada"); } catch {}
    medir();
  };
  // Qualidade da conexão (só com a gavetinha aberta): tempo de ida e volta e se vai direto ou pelo servidor de repasse.
  let timer = null;
  const medir = () => {
    clearTimeout(timer);
    if (!aberta || atual !== ctx || !ctx.conexao) return;
    ctx.conexao.pc.getStats().then((st) => {
      let par = null; const cand = {};
      st.forEach((r) => { if (r.type === "candidate-pair" && r.state === "succeeded" && (r.nominated || r.selected) && (!par || (r.bytesReceived || 0) > (par.bytesReceived || 0))) par = r; if (r.type === "local-candidate") cand[r.id] = r; });
      if (!par) { conexao.dataset.n = "0"; txtCon.textContent = ctx.conectado ? "Conexão: medindo…" : "Conectando…"; return; }
      const rtt = Number(par.currentRoundTripTime) || 0, relay = cand[par.localCandidateId]?.candidateType === "relay";
      const n = rtt && rtt < 0.15 ? 3 : rtt < 0.35 ? 2 : 1;
      conexao.dataset.n = String(n);
      txtCon.replaceChildren(document.createTextNode("Conexão "), el("b", null, ["", "fraca", "boa", "ótima"][n]),
        document.createTextNode(` · ${relay ? "pelo servidor" : "direta"}${rtt ? ` · ${Math.round(rtt * 1000)} ms` : ""}`));
    }).catch(() => {}).finally(() => { if (aberta && atual === ctx) timer = setTimeout(medir, 3000); });
  };
  // Puxar: o dedo começa na alça ou num espaço vazio da gavetinha (não num botão).
  let y0 = null, dy = 0, t0 = 0, id = null, naAlca = false;
  const fim = (e) => {
    if (y0 == null || (e && e.pointerId !== id)) return;
    const v = dy / Math.max(1, Date.now() - t0), moveu = Math.abs(dy) > 6;
    bts.classList.remove("arrastando"); bts.style.transform = "";
    if (moveu) { if (dy < -28 || v < -0.4) mudar(true); else if (dy > 28 || v > 0.4) mudar(false); }
    // Toque parado na alça alterna (com o dedo "preso" na gavetinha o click não chega na alça).
    else if (naAlca && e?.type === "pointerup") mudar(!aberta);
    // A gavetinha cresce para cima: o "click" que o navegador manda depois deste toque cairia no botão que foi parar
    // embaixo do dedo (era o Alto-falante ligando sozinho ao abrir a gaveta). Ignora o click desse mesmo toque.
    if (moveu || naAlca) engolirAte = Date.now() + 500;
    y0 = null; dy = 0;
  };
  let engolirAte = 0;
  bts.addEventListener("click", (e) => {
    if (Date.now() < engolirAte && e.detail !== 0) { e.stopPropagation(); e.preventDefault(); engolirAte = 0; }
  }, true);
  bts.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || (e.target.closest(".hfl-bt, .hfl-extra") && !e.target.closest(".hfl-alca"))) return;
    y0 = e.clientY; dy = 0; t0 = Date.now(); id = e.pointerId; naAlca = !!e.target.closest(".hfl-alca");
    try { bts.setPointerCapture(e.pointerId); } catch {}
  });
  bts.addEventListener("pointermove", (e) => {
    if (y0 == null || e.pointerId !== id) return;
    dy = e.clientY - y0;
    if (Math.abs(dy) < 4) return;
    bts.classList.add("arrastando");
    // Resistência: anda menos que o dedo e só um pouco para o lado que não muda nada.
    const lim = aberta ? (dy > 0 ? 60 : 14) : (dy < 0 ? 60 : 14);
    bts.style.transform = `translateY(${Math.max(-lim, Math.min(lim, dy * 0.45))}px)`;
  });
  bts.addEventListener("pointerup", fim); bts.addEventListener("pointercancel", fim);
  // Teclado (Enter/Espaço na alça): o click vem sem ponteiro (detail 0).
  alca.addEventListener("click", (e) => { if (e.detail === 0) mudar(!aberta); });
  bts.addEventListener("keydown", (e) => { if (e.key === "Escape" && aberta) { e.stopPropagation(); mudar(false); alca.focus(); } });
  ctx.gaveta = {
    pintar(cam) { previa.hidden = !cam; previa.setAttribute("aria-pressed", ctx.semPrevia ? "false" : "true"); },
    abrir: () => mudar(true), fechar: () => mudar(false), parar: () => clearTimeout(timer)
  };
  mudar(aberta);
}

// Controles durante a chamada: Câmera · Silenciar · Virar (com a câmera ligada) · Encerrar, e Minimizar no topo.
// O estado (microfone e câmera) vai para o outro lado pelo canal direto.
function controles(ctx, encerrar) {
  const tela = ctx.tela, pc = ctx.conexao.pc, midiaRef = ctx.midia;
  tela.bts.replaceChildren();
  const micLigado = () => midiaRef.m.getAudioTracks()[0]?.enabled !== false;
  const camLigada = () => { const v = midiaRef.m.getVideoTracks()[0]; return !!v && v.readyState === "live" && v.enabled; };
  ctx.enviarEstado = () => { try { if (ctx.canal?.readyState === "open") ctx.canal.send(JSON.stringify({ t: "estado", mic: micLigado(), cam: camLigada(), fundo: !!ctx.fundoCam })); } catch {} };
  const senderVideo = () => pc.getTransceivers().find((t) => t.receiver?.track?.kind === "video" && t.sender && !t.stopped)?.sender
    || pc.getSenders().find((s) => s.track?.kind === "video");
  let frente = true, ocupadoCam = false, camAntes = null;
  const pintar = () => {
    const m = micLigado(), c = camLigada();
    if (camAntes !== null && camAntes !== c) saida?.camera(camAntes, c);
    camAntes = c;
    mic.classList.toggle("off", !m); trocarBotao(mic, m ? "mic" : "micOff", m ? "Silenciar" : "Mudo");
    cam.classList.toggle("on", c); trocarBotao(cam, c ? "cam" : "camOff", c ? "Câmera" : "Câmera");
    cam.setAttribute("aria-label", c ? "Desligar a câmera" : "Ligar a câmera"); cam.setAttribute("aria-pressed", c ? "true" : "false");
    virar.hidden = !c;
    tela.local.hidden = !c || !!ctx.semPrevia; tela.local.style.opacity = "1";
    ctx.gaveta?.pintar(c);
    tela.eu.hidden = c || ctx.tipo !== "video";
    ctx.mini?.euCam?.(c);
    ctx.mini?.mic(!m);
  };
  ctx.alternarMic = () => { const tr = midiaRef.m.getAudioTracks()[0]; if (!tr) return; tr.enabled = !tr.enabled; pintar(); ctx.enviarEstado(); };
  const mic = botao("", "mic", "Silenciar", () => ctx.alternarMic());
  // Câmera: na chamada de vídeo liga/desliga a imagem; na ligação de voz pede a câmera e passa a mandar vídeo.
  const cam = botao("", "camOff", "Câmera", async () => {
    if (ocupadoCam) return; ocupadoCam = true;
    try {
      const v = midiaRef.m.getVideoTracks()[0];
      if (v && v.readyState === "live") {
        if (ctx.tipo === "video") v.enabled = !v.enabled;
        else { v.stop(); midiaRef.m.removeTrack(v); await senderVideo()?.replaceTrack(null); }
      } else {
        const nv = (await navigator.mediaDevices.getUserMedia({ video: VIDEO(frente) })).getVideoTracks()[0];
        await ajustarCamera(nv);
        const sd = senderVideo();
        if (!sd) { nv.stop(); throw new Error("sem-video"); }
        await sd.replaceTrack(nv);
        // Uma câmera que parou (virar falhou, outro app pegou a câmera) ficava em 1º lugar e a nova nunca "ligava".
        midiaRef.m.getVideoTracks().forEach((t) => { if (t.readyState !== "live") midiaRef.m.removeTrack(t); });
        midiaRef.m.addTrack(nv);
        tela.local.srcObject = midiaRef.m; tela.local.style.transform = frente ? "scaleX(-1)" : "none";
      }
    } catch (e) {
      tela.situacao.dataset.aviso = e?.message === "sem-video" ? "A outra pessoa está com uma versão antiga do Help Floripa" : "Não foi possível ligar a câmera";
      setTimeout(() => delete tela.situacao.dataset.aviso, 2600);
    } finally { ocupadoCam = false; pintar(); ctx.enviarEstado(); }
  });
  // Virar: o celular não abre as duas câmeras ao mesmo tempo, então a de agora para ANTES de pedir a outra. Só a câmera
  // é pedida de novo (o microfone continua o mesmo).
  let virando = false;
  const virar = botao("", "virar", "Virar", async () => {
    if (virando) return; virando = true;
    const velha = midiaRef.m.getVideoTracks()[0], ligada = velha ? velha.enabled : true;
    const sender = senderVideo();
    const trocar = async (paraFrente) => {
      const nv = (await navigator.mediaDevices.getUserMedia({ video: VIDEO(paraFrente) })).getVideoTracks()[0];
      await ajustarCamera(nv);
      nv.enabled = ligada;
      await sender?.replaceTrack(nv);
      midiaRef.m.getVideoTracks().forEach((t) => midiaRef.m.removeTrack(t)); midiaRef.m.addTrack(nv);
      tela.local.srcObject = midiaRef.m; tela.local.style.transform = paraFrente ? "scaleX(-1)" : "none";
    };
    try { velha?.stop(); await trocar(!frente); frente = !frente; }
    catch { try { await trocar(frente); } catch {} tela.situacao.dataset.aviso = "Não foi possível trocar de câmera"; setTimeout(() => delete tela.situacao.dataset.aviso, 2500); }
    finally { virando = false; pintar(); }
  });
  // O microfone parou sozinho (fone Bluetooth desconectou, outro app pegou o microfone): antes a pessoa ficava muda
  // sem saber. Agora pede o microfone de novo e troca na conexão (sem renegociar); se não der, avisa na tela.
  const vigiarMic = (tr) => tr?.addEventListener("ended", async () => {
    if (atual !== ctx) return;
    const sender = pc.getSenders().find((s) => s.track === tr) || pc.getTransceivers().find((t) => t.receiver?.track?.kind === "audio")?.sender;
    try {
      const nm = (await navigator.mediaDevices.getUserMedia({ audio: AUDIO })).getAudioTracks()[0];
      if (atual !== ctx) { nm.stop(); return; }
      nm.enabled = tr.enabled;
      await sender?.replaceTrack(nm);
      midiaRef.m.removeTrack(tr); midiaRef.m.addTrack(nm); vigiarMic(nm);
    } catch {
      tela.situacao.dataset.aviso = "Microfone desconectado"; setTimeout(() => delete tela.situacao.dataset.aviso, 4000);
    }
    pintar(); ctx.enviarEstado();
  });
  vigiarMic(midiaRef.m.getAudioTracks()[0]);
  // controles() pode rodar de novo na mesma chamada: a saída do som começa uma vez só.
  if (!ctx.saida) ctx.saida = saidaDoSom(ctx, camLigada);
  ctx.repintar = pintar;
  ctx.camLigada = camLigada;
  conferirPip(ctx);
  const saida = ctx.saida;
  montarGaveta(ctx, [cam, mic, ...(saida ? [saida.botao] : []), virar, botao("fim", "tel", "Encerrar", () => encerrar("encerrada"))], pintar);
  tela.bMin.hidden = false;
  tela.bMin.onclick = () => minimizar(ctx);
  pintar();
}

// ---------- minimizar (usar o site durante a ligação) ----------
// Fora da rede: pílula na própria página (a tela da ligação some e a página volta). Na rede (rede.html): a pílula é
// desenhada pela casca na página de cima, por cima de todas as abas, e o quadro da ligação desce (porCima).
function minimizar(ctx) {
  if (ctx.mini || !ctx.tela) return;
  const tela = ctx.tela;
  const dados = {
    nome: tela.nome, foto: tela.foto, tipo: ctx.tipo, mudo: ctx.midia?.m?.getAudioTracks()[0]?.enabled === false,
    aoAbrir: () => expandir(ctx), aoMic: () => ctx.alternarMic?.(), aoEncerrar: () => ctx.encerrarJa?.()
  };
  let mini = null;
  try { mini = casca()?.chamadaMini?.(dados) || null; } catch {}
  ctx.mini = mini || criarMini(document, dados);
  tela.t.classList.add("minimizada"); ctx.saida?.atualizar();
  if (ctx.subiu) { ctx.subiu = false; porCima(false); }
  const texto = () => ctx.mini?.atualizar(tela.situacao.dataset.aviso || tela.situacao.textContent);
  ctx.miniObs = new MutationObserver(texto); ctx.miniObs.observe(tela.situacao, { childList: true, characterData: true, subtree: true });
  texto(); pintarOutro(ctx);
}
function expandir(ctx) {
  ctx.miniObs?.disconnect(); ctx.miniObs = null;
  ctx.mini?.fechar(); ctx.mini = null;
  ctx.tela?.t.classList.remove("minimizada"); ctx.saida?.atualizar();
  // Na rede o quadro da ligação pode estar atrás de outra aba: sobe por cima de novo.
  if (casca() && !ctx.subiu) { porCima(true); ctx.subiu = true; }
}
// Saindo da página com a ligação em andamento, o navegador pergunta antes (sair encerra a ligação).
function avisoSaida(e) { if (atual?.conectado) { e.preventDefault(); e.returnValue = ""; } }

// Avisa o outro aparelho pelo canal direto que a ligação acabou: chega na hora (o banco leva um instante) e funciona
// também quando a página está fechando e a gravação no banco não dá tempo de sair (antes o outro lado ficava
// "falando sozinho" até a conexão cair, uns 25 s).
function avisarFim(ctx) { try { if (ctx.canal?.readyState === "open") ctx.canal.send(JSON.stringify({ t: "fim" })); } catch {} }
function finalizarLocal(ctx) {
  servicoLigacao(ctx, false);
  ctx.pararCampainha?.(); clearTimeout(ctx.timeout); clearTimeout(ctx.fundoTimer); clearInterval(ctx.cronometro); ctx.pararVigia?.();
  ctx.miniObs?.disconnect(); ctx.mini?.fechar(); ctx.mini = null; removeEventListener("beforeunload", avisoSaida);
  try { ctx.canal?.close(); } catch {}
  try { ctx.tela && (ctx.tela.remoto.srcObject = null, ctx.tela.somRemoto.srcObject = null, ctx.tela.local.srcObject = null); } catch {}
  ctx.wake?.release?.().catch(() => {}); ctx.wake = null;
  ctx.audioParar?.(); ctx.audioParar = null; ctx.gaveta?.parar();
  ctx.pararDoc?.(); ctx.conexao?.pararCand?.();
  try { ctx.conexao?.pc.close(); } catch {}
  ctx.midia?.m?.getTracks().forEach((t) => t.stop());
  ctx.tela?.t.remove();
  if (atual === ctx) { atual = null; marcarOcupado(false); }
  // A minha ligação acabou sem ser atendida e a pessoa também estava me ligando (o aparelho dela, com a versão antiga, não
  // cedeu a vez): a dela toca aqui, se ainda estiver chamando.
  const s = comum().saindo;
  if (s?.ctx === ctx) { comum().saindo = null; if (s.cruzada && !ctx.respondida) s.cruzada(); }
  if (ctx.subiu) { ctx.subiu = false; porCima(false); }
  try { dispatchEvent(new CustomEvent("hf:chamada-fim", { detail: { id: ctx.ref?.id || "" } })); } catch {}
}

// Quando conecta: some a campainha, começa o cronômetro.
function conectou(ctx, inicio) {
  if (ctx.conectado) return; ctx.conectado = true; ctx.inicio = inicio || Date.now();
  ctx.pararCampainha?.(); ctx.tela.t.classList.remove("tocando");
  ctx.tela.aviso.textContent = ctx.tipo === "video" ? "" : "Ligação pelo Help Floripa: nada é gravado.";
  const pintar = () => { const s = ctx.tela.situacao; s.textContent = s.dataset.aviso || (ctx.caiu ? "Reconectando…" : relogio(Date.now() - ctx.inicio)); };
  pintar(); ctx.cronometro = setInterval(pintar, 1000);
  if (ctx.servico) servicoLigacao(ctx, true); // a notificação passa a mostrar o tempo correndo
  addEventListener("beforeunload", avisoSaida);
  ctx.enviarEstado?.(); pintarOutro(ctx); ctx.audioReaplicar?.();
  if (ctx.tela.bts.classList.contains("aberta")) ctx.gaveta?.abrir(); // mede a conexão de verdade agora
  // Chamada de vídeo: a tela não apaga sozinha enquanto a conversa dura (onde o navegador deixa).
  if (ctx.tipo === "video") pedirTelaAcesa(ctx);
}
// O celular solta a trava da tela quando a pessoa sai do app/aba; ao voltar, pede de novo (antes não pedia e a tela
// podia apagar no meio da chamada de vídeo depois de dar uma olhada em outro app). (19/12/2026)
function pedirTelaAcesa(ctx) {
  if (!navigator.wakeLock?.request || document.visibilityState !== "visible") return;
  navigator.wakeLock.request("screen").then((w) => { if (atual === ctx && !ctx.wake) ctx.wake = w; else w.release().catch(() => {}); }).catch(() => {});
}
document.addEventListener("visibilitychange", () => {
  const c = atual;
  if (document.visibilityState === "visible" && c?.conectado && c.tipo === "video" && (!c.wake || c.wake.released)) { c.wake = null; pedirTelaAcesa(c); }
});

// ---------- saindo do app no meio da chamada de vídeo (22/12/2026, relato do dono) ----------
// No app, a chamada de vídeo do site vira a janelinha flutuante (MainActivity → html.hf-pip na página de cima + evento
// "hf:pip"): a ligação minimizada abre de novo para o vídeo aparecer nela. Sem a janelinha (desligada nas configurações,
// ou no navegador do celular), o celular corta a câmera de quem não está à vista e a outra pessoa veria a imagem
// congelada: a câmera pausa ("Fulano saiu do app · a imagem volta quando voltar") e volta sozinha. No computador, trocar
// de aba não pausa nada.
function emPip() { try { return (window.top?.document || document).documentElement.classList.contains("hf-pip"); } catch { return false; } }
function aoPip(e) {
  const c = atual; const pip = !!e?.detail?.pip;
  document.documentElement.classList.toggle("hf-pip", pip);
  if (!c?.tela) return;
  if (pip) {
    if (c.mini) { c.pipMinimizou = true; expandir(c); }
    else if (casca() && !c.subiu) { porCima(true); c.subiu = true; }
    voltarDoFundo(c);
  } else if (c.pipMinimizou) { c.pipMinimizou = false; if (document.visibilityState === "visible") minimizar(c); }
}
try { addEventListener("hf:pip", aoPip); if (window.top && window.top !== window) window.top.addEventListener("hf:pip", aoPip); } catch {}
function celular() { try { return !!pluginNotif() || matchMedia("(pointer: coarse)").matches; } catch { return false; } }
function irParaFundo(c) {
  if (!c?.conectado || c.fundoCam || emPip() || !celular()) return;
  const v = c.midia?.m?.getVideoTracks()[0];
  if (!v || v.readyState !== "live" || !v.enabled) return;
  v.enabled = false; c.fundoCam = true;
  c.repintar?.(); c.enviarEstado?.();
}
function voltarDoFundo(c) {
  if (!c?.fundoCam) return;
  c.fundoCam = false;
  const v = c.midia?.m?.getVideoTracks()[0];
  if (v && v.readyState === "live") v.enabled = true;
  c.repintar?.(); c.enviarEstado?.();
}
document.addEventListener("visibilitychange", () => {
  const c = atual; if (!c) return;
  clearTimeout(c.fundoTimer);
  if (document.visibilityState === "hidden") c.fundoTimer = setTimeout(() => { if (document.visibilityState === "hidden") irParaFundo(c); }, 700);
  else { voltarDoFundo(c); conferirPip(c); }
});
// Atalho "Janelinha flutuante desligada · Ativar" no app (chamada de vídeo).
function conferirPip(c) {
  const b = c?.tela?.pipAv, n = pluginNotif();
  if (!b || !n?.pip || c.tipo !== "video") return;
  Promise.resolve(n.pip()).then((r) => { if (atual === c) b.hidden = !(r?.existe && r.permitida === false); }).catch(() => {});
}

// Explicação de uma ligação que não conectou, pelo que cada aparelho achou.
function motivoFalha(d) {
  if (!d) return "Confira a internet e tente de novo.";
  if (!d.remotos) return "O outro aparelho não respondeu à conexão. Confiram a internet dos dois e tentem de novo.";
  if (d.tipos.has("relay")) return "A conexão não fechou mesmo pelo servidor de repasse. Tentem de novo em instantes.";
  return "A rede de um de vocês bloqueou a ligação direta (é comum no 4G/5G). Tentem com os dois no Wi-Fi.";
}
// Estado da conexão (os dois lados). Antes: atendida mas sem conexão ficava em "Conectando…" para sempre, e uma queda
// rápida de rede (trocar do Wi-Fi para o 4G) encerrava na hora. Agora: 30 s para conectar; caiu = "Reconectando…" e
// 15 s para voltar sozinha. O Safari antigo não tem connectionState: usa o estado do ICE.
function vigiar(ctx, pc, encerrar) {
  let queda = null;
  // Não conectou: diz o porquê (o mais provável) e fecha depois de dar tempo de ler.
  const desistir = (texto) => {
    if (ctx.desistiu) return; ctx.desistiu = true;
    ctx.tela.situacao.dataset.aviso = texto; ctx.tela.situacao.textContent = texto;
    if (!ctx.conectado) ctx.tela.aviso.textContent = motivoFalha(ctx.conexao?.diag);
    setTimeout(() => encerrar("encerrada"), ctx.conectado ? 1800 : 5000);
  };
  const prazo = setTimeout(() => { if (!ctx.conectado) desistir("Não foi possível conectar"); }, CONECTAR_MS);
  // Demorando: avisa (antes ficava só "Conectando…" sem explicação).
  const demora = setTimeout(() => { if (!ctx.conectado && !ctx.desistiu) ctx.tela.aviso.textContent = "Está demorando para conectar. Redes móveis (4G/5G) às vezes bloqueiam a ligação direta entre os aparelhos; no Wi-Fi costuma funcionar."; }, 9000);
  ctx.pararVigia = () => { clearTimeout(prazo); clearTimeout(queda); clearTimeout(demora); clearTimeout(ctx.reTimer); };
  const mudou = () => {
    const st = pc.connectionState || ({ completed: "connected", checking: "connecting" }[pc.iceConnectionState] || pc.iceConnectionState);
    if (st === "connected") { clearTimeout(prazo); clearTimeout(queda); queda = null; ctx.caiu = false; conectou(ctx); }
    else if ((st === "disconnected" || st === "failed") && ctx.conectado) {
      // Caiu no meio (trocou do Wi-Fi para o 4G, entrou num túnel). Antes só esperava a rede voltar sozinha, o que
      // quase nunca acontece quando o endereço do celular muda: a ligação caía em 15 s. Agora quem ligou pede um
      // caminho novo (reconexão ICE, combinado pelo banco: reoferta/reresposta) e tenta de novo enquanto não volta.
      if (!ctx.caiu) { ctx.caiu = true; ctx.tela.situacao.textContent = "Reconectando…"; clearTimeout(queda); queda = setTimeout(() => desistir("A ligação caiu"), QUEDA_MS); }
      ctx.reconectar?.();
    } else if (st === "failed") desistir("Não foi possível conectar");
  };
  pc.onconnectionstatechange = mudou;
  pc.oniceconnectionstatechange = () => { if (!("connectionState" in pc)) mudou(); };
}

// ---------- quem liga ----------
let saindoApp = 0; // desde quando uma ligação está saindo pelo app
// Pelo app do Android (ligação nativa): devolve o resultado, ou null para seguir pelo site.
async function ligarPeloApp(eu, { para, nome, foto, conv, tipo }) {
  if (!pluginNativa()) return null;
  aquecerLigacao(true); // o servidor acorda enquanto o celular prepara a ligação (a 1ª demorava a tocar do outro lado)
  if (!(await nativaLogo(eu, 4000))) return null;
  // Já liberados no celular: não abre a câmera e o microfone pela página só para conferir (atrasava a ligação).
  const e0 = await pluginNativa().estado().catch(() => null);
  if (!(e0?.mic && (tipo !== "video" || e0?.cam))) try { await permissaoMidia(tipo); } catch (e) { return { status: "erro", erro: erroMidia(e, tipo) }; }
  try {
    marcarOcupado(true); comum().saindo = { para, nativa: true };
    const r = await pluginNativa().ligar({ para, conv, tipo, nome: nome || "", foto: fotoSegura(foto) });
    if (r?.status === "erro") return { status: "erro", erro: "Não foi possível ligar agora." };
    return { status: r?.status || "encerrada", duracaoSeg: Number(r?.duracaoSeg) || 0, idNativa: r?.id || "" };
  } catch (e) {
    if (String(e?.message || e) === "ocupado") return { status: "erro", erro: "Você já está numa chamada." };
    console.warn("[Chamada] nativa: segue pelo site", e?.message || e);
    return null;
  } finally { marcarOcupado(false); comum().saindo = null; }
}
// Quem pode me ligar (escolha da outra pessoa, 25/12/2026). Demorou = segue: as regras do banco conferem de novo.
const naoRecebe = (nome) => `${nome ? nomeCurto(nome) : "Esta pessoa"} não recebe ligações suas. Mande uma mensagem.`;
async function recebeLigacao(eu, para, fresco = false) {
  try {
    const m = await import("./conversa-acesso.js?v=8");
    return await Promise.race([m.aceitaLigacao({ db: db(), doc, getDoc }, eu, para, fresco), new Promise((ok) => setTimeout(() => ok(true), 2000))]);
  } catch { return true; }
}
// O banco recusou a chamada: se foi o limite de ligações sem resposta (o servidor conta), diz quanto falta.
async function motivoRecusa(eu, para, nome) {
  const padrao = "Não foi possível ligar para esta pessoa agora.";
  if (!(await recebeLigacao(eu, para, true))) return naoRecebe(nome);
  try {
    const s = await Promise.race([getDoc(doc(db(), "servidor_ligacoes", eu)), new Promise((_, nao) => setTimeout(nao, 3000))]);
    if (!s.exists()) return padrao;
    const d = s.data(), falta = (x) => (typeof x?.toMillis === "function" ? x.toMillis() - Date.now() : 0);
    const geral = falta(d.ate), dela = falta(d.travas?.[para]), ms = Math.max(geral, dela);
    if (ms <= 0) return padrao;
    const min = Math.max(1, Math.ceil(ms / 60000));
    return `${geral >= dela ? "Você fez muitas ligações sem resposta." : "Você já ligou muitas vezes para esta pessoa."} Tente de novo em ${min} min ou mande uma mensagem.`;
  } catch { return padrao; }
}
const telaEscondida = () => document.visibilityState === "hidden" && !window.__hfTesteFundo;
// equipe = pelo chat da equipe do site (a escolha "Quem pode me ligar" não vale entre colegas).
// ligar({ para, nome, foto, conv, tipo }) → resolve com { status, duracaoSeg } quando a chamada acaba.
export function ligar({ para, nome, foto, conv, tipo = "audio", equipe = false }) {
  return new Promise(async (resolver) => {
    const eu = auth()?.currentUser?.uid;
    if (!eu || !db()) return resolver({ status: "erro", erro: "Entre na sua conta para ligar." });
    if (ocupado()) return resolver({ status: "erro", erro: "Você já está numa chamada." });
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) return resolver({ status: "erro", erro: "Este navegador não faz ligações. Atualize o navegador ou use outro." });
    if (navigator.onLine === false) return resolver({ status: "erro", erro: "Sem internet. Conecte-se para ligar." });
    // Ligação só sai com a página à vista: um pedido que ficou esperando com o app no fundo não liga sozinho depois.
    if (telaEscondida()) return resolver({ status: "erro", erro: "Abra o app para ligar." });
    if (!equipe && !(await recebeLigacao(eu, para))) return resolver({ status: "erro", erro: naoRecebe(nome) });
    // App do Android com a ligação nativa: a tela, o som e a conexão são do celular; aqui só espera o fim (o cartão da
    // ligação no chat sai com o resultado, igual).
    // Dois toques em "Ligar" abriam dois pedidos: o segundo voltava "ocupado" e apagava a marca da ligação que estava saindo.
    if (saindoApp && (Date.now() - saindoApp < 3000 || (await pluginNativa()?.estado?.().catch(() => null))?.emLigacao)) return resolver({ status: "erro", erro: "Você já está numa chamada." });
    saindoApp = Date.now();
    const peloApp = await ligarPeloApp(eu, { para, nome, foto, conv, tipo }).finally(() => { saindoApp = 0; });
    if (peloApp) return resolver(peloApp);
    if (ocupado()) return resolver({ status: "erro", erro: "Você já está numa chamada." });
    const ctx = { tipo, para }; atual = ctx; marcarOcupado(true);
    aquecerLigacao(true); // acorda a função do aviso enquanto o celular libera o microfone
    ctx.tela = montarTela({ nome, foto, tipo, recebendo: false });
    let fim = false;
    const encerrar = async (status, porMim = true) => {
      if (fim) return; fim = true;
      if (porMim) avisarFim(ctx);
      const gravar = status === "cruzada" ? "encerrada" : status;
      const duracaoSeg = ctx.conectado ? Math.round((Date.now() - ctx.inicio) / 1000) : 0;
      // A chamada ainda está sendo criada (cancelou logo depois de tocar em Ligar): grava o fim quando ela existir.
      // A tela fecha na hora (antes esperava o banco confirmar o fim; com internet lenta ficava aberta uns segundos).
      if (porMim && ctx.ref) { if (ctx.criada) updateDoc(ctx.ref, { status: gravar, fimEm: serverTimestamp(), encerradaPor: eu }).catch(() => {}); else ctx.fimPendente = gravar; }
      finalizarLocal(ctx);
      resolver({ status, duracaoSeg });
    };
    ctx.encerrarJa = () => encerrar(ctx.conectado ? "encerrada" : "cancelada");
    comum().saindo = { para, tipo, ctx, ceder: () => encerrar("cruzada"), cruzada: null };
    ctx.aoFimRemoto = () => encerrar("encerrada", false);
    ctx.tela.bts.appendChild(botao("fim", "tel", "Cancelar", () => encerrar(ctx.conectado ? "encerrada" : "cancelada")));
    const turnP = servidoresIce(); // junto com o pedido do microfone/câmera (não atrasa)
    try { ctx.midia = { m: await pedirMidia(tipo) }; }
    catch (e) { finalizarLocal(ctx); return resolver({ status: "erro", erro: erroMidia(e, tipo) }); }
    if (!fim) servicoLigacao(ctx, true);
    if (fim) { ctx.midia.m.getTracks().forEach((t) => t.stop()); return; }
    const turn = await turnP;
    if (fim) { ctx.midia.m.getTracks().forEach((t) => t.stop()); return; }
    ctx.ref = doc(collection(db(), "chamadas"));
    ctx.conexao = iniciarConexao(ctx.ref, eu, ctx, ctx.midia.m, turn, true);
    const { pc } = ctx.conexao;
    controles(ctx, (s) => encerrar(ctx.conectado ? s : "cancelada"));
    ctx.pararCampainha = campainha(false);
    try {
      const oferta = await pc.createOffer(); await pc.setLocalDescription(oferta);
      await esperarCaminhos(pc, 1500);
      if (fim) return;
      // Sem resposta do banco (internet caiu, sinal fraco): antes ficava "Chamando…" para sempre, porque a gravação
      // espera a internet voltar. Em 15 s desiste.
      let semResposta = false;
      // Em transação: precisa da internet NA HORA e nunca fica na fila do aparelho. Uma gravação comum guardada sem internet
      // saía minutos ou horas depois, e a outra pessoa recebia uma ligação que ninguém tinha feito (relato do dono, 23/12/2026).
      const criando = runTransaction(db(), async (t) => { if (semResposta || fim) throw Object.assign(new Error("desistiu"), { code: "sem-resposta" }); t.set(ctx.ref, { de: eu, para, conv, tipo, status: "chamando", oferta: sdpDe(pc, oferta), criadoEm: serverTimestamp() }); });
      // Entrou logo depois de eu desistir: cancela.
      criando.then(() => { if (semResposta) return updateDoc(ctx.ref, { status: "cancelada", fimEm: serverTimestamp(), encerradaPor: eu }); }).catch(() => {});
      await Promise.race([
        criando,
        new Promise((_, nao) => setTimeout(() => { semResposta = true; nao(Object.assign(new Error("sem-resposta"), { code: "sem-resposta" })); }, 15000))
      ]);
      ctx.criada = true;
      // O aviso para a outra pessoa sai agora (o gatilho do banco fica de reserva, sem repetir).
      // (a função espera até 46 s para encerrar a chamada sem resposta; não precisa esperar a resposta dela)
      if (!fim) import("./funcoes.js?v=9").then((m) => m.chamarFuncao("ligacao", "avisar", { id: ctx.ref.id }, 70000)).catch(() => {});
    } catch (e) {
      console.warn("[Chamada]", e?.code || e);
      if (fim) return;
      fim = true; finalizarLocal(ctx);
      return resolver({ status: "erro", erro: e?.code === "permission-denied" ? await motivoRecusa(eu, para, nome) : e?.code === "sem-resposta" ? "A internet está fraca demais para ligar. Tente de novo." : "Não foi possível ligar agora." });
    }
    // Cancelou enquanto a chamada era criada: antes ela ficava "chamando" e a outra pessoa via tocar por 45 s.
    if (fim) { if (ctx.fimPendente) updateDoc(ctx.ref, { status: ctx.fimPendente, fimEm: serverTimestamp(), encerradaPor: eu }).catch(() => {}); return; }
    ctx.conexao.ouvirCandidatos(); // só agora: a chamada já existe no banco (a regra lê ela)
    ctx.conexao.liberarFila();
    ctx.timeout = setTimeout(() => { if (!ctx.conectado && !ctx.respondida) encerrar("perdida"); }, TOCANDO_MS);
    // Reconexão (só quem ligou começa, para os dois não mandarem oferta ao mesmo tempo). Sem a regra nova a gravação é
    // recusada e fica como antes (espera a rede voltar sozinha).
    let reAtivo = false, reUltima = "";
    ctx.reconectar = () => {
      if (reAtivo || fim || !ctx.caiu) return; reAtivo = true;
      ctx.reTimer = setTimeout(async () => {
        try {
          if (fim || !ctx.caiu) return;
          // O pedido anterior ficou sem resposta (o outro aparelho ainda sem rede): desfaz e manda um novo. Antes as
          // tentativas seguintes viam "have-local-offer" e não faziam nada até a ligação cair.
          if (pc.signalingState === "have-local-offer") await pc.setLocalDescription({ type: "rollback" });
          if (pc.signalingState !== "stable") return;
          const of = await pc.createOffer({ iceRestart: true }); await pc.setLocalDescription(of);
          await esperarCaminhos(pc, 1500);
          if (fim) return;
          await updateDoc(ctx.ref, { reoferta: sdpDe(pc, of) });
        } catch (e) { console.warn("[Chamada] reconectar", e?.code || e); }
        finally { reAtivo = false; if (!fim && ctx.caiu) ctx.reTimer = setTimeout(() => ctx.reconectar?.(), 7000); }
      }, RECONECTAR_MS);
    };
    ctx.pararDoc = onSnapshot(ctx.ref, async (s) => {
      const d = s.data(); if (!d) return;
      if (d.reresposta?.sdp && d.reresposta.sdp !== reUltima && pc.signalingState === "have-local-offer") {
        reUltima = d.reresposta.sdp;
        try { await pc.setRemoteDescription(d.reresposta); } catch (e) { console.warn("[Chamada] reresposta", e); }
      }
      if (d.resposta && !ctx.respondida) {
        // Atendeu: o "tuu… tuu…" para NA HORA (antes só parava quando a conexão fechava; se a rede não deixava
        // conectar, quem ligou ficava ouvindo o telefone chamando com "Conectando…" na tela).
        ctx.respondida = true; clearTimeout(ctx.timeout); ctx.pararCampainha?.(); ctx.tela.t.classList.remove("tocando");
        ctx.tela.situacao.textContent = "Conectando…";
        vigiar(ctx, pc, encerrar);
        try { await pc.setRemoteDescription(d.resposta); ctx.conexao.remotaPronta(); } catch (e) { console.warn("[Chamada] resposta", e); }
      }
      if (d.status === "recusada" && !ctx.conectado) { ctx.tela.situacao.textContent = "Não atendeu"; ctx.pararCampainha?.(); setTimeout(() => encerrar("recusada", false), 1200); }
      else if (d.status === "ocupada" && !ctx.conectado) { ctx.tela.situacao.textContent = "Ocupado · em outra ligação"; ctx.pararCampainha?.(); ctx.tela.t.classList.remove("tocando"); setTimeout(() => encerrar("ocupada", false), 1800); }
      else if (d.status === "perdida" && d.encerradaPor !== eu && !ctx.conectado) { ctx.pararCampainha?.(); encerrar("perdida", false); }
      else if (d.status === "encerrada" && d.encerradaPor !== eu) encerrar("encerrada", false);
    }, () => {});
  });
}

// ---------- quem recebe ----------
// Nome e foto de quem liga (antes lia o campo "foto", que não existe no perfil: a foto nunca aparecia).
// Com 2,5 s no máximo: a campainha não espera uma internet lenta (toca com "Alguém" e troca quando chegar).
async function nomeDe(uid) {
  const ler = getDoc(doc(db(), "perfis_publicos", uid)).then((s) => { const d = s.exists() ? s.data() : {}; return { nome: d.nome || (d.nickname ? "@" + d.nickname : "Alguém"), foto: fotoSegura(d.fotoPerfil || d.foto) }; })
    .catch(() => ({ nome: "Alguém", foto: "" }));
  return Promise.race([ler, new Promise((ok) => setTimeout(() => ok(null), 2500))]).then((r) => r || { nome: "Alguém", foto: "", depois: ler });
}
// A notificação de ligação do app (Notificador.java) para de tocar quando a tela de chamada do site assume.
// Atender pelo botão da notificação do navegador com o site aberto (sw.js manda hf-atender).
const atendedores = new Map();
try {
  navigator.serviceWorker?.addEventListener("message", (e) => {
    if (e.data?.tipo !== "hf-atender" || !/^[A-Za-z0-9_-]{1,128}$/.test(String(e.data.id || ""))) return;
    const id = e.data.id, f = atendedores.get(id);
    // O aviso vai para todas as janelas (na rede, quem toca é um quadro, não a página de cima): atende só uma, a que está à vista.
    if (f) setTimeout(() => {
      if (!navigator.locks?.request) { f(); return; }
      navigator.locks.request("hf-atender-" + id, { ifAvailable: true }, (l) => { if (!l) return; f(); return new Promise((ok) => setTimeout(ok, 20000)); }).catch(() => {});
    }, document.visibilityState === "visible" ? 0 : 700);
    else if (e.data.aqui !== false) { try { sessionStorage.setItem("hf-atender", e.data.id); } catch {} }
  });
} catch {}
function limparNotifNativa(tag) { try { top.Capacitor?.Plugins?.HFNotif?.limpar?.({ tag }); } catch {} }
// ---------- ligações nativas do app (LigacaoNativa.java, 21/12/2026) ----------
// No app do Android a ligação vai pelo WebRTC do próprio celular: toca e atende na hora, sem carregar o site, e continua
// com o app no fundo. O Firebase do app entra na MESMA conta (token da função "ligacao"). Sem isso (app antigo, sem
// configuração, falhou), tudo continua por aqui, pelo site, como antes.
function pluginNativa() {
  try { const c = window.top?.Capacitor || window.Capacitor; return c?.isNativePlatform?.() && c.Plugins?.ChamadaNativa ? c.Plugins.ChamadaNativa : null; } catch { return null; }
}
let nativaUid = "", nativaPedido = null;
// Ligação no sistema do celular (Telefonia.java, 22/12/2026): true = no app, as ligações entram no sistema do Android
// (fone Bluetooth/carro atendem e desligam). DESLIGADO em 23/12/2026: entrando no sistema, o Android avisa TODOS os apps que
// "o telefone está tocando", com número privado. Apps de despertador/identificador de chamadas com propaganda abriam a tela
// deles por cima da nossa ("Ver informação da chamada"). O app novo nem tem mais essa parte; isto desliga no app antigo.
const LIGACAO_SISTEMA = false;
// App Check do Firebase do app (Play Integrity, 22/12/2026). Ligar SÓ depois de registrar o app no App Check do Firebase
// com o SHA-256 da Play (_regras/APP-ANDROID-LEIA-ME.md). Antes de "Exigir" o App Check, isto precisa estar ligado.
const APP_CHECK_APP = false;
export function nativaPronta(uid) {
  const n = pluginNativa();
  if (!n || !uid) return Promise.resolve(false);
  // Liga/desliga a ligação no sistema do celular (uma vez por página; app antigo não tem "config"). Antes da chave da
  // ligação nativa: o toque da ligação pelo sistema vale também quando quem atende é o site.
  if (!window.__hfSistemaDito) { window.__hfSistemaDito = true; try { n.config?.({ sistema: LIGACAO_SISTEMA, turn: !!TURN_LIGADO, appCheck: APP_CHECK_APP })?.catch?.(() => {}); } catch {} }
  if (!LIGACAO_NATIVA && !window.__hfNativaTeste) { if (!window.__hfNativaSaiu) { window.__hfNativaSaiu = true; sairNativa(); } return Promise.resolve(false); }
  if (nativaUid === uid) return Promise.resolve(true);
  try { if (Number(sessionStorage.getItem("hf-nativa-falhou")) > Date.now()) return Promise.resolve(false); } catch {}
  nativaPedido ||= (async () => {
    const e = await n.estado();
    if (!e?.disponivel) return false;
    if (e.uid === uid) return true;
    const r = await funcaoLigacao("token");
    if (!r?.token) return false;
    const x = await n.entrar({ token: r.token });
    return x?.uid === uid;
  })().then((ok) => { if (ok) nativaUid = uid; else try { sessionStorage.setItem("hf-nativa-falhou", String(Date.now() + 600000)); } catch {} return ok; })
    .catch((e) => { console.warn("[Chamada] nativa", e?.message || e); try { sessionStorage.setItem("hf-nativa-falhou", String(Date.now() + 600000)); } catch {} return false; })
    .finally(() => { nativaPedido = null; });
  return nativaPedido;
}
// Com a internet lenta, preparar o app pode levar 10 s: a ligação não espera isso (ficava sem tocar, ou sem nada na tela ao ligar).
const nativaLogo = (uid, ms) => Promise.race([nativaPronta(uid).catch(() => false), new Promise((ok) => setTimeout(() => ok(false), ms))]);
// Cartão da ligação nativa que ficou sem escrever (a página que ligou fechou no meio): a página do Mensagens escreve.
export function nativaCartaoFeito(id) { try { if (id) pluginNativa()?.feito?.({ id })?.catch?.(() => {}); } catch {} }
let escrevendoCartoes = null; // uma passada por vez: duas ao mesmo tempo escreviam o mesmo cartão duas vezes
export function cartoesPendentesNativa(uid, escrever) {
  return escrevendoCartoes ||= (async () => {
    const n = pluginNativa();
    if (!n?.pendentes || !uid) return;
    const { lista = [] } = await n.pendentes().catch(() => ({}));
    for (const p of lista) {
      // Só os desta conta e os que já tiveram tempo de ser escritos pela página que ligou.
      const idade = Date.now() - (Number(p?.em) || 0);
      if (!p?.id || !p.conv || (p.uid && p.uid !== uid) || idade < 15000) continue;
      // De outro dia: o cartão entraria com a hora de agora, no meio de outra conversa. A chamada continua no registro.
      try { if (idade < 6 * 3600e3) await escrever(p); await n.feito({ id: p.id }); } catch (e) { console.warn("[Chamada] cartão pendente", e?.message || e); }
    }
  })().finally(() => { escrevendoCartoes = null; });
}
export function sairNativa() { try { pluginNativa()?.sair?.()?.catch?.(() => {}); } catch {} nativaUid = ""; }
// Pede a permissão do microfone (e da câmera) pelo site: o Android mostra o pedido para o app inteiro.
async function permissaoMidia(tipo) {
  const m = await navigator.mediaDevices.getUserMedia({ audio: true, video: tipo === "video" });
  m.getTracks().forEach((t) => t.stop());
}

// Ligação em andamento no app (21/12/2026, relato do dono): notificação fixa com o nome, o tempo e o Encerrar, que fica
// quando a pessoa sai do app para outro (LigacaoServico.java; também mantém o microfone vivo no fundo). O Encerrar da
// notificação chega aqui pelo evento "ligacao".
let ouvindoServico = false;
function servicoLigacao(ctx, ativo) {
  const n = pluginNotif(); if (!n?.emLigacao) return;
  if (!ouvindoServico && n.addListener) {
    ouvindoServico = true;
    try { n.addListener("ligacao", (e) => { if (e?.acao === "encerrar") atual?.encerrarJa?.(); }); } catch {}
  }
  if (!ativo && !ctx.servico) return;
  const dados = !ativo ? { ativo: false } : { ativo: true, nome: ctx.tela?.nome || "", foto: /^https:\/\//.test(ctx.tela?.foto || "") ? ctx.tela.foto : "",
    video: ctx.tipo === "video", desde: ctx.conectado ? ctx.inicio : 0, situacao: ctx.conectado ? "" : (ctx.tela?.situacao?.textContent || "").slice(0, 60) };
  ctx.servico = ativo;
  try { Promise.resolve(n.emLigacao(dados)).catch(() => {}); } catch {}
}
function pluginNotif() {
  try { const c = window.top?.Capacitor || window.Capacitor; return c?.isNativePlatform?.() && c.Plugins?.HFNotif ? c.Plugins.HFNotif : null; } catch { return null; }
}
// A pessoa já tocou em "Atender" (notificação do app ou do navegador): a página abriu com ?atender=ID.
function atenderPedido(id) {
  try { return cruzadas.has(id) || new URLSearchParams(location.search).get("atender") === id || sessionStorage.getItem("hf-atender") === id; } catch { return false; }
}
// Toque de quem recebe (20/12/2026, vídeo do dono: o bipe do site parecia o "chamando…" de quem liga e às vezes tocava
// junto com o toque do celular).
// - Já atendeu pela notificação: nada toca (antes bipava até a ligação conectar).
// - No app: o toque de chamada do próprio celular (HFNotif.toque, o mesmo da notificação), só com a tela à vista —
//   com o app no fundo quem toca é a notificação; os dois juntos misturavam.
// - No navegador (ou app antigo, sem o toque): o bipe de sempre.
function toqueRecebendo(id) {
  if (atenderPedido(id)) return () => Promise.resolve();
  const n = pluginNotif();
  if (!n?.toque) return campainha(true);
  let tocando = false, parado = false;
  const mandar = (tocar) => { try { Promise.resolve(n.toque({ tocar })).catch(() => {}); } catch {} };
  const ver = () => {
    if (parado) return;
    const aVista = document.visibilityState === "visible";
    if (aVista && !tocando) { tocando = true; mandar(true); }
    else if (!aVista && tocando) { tocando = false; mandar(false); }
  };
  ver(); document.addEventListener("visibilitychange", ver);
  let fechou = null;
  return () => {
    if (fechou) return fechou;
    parado = true; document.removeEventListener("visibilitychange", ver);
    if (tocando) mandar(false);
    fechou = new Promise((ok) => setTimeout(ok, tocando ? 200 : 0)); // o alto-falante solta antes do microfone abrir
    return fechou;
  };
}
// Função "ligacao" do servidor (functions/index.js): "aquecer" acorda a função quando a pessoa toca em ligar ou abre
// uma conversa (servidor parado leva uns segundos para começar) e "avisar" manda a notificação para a outra pessoa
// logo depois de criar a chamada, sem esperar o gatilho do banco (que fica de reserva).
const funcaoLigacao = (acao, dados = {}) => import("./funcoes.js?v=9").then((m) => m.chamarFuncao("ligacao", acao, dados, 10000));
export function aquecerLigacao(forcar = false) {
  try {
    const k = "hf-lig-aquecida", t = Number(sessionStorage.getItem(k)) || 0;
    if (!forcar && Date.now() - t < 240000) return;
    sessionStorage.setItem(k, String(Date.now()));
  } catch {}
  funcaoLigacao("aquecer").catch(() => {});
  try { pluginNativa()?.aquecer?.()?.catch?.(() => {}); } catch {} // motor da ligação e banco do app já prontos
}
// Mensagem do chat que acabou de sair: pede o aviso no celular da outra pessoa (o servidor confere que ela é de quem pede).
export const avisarMensagemJa = (conversa, msg) => funcaoLigacao("mensagem", { conversa, msg }).catch(() => {});
// Atender pelo id (ligacao.html): não espera a escuta das chamadas; a escuta, quando chegar, vê que é a mesma e não toca.
export async function atenderPorId(id) {
  const eu = auth()?.currentUser?.uid;
  if (!eu || !db() || !/^[A-Za-z0-9_-]{1,128}$/.test(String(id || ""))) return "erro";
  if (atual?.ref?.id === id) return "ok";
  let s;
  try { s = await getDoc(doc(db(), "chamadas", id)); } catch { return "erro"; }
  const d = s.exists() ? s.data() : null;
  if (!d || d.para !== eu) return "erro";
  if (d.status !== "chamando") return d.status === "aceita" ? "atendida" : "terminou";
  if (atual?.ref?.id === id) return "ok";
  receber(id, d, TOCANDO_MS);
  return "ok";
}
// "Mensagem" na tela de chamada do app (ChamadaActivity): a conversa abre e a ligação continua só na notificação, sem som.
// Esta página não volta a tocar nem abre a tela de chamada por cima da conversa.
function soNaNotificacao(id) {
  try {
    const q = new URLSearchParams(location.search), v = q.get("silenciar");
    if (v) { sessionStorage.setItem("hf-lig-silenciada", v); q.delete("silenciar"); history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); }
    return sessionStorage.getItem("hf-lig-silenciada") === id;
  } catch { return false; }
}
async function receber(id, d, restante = TOCANDO_MS) {
  if (!atenderPedido(id) && soNaNotificacao(id)) return;
  const eu = auth()?.currentUser?.uid;
  const ref = doc(db(), "chamadas", id);
  if (ocupado()) {
    // A MESMA ligação já está tocando em outra janela do site (na rede, a escuta passou de um quadro para a página de
    // cima enquanto tocava): não recusa. Antes a página nova via a chamada como "nova", achava que a pessoa estava
    // ocupada e recusava a própria ligação que estava tocando. (19/12/2026)
    if (atual?.ref?.id === id || comum().chamadaId === id) return;
    const s = comum().saindo;
    if (s && s.para === d.de) {
      if (s.nativa) { // a ligação que sai é a do app: ele decide com a mesma regra
        pluginNativa()?.recebida({ chamada: id, de: d.de || "", conversa: d.conv || "", modo: d.tipo === "video" ? "video" : "audio", nome: "", foto: "" })?.catch?.(() => {});
        return;
      }
      if (s.ctx.respondida) return;
      if (eu < d.de) {
        s.cruzada = () => setTimeout(async () => {
          const x = await getDoc(ref).then((r) => r.data()).catch(() => null);
          if (x?.status === "chamando" && !ocupado()) receber(id, x, 20000);
        }, 600);
        return;
      }
      s.ceder();
      // Liguei por voz e a que vale é de vídeo: não liga a minha câmera sozinho; toca para a pessoa escolher.
      if (!(s.tipo === "audio" && d.tipo === "video")) cruzadas.add(id);
      return receber(id, d, restante);
    }
    // "ocupada": quem ligou vê "Ocupado" (antes via "Não atendeu"). Com as regras de antes, que não conhecem o status, vai "recusada".
    updateDoc(ref, { status: "ocupada", fimEm: serverTimestamp(), encerradaPor: eu })
      .catch(() => updateDoc(ref, { status: "recusada", fimEm: serverTimestamp(), encerradaPor: eu }).catch(() => {}));
    return;
  }
  // App com a ligação nativa: a tela de chamada recebida é a do celular (ChamadaActivity), que atende pelo próprio app.
  if (!atenderPedido(id) && await nativaLogo(eu, 2500)) {
    // O nome espera no máximo 0,6 s (antes até 2,5 s antes de a tela de chamada tocar).
    const quem = await Promise.race([nomeDe(d.de), new Promise((ok) => setTimeout(() => ok({ nome: "", foto: "" }), 600))]);
    try {
      await pluginNativa().recebida({ chamada: id, de: d.de || "", conversa: d.conv || "", modo: d.tipo === "video" ? "video" : "audio", nome: quem.nome || "", foto: /^https:\/\//.test(quem.foto || "") ? quem.foto : "" });
      return;
    } catch (e) { console.warn("[Chamada] nativa: toca pelo site", e?.message || e); }
  }
  const ctx = { tipo: d.tipo === "video" ? "video" : "audio", ref }; atual = ctx; marcarOcupado(true, id);
  const quem = await nomeDe(d.de);
  if (atual !== ctx) return;
  ctx.tela = montarTela({ nome: quem.nome, foto: quem.foto, tipo: ctx.tipo, recebendo: true });
  quem.depois?.then((q) => {
    if (atual !== ctx || !ctx.tela) return;
    ctx.tela.nomeEl.textContent = nomeCurto(q.nome); ctx.tela.nomeEl.title = q.nome; ctx.tela.nome = q.nome; ctx.tela.t.setAttribute("aria-label", `Chamada com ${q.nome}`);
    if (q.foto) ctx.tela.foto = q.foto;
    if (q.foto) { ctx.tela.t.querySelector(".hfl-fundo").style.setProperty("--foto", `url("${q.foto}")`); const ft = ctx.tela.t.querySelector(".hfl-foto"); ft.textContent = ""; ft.style.backgroundImage = `url("${q.foto}")`; }
  });
  // A notificação do celular só para quando ESTA tela aparece para a pessoa. Antes a página apagava a notificação logo ao saber da
  // ligação, também com o app no fundo: o toque parava no meio e não sobrava nada para atender. (Na ligação nativa quem cuida da
  // notificação é o app: ChamadaNativaPlugin.recebida.)
  const tirarNotif = () => { if (document.visibilityState !== "visible") return; document.removeEventListener("visibilitychange", tirarNotif); if (atual === ctx) limparNotifNativa("chamada-" + id); };
  document.addEventListener("visibilitychange", tirarNotif); tirarNotif();
  // Na rede (rede.html) este quadro pode estar escondido atrás de outra aba: sobe por cima enquanto a chamada dura.
  porCima(true); ctx.subiu = true;
  ctx.pararCampainha = toqueRecebendo(id);
  // Credenciais do TURN já pedidas enquanto toca (quando a pessoa atender, estão prontas).
  const turnRecebida = servidoresIce();
  let fim = false;
  const encerrar = async (status, porMim = true) => {
    if (fim) return; fim = true;
    if (porMim) avisarFim(ctx);
    if (porMim) updateDoc(ref, { status, fimEm: serverTimestamp(), encerradaPor: eu }).catch(() => {}); // a tela fecha sem esperar o banco
    finalizarLocal(ctx);
  };
  ctx.encerrarJa = () => encerrar(ctx.conexao ? "encerrada" : "recusada");
  ctx.tocandoAqui = true; // vira false quando atende (pagehide não recusa a ligação que ainda toca)
  ctx.soltar = () => { if (fim) return; fim = true; finalizarLocal(ctx); };
  ctx.aoFimRemoto = () => encerrar("encerrada", false);
  let atendendo = false, entrada = null;
  const atender = async () => {
    if (atendendo || fim) return; atendendo = true; ctx.tocandoAqui = false;
    limparNotifNativa("chamada-" + id);
    entrada.travar(); entrada.fechar(); ctx.tela.t.classList.remove("recebendo");
    ctx.tela.t.classList.remove("tocando"); ctx.tela.situacao.textContent = "Conectando…";
    await Promise.race([ctx.pararCampainha(), new Promise((ok) => setTimeout(ok, 400))]);
    let m;
    try { m = await pedirMidia(ctx.tipo); }
    catch (e) { if (fim) return; ctx.tela.aviso.textContent = erroMidia(e, ctx.tipo); setTimeout(() => encerrar("recusada"), 2500); return; }
    // Quem ligou desistiu enquanto o celular pedia o microfone: antes o microfone ficava ligado sem chamada nenhuma.
    if (fim) { m.getTracks().forEach((t) => t.stop()); return; }
    ctx.midia = { m };
    servicoLigacao(ctx, true);
    const turn = await turnRecebida;
    if (fim) { m.getTracks().forEach((t) => t.stop()); return; }
    ctx.conexao = iniciarConexao(ref, eu, ctx, ctx.midia.m, turn, false);
    ctx.conexao.ouvirCandidatos();
    const { pc } = ctx.conexao;
    clearTimeout(ctx.timeout);
    vigiar(ctx, pc, encerrar);
    try {
      await pc.setRemoteDescription(d.oferta); ctx.conexao.remotaPronta();
      // O lugar de vídeo da ligação de voz também manda daqui (para ligar a câmera depois sem renegociar).
      pc.getTransceivers().forEach((t) => { if (t.receiver?.track?.kind === "video" && !t.sender.track && t.direction === "recvonly") t.direction = "sendrecv"; });
      const resp = await pc.createAnswer(); await pc.setLocalDescription(resp);
      await esperarCaminhos(pc, 2500);
      if (fim) return;
      await updateDoc(ref, { status: "aceita", resposta: sdpDe(pc, resp), aceitaEm: serverTimestamp() });
      ctx.conexao.liberarFila();
    } catch (e) {
      if (fim) return;
      console.warn("[Chamada] atender", e?.code || e);
      ctx.tela.situacao.textContent = e?.code === "permission-denied" ? "A chamada já terminou" : "Não foi possível atender";
      setTimeout(() => encerrar("encerrada", e?.code !== "permission-denied"), 1500); return;
    }
    controles(ctx, encerrar);
  };
  entrada = montarEntrada(ctx.tela, {
    video: ctx.tipo === "video",
    aoAtender: atender,
    aoRecusar: () => { entrada.travar(); encerrar("recusada"); },
    aoSilenciar: () => ctx.pararCampainha?.(),
    aoMensagem: async () => {
      ctx.pararCampainha?.();
      const texto = await escolherResposta(ctx.tela);
      if (!texto || fim || atendendo) return;
      // A ligação NÃO é recusada (23/12/2026, pedido do dono): fica tocando sem som, e a pessoa ainda pode atender ou recusar.
      ctx.tela.situacao.textContent = "Enviando a mensagem…";
      const enviada = await Promise.race([mandarResposta(d.conv, eu, texto).then(() => true), new Promise((ok) => setTimeout(() => ok(null), 4000))])
        .catch((e) => { console.warn("[Chamada] resposta rápida", e?.code || e?.message || e); return false; });
      if (fim || atendendo) return;
      ctx.tela.situacao.textContent = enviada === false ? "Não deu para mandar a mensagem" : "Mensagem enviada · ainda dá para atender";
    }
  });
  // Atendeu pela notificação do celular (app com a tela bloqueada ou em outro app): a página abre com ?atender=ID e a
  // ligação é atendida sozinha, sem tocar de novo (como no WhatsApp). Também pelo service worker do navegador.
  try {
    const q = new URLSearchParams(location.search);
    const pedido = q.get("atender") || sessionStorage.getItem("hf-atender");
    atendedores.set(id, () => { if (!fim && !atendendo) atender(); });
    if (cruzadas.delete(id)) setTimeout(() => { if (!fim && !atendendo) atender(); }, 60);
    else if (pedido === id) {
      sessionStorage.removeItem("hf-atender");
      q.delete("atender"); history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
      setTimeout(() => { if (!fim && !atendendo) atender(); }, 60);
    }
  } catch {}
  // Não atendeu: grava "perdida" (antes só fechava aqui; se o aparelho de quem ligou tinha caído, a chamada ficava
  // "chamando" no banco e voltava a tocar ao abrir outra página). Não corta quem já está atendendo (o celular pode
  // estar perguntando se libera o microfone). O tempo vem de quem ouviu (restante), não do relógio do aparelho.
  ctx.timeout = setTimeout(() => { if (!ctx.conectado && !ctx.conexao && !atendendo) encerrar("perdida"); }, restante);
  let reUltima = d.reoferta?.sdp || "";
  ctx.pararDoc = onSnapshot(ref, async (s) => {
    const x = s.data(); if (!x) return;
    // Quem ligou pediu um caminho novo (a rede de um dos dois mudou): responde com a reconexão.
    const pc = ctx.conexao?.pc;
    if (pc && x.status === "aceita" && x.reoferta?.sdp && x.reoferta.sdp !== reUltima && !fim) {
      reUltima = x.reoferta.sdp;
      try {
        if (pc.signalingState !== "stable") await pc.setLocalDescription({ type: "rollback" }).catch(() => {});
        await pc.setRemoteDescription(x.reoferta);
        const r = await pc.createAnswer(); await pc.setLocalDescription(r);
        await esperarCaminhos(pc, 1500);
        if (!fim) await updateDoc(ref, { reresposta: sdpDe(pc, r) });
      } catch (e) { console.warn("[Chamada] reconectar (resposta)", e?.code || e); }
    }
    if (["cancelada", "perdida"].includes(x.status) || (x.status === "encerrada" && x.encerradaPor !== eu)) encerrar(x.status, false);
    // Atendida ou recusada em OUTRO aparelho da mesma conta (celular e computador tocam juntos): este para de tocar.
    else if (!ctx.conexao && (x.status === "aceita" || (["recusada", "ocupada"].includes(x.status) && x.encerradaPor === eu))) {
      ctx.pararCampainha?.(); ctx.tela.situacao.textContent = x.status === "aceita" ? "Atendida em outro aparelho" : x.status === "ocupada" ? "Você está em outra ligação" : "Recusada";
      entrada?.travar(); setTimeout(() => encerrar(x.status, false), 1500);
    }
  }, () => {});
}

// Fica ouvindo chamadas para esta pessoa (em qualquer página). Uma vez por aba.
// Só UMA janela do site ouve por aparelho/aba (veja comum()): a página de cima sempre assume; um quadro só assume se
// ninguém está ouvindo, e confere de 4 em 4 s se quem ouvia saiu (trocou de página, fechou).
export function ouvirChamadas(uid) {
  if (!uid || !db()) return;
  // Lista de conversas nativa do app (rede-app.js / mensagens-app.js): deixa o Firebase do app pronto na mesma conta.
  window.__hfNativaPronta = () => nativaPronta(uid);
  if (window.top === window) nativaPronta(uid); // no app: deixa a ligação nativa pronta (entra no Firebase do celular)
  if (window.__hfChamadas === uid || window.__hfChamadasEspera === uid) return;
  window.__hfChamadasParar?.(); window.__hfChamadasParar = null; window.__hfChamadas = null;
  clearInterval(window.__hfChamadasVigia);
  window.__hfChamadasEspera = uid;
  const assumir = () => {
    const R = comum();
    if (window.top !== window && R.dono !== window && vivo(R.dono, "__hfChamadas", uid)) return false;
    R.dono = window;
    clearInterval(window.__hfChamadasVigia); window.__hfChamadasEspera = null;
    ligarOuvinte(uid);
    return true;
  };
  if (!assumir()) window.__hfChamadasVigia = setInterval(assumir, 4000);
}
function ligarOuvinte(uid) {
  const vistas = new Set();
  let primeira = true;
  const parar = onSnapshot(query(collection(db(), "chamadas"), where("para", "==", uid), where("status", "==", "chamando")), { includeMetadataChanges: true }, (s) => {
    // Outra janela assumiu (a página de cima abriu o site): esta para de ouvir e volta a esperar a vez.
    if (comum().dono !== window) { parar(); window.__hfChamadas = null; window.__hfChamadasParar = null; ouvirChamadas(uid); return; }
    s.docChanges().forEach((ch) => {
      if (ch.type !== "added" || vistas.has(ch.doc.id)) return;
      vistas.add(ch.doc.id);
      const d = ch.doc.data();
      // Relógio do aparelho adiantado (hora manual, computador com a pilha fraca): antes, com 45 s ou mais de diferença,
      // a ligação NUNCA tocava; com menos, tocava só 3 s. Agora a ligação que chega com a página aberta toca os 45 s
      // inteiros (quem ligou desiste nesse tempo e grava "perdida"); só as que já estavam no banco ao abrir a página
      // usam a hora de criação, para não tocar uma antiga que ficou "chamando".
      const idade = Date.now() - (d.criadoEm?.toMillis?.() ?? Date.now());
      let restante = TOCANDO_MS;
      if (primeira) { if (idade > TOCANDO_MS + 15000) return; restante = Math.min(TOCANDO_MS, Math.max(3000, TOCANDO_MS - Math.max(0, idade))); }
      else if (idade > 30 * 60000) return; // a escuta voltou depois de horas sem internet: chamada velha
      receber(ch.doc.id, d, restante);
    });
    if (!s.metadata.fromCache) primeira = false; // a 1ª resposta do servidor ainda é "o que já estava lá"
  }, (e) => console.warn("[Chamadas]", e?.code || e));
  window.__hfChamadas = uid; window.__hfChamadasParar = parar;
}
// Saiu da página (trocou de página, fechou a aba) no meio da ligação: avisa o outro lado na hora (antes ele ficava
// falando sozinho até a rede perceber) e libera a vez de ouvir para outra janela.
addEventListener("pagehide", () => {
  // Ligação AINDA TOCANDO aqui (o app estava no fundo e a pessoa tocou em "Atender" na notificação: o app troca para a
  // ligacao.html): só fecha esta tela, sem recusar. Antes recusava, e a página da ligação abria em "A chamada já
  // terminou" (21/12/2026). Em andamento ou quem ligou: encerra e avisa o outro lado, como antes.
  if (atual?.tocandoAqui) atual.soltar?.(); else atual?.encerrarJa?.();
  const R = comum(); if (R.dono === window) R.dono = null;
  marcarOcupado(false);
});

// ---------- como cada ligação aparece (cartão no chat, prévia da conversa e aba Chamadas) ----------
// Um texto só para os três lugares (antes o cartão dizia "cancelada" e o registro "Não atendida" para a mesma ligação).
// saiu = eu liguei. Quem recebe vê "perdida" quando não atendeu (cancelada ou sem resposta), como nos celulares.
export function duracaoTexto(seg) {
  const s = Math.max(0, Math.round(Number(seg) || 0));
  if (s < 60) return `${s} s`;
  if (s < 3600) { const m = Math.floor(s / 60), r = s % 60; return r ? `${m} min ${String(r).padStart(2, "0")} s` : `${m} min`; }
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return m ? `${h} h ${String(m).padStart(2, "0")} min` : `${h} h`;
}
// { modo audio|video, resultado encerrada|cancelada|perdida|recusada|aceita|chamando, duracao (s), saiu }
// → { titulo, estado, tom ok|neutro|perdida, perdida, falou, direcao }
export function descreverChamada({ modo, resultado, duracao = 0, saiu = true }) {
  const qual = modo === "video" ? "Chamada de vídeo" : "Chamada de voz";
  const direcao = saiu ? "Feita" : "Recebida";
  const res = resultado === "chamando" ? "perdida" : resultado;
  if (res === "aceita" || (res === "encerrada" && duracao > 0)) {
    return { titulo: qual, estado: duracao > 0 ? duracaoTexto(duracao) : "Atendida", tom: "ok", perdida: false, falou: true, direcao };
  }
  if (res === "encerrada") return { titulo: qual, estado: "Não conectou", tom: "neutro", perdida: false, falou: false, direcao };
  if (saiu) {
    const estado = { cancelada: "Cancelada", perdida: "Sem resposta", recusada: "Não atendida", ocupada: "Ocupado" }[res] || "Não atendida";
    return { titulo: qual, estado, tom: "neutro", perdida: false, falou: false, direcao };
  }
  if (res === "recusada") return { titulo: qual, estado: "Você recusou", tom: "neutro", perdida: false, falou: false, direcao };
  return { titulo: qual + " perdida", estado: "Perdida", tom: "perdida", perdida: true, falou: false, direcao: "Perdida" };
}
// Texto curto (prévia da conversa, registro da equipe): "Chamada de voz · 2 min 05 s", "Chamada de vídeo perdida".
export function textoChamada(c, saiu = true) {
  const d = descreverChamada({ modo: c?.modo, resultado: c?.resultado, duracao: c?.duracao, saiu });
  return d.perdida ? d.titulo : `${d.titulo} · ${d.estado}`;
}
