// =====================================================
// Pedidos de Help perto de uma posição (23/12/2026): quem responde é o servidor (functions/help.js, ação "perto"), que confere
// bloqueio, suspensão e e-mail e manda só o que o cartão mostra. Usado em alertas.html e na faixa do Mural.
// Servidor sem resposta (ou a função ainda não publicada): lê direto pelas regras, que aceitam isso só até 06/01/2027.
// Erro de propósito do servidor vem com `motivo: true` (mostrar o texto).
// =====================================================
import { chamarFuncao } from "./funcoes.js?v=9";
import { vizinhos, sosVivo, distKm } from "./alertas-base.js?v=3";
export async function sosPerto(pos, raio = 10) {
  try {
    const r = await chamarFuncao("help", "perto", { lat: pos.lat, lng: pos.lng, precisao: 0, raio }, 12000);
    if (!Array.isArray(r?.itens)) throw new Error("resposta");
    return r.itens.map((s) => ({ ...s, criadoEm: s.em }));
  } catch (e) {
    if (["permission-denied", "resource-exhausted", "unauthenticated"].includes(e?.code)) { e.motivo = true; throw e; }
    const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"), eu = window.firebaseAuth?.currentUser?.uid;
    // getDocsFromServer: sem internet dá erro em vez de "ninguém perto".
    const s = await fs.getDocsFromServer(fs.query(fs.collection(window.firebaseDb, "sos"), fs.where("publico", "==", true), fs.where("status", "in", ["aberto", "atendido"]), fs.where("geo4", "in", vizinhos(pos.lat, pos.lng, 4)), fs.limit(50)));
    const { escondido } = await import("./rede.js?v=262").catch(() => ({}));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => sosVivo(x) && x.uid !== eu && !escondido?.(x.uid) && (distKm(pos, x) ?? 0) <= raio).sort((a, b) => distKm(pos, a) - distKm(pos, b));
  }
}
