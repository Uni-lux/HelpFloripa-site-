// =====================================================
// Mensagens baixadas em segundo plano, como no WhatsApp (19/12/2026). Sem dependências além do cache-msgs.js.
// Quem escuta a lista de conversas (rede.js, categoria.js e a página de Mensagens) chama `sincronizarMensagens` com as
// conversas e a hora da última atividade de cada uma. Com a tela à vista e com internet, até 15 conversas por vez (5 com
// economia de dados) que tiveram mensagem nova desde a última guardada são baixadas para o aparelho (IndexedDB do
// cache-msgs.js): só as mensagens NOVAS (desde a última guardada, com a folga de 15 min de editar/apagar); conversa
// nunca guardada: as últimas 60. Assim abrir a conversa (também sem internet) mostra tudo na hora, e cada mensagem é
// lida do servidor uma vez só. Fotos e áudios do Storage dessas mensagens vão para o service worker guardar.
// Várias abas/quadros: uma só baixa de cada vez (navigator.locks); a que chega depois vê pelo índice que já foi feito.
// =====================================================
import { lerConversa, guardarAgora, ultimasGuardadas, juntar, maisRecente, FOLGA_MS } from "./cache-msgs.js?v=2";

export const POR_VEZ = 15, POR_VEZ_ECONOMIA = 5, INICIAIS = 60, MAX_NOVAS = 300, MARGEM_MS = 2000;
// Conversa nunca guardada só desce sozinha se teve atividade nos últimos 6 meses (as antigas descem ao abrir).
export const RECENTE_MS = 180 * 24 * 3600 * 1000;
const TENTADAS = "hf-sinc-msgs-tentadas";
let pedido = null, tempo = 0, rodando = false, esperandoTela = false;

const ms = (t) => (typeof t === "number" ? t : t?.toMillis?.() ?? 0);
function economia() { try { const c = navigator.connection; return !!(c && (c.saveData || /2g/.test(c.effectiveType || ""))); } catch { return false; } }
function tentadas() { try { return JSON.parse(sessionStorage.getItem(TENTADAS) || "{}") || {}; } catch { return {}; } }
function anotarTentada(id, quando) {
  try { const t = tentadas(); t[id] = quando; const ks = Object.keys(t); if (ks.length > 400) delete t[ks[0]]; sessionStorage.setItem(TENTADAS, JSON.stringify(t)); } catch {}
}

// lista: [{ id, quando (ms da última atividade da conversa) }]; exceto: conversa aberta na tela (ela guarda sozinha).
export function sincronizarMensagens(fs, db, uid, lista, { exceto = "" } = {}) {
  if (!uid || !Array.isArray(lista)) return;
  pedido = { fs, db, uid, lista, exceto };
  clearTimeout(tempo);
  // Logo que a página abre, a internet é dela: as mensagens descem depois (20/12/2026, 4G lento depois do PR #307).
  const t = typeof performance !== "undefined" ? performance.now() : 1e9;
  tempo = setTimeout(rodar, Math.max(2500, (self.__hfTesteSinc ? 0 : 12000) - t));
}

async function rodar() {
  const p = pedido;
  if (!p || rodando) return;
  if (navigator.onLine === false) return;
  if (document.visibilityState === "hidden") {
    if (!esperandoTela) {
      esperandoTela = true;
      addEventListener("visibilitychange", function f() { if (document.visibilityState === "visible") { removeEventListener("visibilitychange", f); esperandoTela = false; rodar(); } });
    }
    return;
  }
  rodando = true;
  try {
    const trabalho = () => baixar(p);
    if (navigator.locks?.request) await navigator.locks.request("hf-sinc-msgs-" + p.uid, { ifAvailable: true }, (lock) => (lock ? trabalho() : null));
    else await trabalho();
  } catch {} finally { rodando = false; }
  if (pedido !== p) { clearTimeout(tempo); tempo = setTimeout(rodar, 1500); }
}

// O que falta baixar: conversas com atividade depois da última mensagem guardada (e que não foram tentadas nesta sessão
// com a mesma hora: uma conversa que mudou sem mensagem nova, como apagar, não é relida a cada aviso).
export function faltando(uid, lista, exceto = "", limite = POR_VEZ) {
  const ult = ultimasGuardadas(uid), ja = tentadas();
  return lista
    .filter((c) => c?.id && c.id !== exceto && ms(c.quando) > (ult[c.id] || 0) + MARGEM_MS && (ja[c.id] || 0) < ms(c.quando)
      && (ult[c.id] || Date.now() - ms(c.quando) < RECENTE_MS))
    .sort((a, b) => ms(b.quando) - ms(a.quando))
    .slice(0, limite);
}

async function baixar({ fs, db, uid, lista, exceto }) {
  const fila = faltando(uid, lista, exceto, economia() ? POR_VEZ_ECONOMIA : POR_VEZ);
  const midias = [];
  for (const c of fila) {
    if (navigator.onLine === false) break;
    try {
      const col = fs.collection(db, "conversas", c.id, "mensagens");
      const guardada = await lerConversa(uid, c.id, fs.Timestamp);
      let todas, novas, cheio = false, temMais = !!guardada?.temMais, snap;
      if (guardada) {
        const corte = maisRecente(guardada.msgs) - FOLGA_MS;
        snap = await fs.getDocs(fs.query(col, fs.where("criadoEm", ">", fs.Timestamp.fromMillis(corte)), fs.orderBy("criadoEm", "asc"), fs.limit(MAX_NOVAS)));
        if (snap.size >= MAX_NOVAS) snap = null; // muitas: guarda as últimas como uma conversa nova (o resto vem pelo "carregar anteriores")
        else { novas = snap.docs.map((d) => ({ id: d.id, ...d.data() })); todas = juntar(guardada.msgs, novas, corte); }
      }
      if (!todas) {
        snap = await fs.getDocs(fs.query(col, fs.orderBy("criadoEm", "asc"), fs.limitToLast(INICIAIS)));
        novas = todas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        cheio = true; temMais = snap.size >= INICIAIS;
      }
      if (snap.metadata?.fromCache) break; // a conexão caiu no meio: o que veio da cópia do Firebase não é a verdade do servidor
      anotarTentada(c.id, ms(c.quando));
      if (todas.length) await guardarAgora(uid, c.id, todas, { cheio, temMais });
      for (const m of novas) {
        const u = String(m.arquivoUrl || "");
        if ((/^https:\/\/firebasestorage\.googleapis\.com\//.test(u) || (location.hostname === "127.0.0.1" && /^http:\/\/127\.0\.0\.1:9199\//.test(u)))
          && (m.tipoArquivo === "imagem" || m.tipoArquivo === "audio")) midias.push(u);
      }
    } catch (e) {
      if (e?.code === "permission-denied" || e?.code === "not-found") anotarTentada(c.id, ms(c.quando));
      else break; // sem conexão / servidor fora: tenta na próxima vez
    }
  }
  if (midias.length) navigator.serviceWorker?.controller?.postMessage({ tipo: "hf-guardar-fotos", urls: midias.slice(-40) });
  return fila.length;
}
