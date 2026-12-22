// =====================================================
// Anexos das Notas (22/12/2026): foto, áudio e arquivo (PDF, Word, Excel, PowerPoint, texto). Sem dependências do rede.js.
// Entram na nota na hora e ficam NESTE aparelho (IndexedDB) até o servidor conferir e guardar (documentos.js): sem internet
// nada se perde, sobe quando ela volta. Anexo da nota: { id, tipo: imagem|audio|arquivo, nome, tam, dur?, em, url | pend: true }.
// Usado pelas Notas e pelo "Guardar nas Notas" das Mensagens.
// =====================================================
import { comoDocumento, enviarArquivo, problemaDoc, TIPOS_TEXTO, MAX_DOC } from "./documentos.js?v=1";

export const MAX_ANEXOS = 20;
const ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
export const novoIdAnexo = () => [...crypto.getRandomValues(new Uint8Array(20))].map((v) => ALFA[v % ALFA.length]).join("");

// ---------- guardados no aparelho ----------
let abrindo = null;
function banco() {
  return (abrindo ||= new Promise((ok, erro) => {
    const r = indexedDB.open("hf-notas-anexos", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("a", { keyPath: "id" }).createIndex("uid", "uid");
    r.onsuccess = () => ok(r.result); r.onerror = () => { abrindo = null; erro(r.error); };
  }));
}
async function noBanco(modo, fn) {
  const db = await banco();
  return new Promise((ok, erro) => { const t = db.transaction("a", modo), p = fn(t.objectStore("a")); t.oncomplete = () => ok(p?.result); t.onerror = t.onabort = () => erro(t.error); });
}
// uid sempre conferido: outra conta no mesmo aparelho não vê nem envia os anexos desta.
export const lerPendente = async (uid, id) => { const x = await noBanco("readonly", (s) => s.get(id)).catch(() => null); return x?.uid === uid ? x : null; };
export const pendentesDe = (uid) => noBanco("readonly", (s) => s.index("uid").getAll(uid)).then((l) => l || [], () => []);
export const tirarPendente = (id) => noBanco("readwrite", (s) => s.delete(id)).catch(() => {});

// Prepara o que a pessoa escolheu e guarda no aparelho. Devolve o anexo (com pend) ou lança o motivo.
export async function prepararAnexo(uid, notaId, arq, { dur = 0 } = {}) {
  // Cópia para a memória já: no Android a permissão de ler o arquivo escolhido pode acabar logo depois.
  try { arq = new File([await arq.arrayBuffer()], arq.name || "arquivo", { type: arq.type }); } catch { throw new Error("Não deu para abrir o arquivo. Se ele está na nuvem, baixe no celular e escolha de novo."); }
  let tipo = "arquivo";
  if (arq.type.startsWith("video/") || /\.(mp4|mov|mkv|avi)$/i.test(arq.name)) throw new Error("Vídeos ainda não entram nas Notas. Envie foto, áudio ou arquivo.");
  if (arq.type.startsWith("image/") && arq.type !== "image/svg+xml") { tipo = "imagem"; arq = await reduzir(arq); }
  else if (arq.type.startsWith("audio/")) { tipo = "audio"; if (arq.size > MAX_DOC) throw new Error("O áudio deve ter até 20 MB."); }
  else {
    const doc = comoDocumento(arq), problema = await problemaDoc(doc || arq);
    if (problema) throw new Error(problema.replace(`Envie ${TIPOS_TEXTO}`, `Envie foto, áudio, ${TIPOS_TEXTO}`));
    arq = doc || arq;
  }
  if (!arq.size) throw new Error("O arquivo está vazio.");
  const a = { id: novoIdAnexo(), tipo, nome: String(arq.name || "arquivo").slice(0, 100), tam: arq.size, ...(dur ? { dur: Math.round(dur) } : {}), em: Date.now(), pend: true };
  try { await noBanco("readwrite", (s) => s.put({ id: a.id, uid, notaId, blob: arq, nome: a.nome })); }
  catch { throw new Error("O aparelho está sem espaço para guardar o anexo."); }
  return a;
}
async function reduzir(arq, lado = 2000) {
  const url = URL.createObjectURL(arq);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("Não foi possível abrir esta foto.")); i.src = url; });
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86));
    if (!b) throw new Error("Não foi possível abrir esta foto.");
    return new File([b], (arq.name || "foto").replace(/\.\w{1,5}$/, "") + ".jpg", { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}

// Sobe os que esperam, um por vez e em uma janela só (Notas e Mensagens podem estar abertas juntas).
// aoAndar(id, fração, texto) · pronto(notaId, id, { url, nome, tam, tipo }) · recusado(notaId, id, motivo)
let rodando = null, deNovo = false;
export function enviarPendentes(uid, eventos) {
  if (rodando) { deNovo = true; return rodando; }
  const rodar = async () => {
    do {
      deNovo = false;
      for (const p of await pendentesDe(uid)) {
        if (p.recusa) continue;
        if (navigator.onLine === false) return;
        if (!eventos.existe(p.notaId, p.id)) { if (Date.now() - (p.visto || 0) > 6e4 && p.visto) await tirarPendente(p.id); else if (!p.visto) await noBanco("readwrite", (s) => s.put({ ...p, visto: Date.now() })).catch(() => {}); continue; }
        try {
          const r = await enviarArquivo(new File([p.blob], p.nome, { type: p.blob.type }), { id: p.id, destino: "nota" }, (f, t) => eventos.aoAndar?.(p.id, f, t));
          await eventos.pronto(p.notaId, p.id, r);
          await tirarPendente(p.id);
        } catch (e) {
          if (e.definitivo) { await noBanco("readwrite", (s) => s.put({ ...p, recusa: e.message })).catch(() => {}); eventos.recusado?.(p.notaId, p.id, e.message); }
          else { eventos.parou?.(p.id, e.message); return; } // internet ou limite do dia: tenta mais tarde
        }
      }
    } while (deNovo);
  };
  rodando = (navigator.locks ? navigator.locks.request("hf-notas-anexos", rodar) : rodar()).finally(() => { rodando = null; });
  return rodando;
}

// ---------- apagar no servidor (com fila, para quando não há internet) ----------
const chaveFila = (uid) => `hf-notas-${uid}-apagar`;
const lerFila = (uid) => { try { return JSON.parse(localStorage.getItem(chaveFila(uid)) || "[]"); } catch { return []; } };
export async function apagarAnexos(uid, ids = []) {
  const fila = [...new Set([...lerFila(uid), ...ids])].slice(-500);
  const gravar = (l) => { try { if (l.length) localStorage.setItem(chaveFila(uid), JSON.stringify(l)); else localStorage.removeItem(chaveFila(uid)); } catch {} };
  gravar(fila);
  for (const id of ids) await tirarPendente(id);
  if (!fila.length || navigator.onLine === false) return;
  const { chamarFuncao } = await import("./funcoes.js?v=9");
  for (const id of fila) {
    try { await chamarFuncao("arquivos", "apagar", { id }); } catch (e) { if (!["permission-denied", "invalid-argument"].includes(e.code)) return; }
    gravar(lerFila(uid).filter((x) => x !== id));
  }
}

// ---------- "Guardar nas Notas" (Mensagens): cria a nota no aparelho; as Notas enviam ao abrir ----------
export async function guardarEmNota(uid, { texto = "", arquivo = null, dur = 0 }) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), agora = Date.now();
  const anexo = arquivo ? await prepararAnexo(uid, id, arquivo, { dur }) : null;
  const chave = `hf-notas-${uid}`, g = JSON.parse(localStorage.getItem(chave) || "null") || {};
  const n = { id, titulo: "", texto: String(texto).slice(0, 20000), cor: "", pasta: "", fixada: false, arquivada: false, lixeira: 0, prazo: "", criadoEm: agora, em: agora, ...(anexo ? { anexos: [anexo] } : {}) };
  localStorage.setItem(chave, JSON.stringify({ ...g, notas: [n, ...(g.notas || [])] }));
  return n;
}
