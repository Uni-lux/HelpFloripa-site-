// A última lista que a pessoa viu, guardada no aparelho (27/12/2026): as vitrines abrem com ela na hora e a do servidor entra por trás. Sem dependências.
// Só o que já é público no site; sai do aparelho junto com a conta (confirmar.js).
const BANCO = "hf-copias", LOJA = "listas";
const abrir = () => new Promise((ok, no) => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore(LOJA); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
async function fazer(modo, fn) {
  const b = await abrir();
  try { return await new Promise((ok, no) => { const t = b.transaction(LOJA, modo), r = fn(t.objectStore(LOJA)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { b.close(); }
}
/** Datas do Firestore viram { __ts }: `data(seg, nano)` as refaz na leitura. */
export async function lerCopia(chave, data, validade = 3 * 864e5) {
  try {
    const x = await Promise.race([fazer("readonly", (l) => l.get(chave)), new Promise((ok) => setTimeout(ok, 700))]);
    if (!x || Date.now() - x.em > validade || x.em > Date.now() + 60000) return null;
    return JSON.parse(x.t, (k, v) => (v && typeof v === "object" && Array.isArray(v.__ts) ? data(Number(v.__ts[0]) || 0, Number(v.__ts[1]) || 0) : v));
  } catch { return null; }
}
export function textoDaCopia(o) {
  return JSON.stringify(o, function (k, v) { const x = this[k]; return x && typeof x === "object" && typeof x.seconds === "number" && typeof x.toMillis === "function" ? { __ts: [x.seconds, x.nanoseconds || 0] } : v; });
}
export async function guardarCopia(chave, texto) { if (texto.length > 3e6) return; try { await fazer("readwrite", (l) => l.put({ em: Date.now(), t: texto }, chave)); } catch {} }
export async function apagarCopias() { try { await fazer("readwrite", (l) => l.clear()); } catch {} }
