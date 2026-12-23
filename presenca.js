// =====================================================
// Presença em todas as páginas: grava perfis_publicos.ultimoAcesso (o campo do "online" do chat e da bolinha verde das
// vitrines). É o ÚNICO lugar que manda o sinal de tempos em tempos. Quem desligou "Mostrar quando estou online"
// (ultimoAcesso = null, gravado pelas configurações do chat) continua escondido.
// 23/12/2026 (relato do dono: "mostrou que está online" sem a pessoa estar): o sinal vale 4 min (eram 10), sai a cada 2 min
// só com a página à vista e a pessoa mexendo, e em transação: sem internet ele se perde, em vez de ficar guardado e sair
// depois, quando a pessoa já não estava ali.
// =====================================================
import { doc, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const INTERVALO = 2 * 60000, PARADA_MS = 5 * 60000;
export const ONLINE_MS = 4 * 60000; // até 4 min depois do último sinal conta como "online"
export const estaOnline = (ultimoAcesso) => {
  const t = ultimoAcesso?.toMillis?.() ?? (ultimoAcesso?.seconds ? ultimoAcesso.seconds * 1000 : 0);
  return !!t && Date.now() - t < ONLINE_MS;
};

export function ligarPresenca(db, uid) {
  if (!db || !uid || window.__hfPresenca === uid) return;
  window.__hfPresenca = uid;
  const chave = "hf-presenca-" + uid;
  let gravando = false, mexeu = Date.now();
  // Tela acesa e esquecida não é "online"; numa ligação ou vendo um vídeo, é.
  const presente = () => Date.now() - mexeu < PARADA_MS || (() => { try { return !!window.top.__hfEmChamada || !!window.__hfEmChamada || [...document.querySelectorAll("video, audio")].some((m) => !m.paused); } catch { return false; } })();
  const marcar = async () => {
    if (document.hidden || navigator.onLine === false || gravando || !presente()) return;
    let ultimo = 0;
    try { ultimo = Number(localStorage.getItem(chave)) || 0; } catch {}
    if (Math.abs(Date.now() - ultimo) < INTERVALO) return;
    gravando = true;
    try { localStorage.setItem(chave, String(Date.now())); } catch {}
    try {
      const ref = doc(db, "perfis_publicos", uid);
      await runTransaction(db, async (t) => {
        const s = await t.get(ref);
        if (!s.exists() || s.data().ultimoAcesso === null || document.hidden) return; // escondeu, ou já saiu
        t.update(ref, { ultimoAcesso: serverTimestamp() });
      }, { maxAttempts: 2 });
    } catch (e) { console.warn("[Presença]", e?.code || e); }
    finally { gravando = false; }
  };
  marcar();
  setInterval(marcar, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { mexeu = Date.now(); marcar(); } });
  ["pointerdown", "keydown", "wheel", "touchmove"].forEach((ev) => addEventListener(ev, () => {
    const voltou = Date.now() - mexeu > PARADA_MS; mexeu = Date.now(); if (voltou) marcar();
  }, { passive: true, capture: true }));
}
