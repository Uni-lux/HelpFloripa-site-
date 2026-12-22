// =====================================================
// Mensagens guardadas no aparelho (09/11/2026, pedido do dono: "como no WhatsApp"). Sem dependências.
// Ao abrir uma conversa, as últimas mensagens aparecem NA HORA a partir do aparelho (IndexedDB hf-msgs, por conta) e o
// servidor só manda o que é novo: o mensagens-app.js escuta apenas as mensagens criadas depois da última guardada
// (com 15 min de folga, porque editar/apagar só vale até 10 min do envio). Assim cada abertura lê poucas mensagens
// em vez das 150 de sempre. Uma vez por dia a conversa é relida inteira (pega o que foi apagado de vez depois de 24 h).
// =====================================================
const BANCO = "hf-msgs", LOJA = "conversas";
export const GUARDAR = 600;               // mensagens guardadas por conversa (19/12/2026: eram 200)
export const MAX_CONVERSAS = 400;         // as menos usadas saem (eram 80)
export const FOLGA_MS = 15 * 60 * 1000;   // janela do "só o que é novo"
export const CHEIO_MS = 24 * 60 * 60 * 1000;

let dbP = null;
function abrir() {
  if (dbP) return dbP;
  dbP = new Promise((ok, erro) => {
    if (!("indexedDB" in self)) return erro(new Error("sem IndexedDB"));
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(LOJA, { keyPath: "k" }); s.createIndex("uid", "uid"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  }).catch((e) => { dbP = null; throw e; });
  return dbP;
}
const req = (r) => new Promise((ok, erro) => { r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
async function loja(modo) { const db = await abrir(); return db.transaction(LOJA, modo).objectStore(LOJA); }

const ehData = (v) => !!v && typeof v === "object" && typeof v.toMillis === "function" && typeof v.seconds === "number";
function paraTexto(lista) {
  return JSON.stringify(lista, function (k, v) {
    const orig = this[k];
    if (ehData(orig)) return { __ts: [orig.seconds, orig.nanoseconds || 0] };
    return v;
  });
}
function deTexto(texto, Timestamp) {
  return JSON.parse(texto, (k, v) => (v && typeof v === "object" && Array.isArray(v.__ts) && Object.keys(v).length === 1
    ? new Timestamp(Number(v.__ts[0]) || 0, Number(v.__ts[1]) || 0) : v));
}
const msDe = (t) => t?.toMillis?.() ?? 0;

// { msgs, salvoEm, cheioEm, temMais } ou null
export async function lerConversa(uid, conv, Timestamp) {
  try {
    const s = await loja("readonly");
    const it = await req(s.get(uid + "|" + conv));
    if (!it?.texto) return null;
    const msgs = deTexto(it.texto, Timestamp);
    return Array.isArray(msgs) && msgs.length ? { msgs, salvoEm: it.salvoEm || 0, cheioEm: it.cheioEm || 0, temMais: !!it.temMais } : null;
  } catch { return null; }
}

// Guarda as últimas (sem as que ainda estão saindo). cheio = veio da leitura completa (vale por 24 h).
const pendentes = new Map();
export function guardarConversa(uid, conv, msgs, { cheio = false, temMais = false } = {}) {
  const k = uid + "|" + conv;
  const antes = pendentes.get(k);
  clearTimeout(antes?.t);
  const dados = { msgs, cheio: cheio || !!antes?.cheio, temMais };
  const t = setTimeout(() => { pendentes.delete(k); gravar(uid, conv, dados).catch(() => {}); }, 600);
  pendentes.set(k, { t, cheio: dados.cheio });
}
// Teto por conversa (19/12/2026): fotos podem vir dentro da mensagem (data:, até ~700 KB cada). Passou de 20 MB, as
// mais antigas saem do aparelho (continuam no servidor: "carregar anteriores").
export const MAX_BYTES = 20 * 1024 * 1024;
async function gravar(uid, conv, { msgs, cheio, temMais }) {
  const validas = msgs.filter((m) => !m.pendente && msDe(m.criadoEm));
  if (validas.length > GUARDAR) temMais = true; // as que não couberam continuam no servidor ("carregar anteriores")
  let lista = validas.slice(-GUARDAR).map(({ pendente, ...m }) => m);
  if (!lista.length) return;
  let texto = paraTexto(lista);
  while (texto.length > MAX_BYTES && lista.length > 20) { lista = lista.slice(Math.ceil(lista.length * 0.15)); texto = paraTexto(lista); temMais = true; }
  const s = await loja("readwrite");
  const k = uid + "|" + conv;
  const ja = await req(s.get(k));
  await req(s.put({ k, uid, conv, texto, salvoEm: Date.now(), cheioEm: cheio ? Date.now() : (ja?.cheioEm || 0), temMais: !!temMais }));
  anotarUltima(uid, conv, maisRecente(lista));
  podar(uid).catch(() => {});
}
let podadoEm = 0;
async function podar(uid) {
  if (Date.now() - podadoEm < 60000) return; podadoEm = Date.now();
  const s = await loja("readwrite");
  const todas = await req(s.index("uid").getAll(uid));
  if (todas.length <= MAX_CONVERSAS) return;
  const sai = todas.sort((a, b) => (b.salvoEm || 0) - (a.salvoEm || 0)).slice(MAX_CONVERSAS);
  sai.forEach((x) => { s.delete(x.k); anotarUltima(uid, x.conv, 0); });
}
export async function esquecerConversa(uid, conv) { try { const s = await loja("readwrite"); await req(s.delete(uid + "|" + conv)); anotarUltima(uid, conv, 0); } catch {} }

// Índice pequeno (localStorage, por conta): conversa → hora da última mensagem guardada. A sincronia em segundo plano
// (sincronia-msgs.js) compara com a hora da conversa no servidor sem abrir os textos guardados.
const chaveIndice = (uid) => "hf-msgs-ultima-" + uid;
export function ultimasGuardadas(uid) { try { return JSON.parse(localStorage.getItem(chaveIndice(uid)) || "{}") || {}; } catch { return {}; } }
function anotarUltima(uid, conv, quando) {
  try {
    const m = ultimasGuardadas(uid);
    if (quando) m[conv] = quando; else delete m[conv];
    localStorage.setItem(chaveIndice(uid), JSON.stringify(m));
  } catch {}
}
// Grava já (sem esperar), para a sincronia em segundo plano.
export function guardarAgora(uid, conv, msgs, opc = {}) { return gravar(uid, conv, { msgs, cheio: !!opc.cheio, temMais: !!opc.temMais }); }
// Quantas conversas e mensagens estão guardadas (tela "Armazenamento" das Configurações).
export async function resumoGuardado(uid) {
  const m = ultimasGuardadas(uid);
  let msgs = 0;
  try { const s = await loja("readonly"); const todas = await req(s.index("uid").getAll(uid)); todas.forEach((x) => { msgs += (x.texto.match(/"criadoEm"/g) || []).length; }); return { conversas: todas.length, mensagens: msgs }; }
  catch { return { conversas: Object.keys(m).length, mensagens: 0 }; }
}
export async function apagarTudo(uid) {
  try { const s = await loja("readwrite"); const todas = await req(s.index("uid").getAll(uid)); todas.forEach((x) => s.delete(x.k)); } catch {}
  try { localStorage.removeItem(chaveIndice(uid)); } catch {}
  apagarListas(uid);
}

// A última lista de conversas e a de chamadas, do jeito que estavam na tela (22/12/2026): o Mensagens desenha com elas NA
// HORA, antes de o Firebase abrir a cópia dele e de o servidor responder. Ficam no localStorage (leitura imediata), só as
// primeiras; saem ao sair da conta e em "Apagar as cópias deste aparelho". tipo: "msgs" | "cham".
const chaveLista = (tipo, uid) => `hf-lista-${tipo}-${uid}`;
const esperaLista = {};
export function lerLista(tipo, uid, Timestamp) {
  try { const x = deTexto(localStorage.getItem(chaveLista(tipo, uid)) || "null", Timestamp); return x && x.v === 1 ? x : null; } catch { return null; }
}
// montar(): devolve o que guardar (só é chamada depois de a lista sossegar; null = não guarda).
export function guardarLista(tipo, uid, montar) {
  clearTimeout(esperaLista[tipo]);
  esperaLista[tipo] = setTimeout(() => {
    try { const x = montar(); if (x) localStorage.setItem(chaveLista(tipo, uid), paraTexto({ v: 1, ...x })); }
    catch { try { localStorage.removeItem(chaveLista(tipo, uid)); } catch {} } // aparelho cheio: sem a cópia, abre como antes
  }, 700);
}
export function apagarListas(uid) {
  ["msgs", "cham"].forEach((t) => { clearTimeout(esperaLista[t]); try { localStorage.removeItem(chaveLista(t, uid)); } catch {} });
}

// Enquanto o servidor não respondeu (sem internet, ou só a cópia do Firebase, que pode estar incompleta): nada do que está
// guardado some da tela; o que veio agora só acrescenta ou atualiza.
export function somar(guardadas, chegaram) {
  const novas = new Map(chegaram.map((m) => [m.id, m]));
  const lista = guardadas.map((m) => { const n = novas.get(m.id); novas.delete(m.id); return n || m; }).concat([...novas.values()]);
  return lista.sort((a, b) => (msDe(a.criadoEm) || Infinity) - (msDe(b.criadoEm) || Infinity));
}

// Junta o que está guardado com o que o servidor mandou da janela "só o novo": as antigas ficam, as da janela vêm
// do servidor (assim uma editada/apagada na janela aparece certa e uma apagada de vez some).
export function juntar(guardadas, doServidor, corteMs) {
  const antigas = guardadas.filter((m) => msDe(m.criadoEm) <= corteMs);
  const ids = new Set(doServidor.map((m) => m.id));
  return antigas.filter((m) => !ids.has(m.id)).concat(doServidor);
}
export const maisRecente = (msgs) => msgs.reduce((x, m) => Math.max(x, msDe(m.criadoEm)), 0);
