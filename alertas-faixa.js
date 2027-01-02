// =====================================================
// Faixa "SOS · Pets · Alertas" no Mural da Comunidade: quantos pedidos de ajuda, pets perdidos e alertas de
// roubo há perto agora (leva para alertas.html). Lê só quando há posição guardada (GPS do aparelho).
// =====================================================
import { sosPerto } from "./sos-perto.js?v=59";
import { vizinhos } from "./alertas-base.js?v=3";
import { posicaoGuardada } from "./perto.js?v=3";
import { EM_BREVE } from "./em-breve.js?v=4";
// Guardado 3 min nesta aba: o Mural abre muitas vezes e o número é só um aviso.
async function quantosHelp(pos) {
  const k = "hf-help-perto-n", onde = `${pos.lat.toFixed(2)},${pos.lng.toFixed(2)}`;
  try { const g = JSON.parse(sessionStorage.getItem(k)); if (g?.onde === onde && Date.now() - g.em < 180000) return g.n; } catch {}
  try {
    const n = (await sosPerto(pos, 25)).length;
    try { sessionStorage.setItem(k, JSON.stringify({ onde, em: Date.now(), n })); } catch {}
    return n;
  } catch { return null; }
}
const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
(async () => {
  const faixa = document.getElementById("muAlertas");
  if (!faixa) return;
  // Roubos ficaram para a próxima atualização (em-breve.js): o cartão "Alertas" sai.
  if (EM_BREVE.roubos) faixa.querySelector(".mu-al.roubos")?.remove();
  for (let i = 0; i < 100 && !window.firebaseDb; i++) await new Promise((r) => setTimeout(r, 100));
  const pos = posicaoGuardada();
  if (!window.firebaseDb || !pos) return;
  try {
    const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const db = window.firebaseDb, perto = vizinhos(pos.lat, pos.lng, 4);
    const contar = (sel, n) => {
      const b = faixa.querySelector(sel + " b"); if (b) { b.textContent = n > 9 ? "9+" : String(n); b.classList.toggle("tem", n > 0); }
      if (n > 0) b?.closest("a").setAttribute("aria-label", `${b.closest("a").lastElementChild.textContent}, ${n > 9 ? "mais de 9" : n} perto`);
    };
    const [, pets, oc] = await Promise.all([
      null, // o Help vem do servidor, por fora: não segura os outros dois
      fs.getDocs(fs.query(fs.collection(db, "pets"), fs.where("visivel", "==", true), fs.where("status", "==", "perdido"), fs.where("geo4", "in", perto), fs.limit(30))).catch(() => null),
      EM_BREVE.roubos ? null : fs.getDocs(fs.query(fs.collection(db, "ocorrencias"), fs.where("status", "==", "ativo"), fs.where("geo4", "in", perto), fs.limit(30))).catch(() => null)
    ]);
    quantosHelp(pos).then((n) => { if (n != null) contar(".sos", n); });
    if (pets) contar(".pets", pets.size);
    if (oc) contar(".roubos", oc.docs.filter((d) => Date.now() - ms(d.data().quando) < 7 * 864e5).length);
  } catch {}
})();
