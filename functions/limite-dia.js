// Limites por dia contra spam nas ações que passam pelo servidor (pedido do dono, 01/01/2027). O contador fica em servidor_limites/{uid}, o mesmo documento dos
// outros limites do dia (ocorrências, Help, presentes, arquivos): só o servidor lê e grava. Os números são folgados: quem usa de verdade não chega neles.
import { HttpsError } from "firebase-functions/v2/https";
export const LIMITES_DIA = {
  negNovo: [10, "Você já criou 10 perfis de negócio hoje. Tente amanhã."],
  anuNovo: [20, "Você já criou 20 anúncios de imóveis hoje. Tente amanhã."],
  negMuda: [300, "Muitas alterações nos seus negócios hoje. Tente amanhã."],
  avalia: [30, "Você já fez 30 avaliações ou mudanças de avaliação hoje. Tente amanhã."],
  avalResp: [150, "Muitas respostas hoje. Tente amanhã."],
  perfilMuda: [60, "Muitas mudanças no seu perfil hoje. Tente amanhã."],
  corrida: [30, "Você já fez 30 pedidos de corrida ou entrega hoje. Tente amanhã."],
  corridaCad: [20, "Muitas alterações no cadastro hoje. Tente amanhã."],
  veiculo: [30, "Muitas alterações nos veículos hoje. Tente amanhã."],
  supMsg: [150, "Muitas mensagens no suporte hoje. Tente amanhã."],
  planoPed: [15, "Muitos pedidos de plano hoje. Tente amanhã."],
  seguir: [200, "Você já seguiu 200 pessoas hoje. Tente amanhã."],
  vinculo: [30, "Muitos pedidos de vínculo hoje. Tente amanhã."]
};
const diaBR = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
// Conta MAIS UM e recusa quando passou. Numa transação: vários pedidos mandados juntos não passam do limite.
export async function contarDia(db, uid, tipo) {
  const [max, texto] = LIMITES_DIA[tipo], ref = db.doc(`servidor_limites/${uid}`), dia = diaBR();
  await db.runTransaction(async (tx) => {
    const d = (await tx.get(ref)).data() || {}, n = d.dia === dia ? Number(d[tipo]) || 0 : 0;
    if (n >= max) throw new HttpsError("resource-exhausted", texto, { hf: true });
    // Dia novo: começa do zero (sem merge), como em roubos.js.
    if (d.dia === dia) tx.set(ref, { [tipo]: n + 1 }, { merge: true }); else tx.set(ref, { dia, [tipo]: 1 });
  });
}
// Para os gatilhos (o que a pessoa grava direto no banco): true = ainda cabe hoje. Erro do contador não atrapalha ninguém.
export async function cabeHoje(db, uid, tipo) {
  try { await contarDia(db, uid, tipo); return true; } catch (e) { if (e?.code === "resource-exhausted" && e.details?.hf) return false; console.warn("limite-dia", tipo, e?.message || e); return true; }
}
