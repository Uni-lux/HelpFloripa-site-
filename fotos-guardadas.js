// Fotos da publicação que ainda não foi enviada (rede.js, rascunho automático): até 20 não cabem no localStorage, ficam no banco do aparelho. Uma lista por
// conta; saem ao publicar, ao descartar e ao sair da conta (confirmar.js). Sem dependências.
let bancoP = null;
const banco = () => (bancoP ||= new Promise((ok) => {
  try { const r = indexedDB.open("hf-publicacao", 1); r.onupgradeneeded = () => r.result.createObjectStore("fotos"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); }
}));
const usar = async (modo, fn) => { const b = await banco(); if (!b) return null; return new Promise((ok) => { try { const t = b.transaction("fotos", modo), r = fn(t.objectStore("fotos")); t.oncomplete = () => ok(modo === "readonly" ? r?.result ?? null : true); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } }); };
/** true = guardou. */
export const guardarFotosPub = (uid, fotos) => usar("readwrite", (s) => s.put(fotos, uid));
export const lerFotosPub = async (uid) => { const l = await usar("readonly", (s) => s.get(uid)); return Array.isArray(l) ? l.filter((f) => typeof f === "string") : []; };
export const apagarFotosPub = (uid) => usar("readwrite", (s) => (uid ? s.delete(uid) : s.clear()));
