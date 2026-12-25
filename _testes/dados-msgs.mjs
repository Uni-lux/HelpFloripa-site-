// Conversas e chamadas da Ana para conferir a lista do app (MensagensNoAparelhoTest): rodar depois do seed.mjs.
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), U = JSON.parse(readFileSync("saida/seed-ids.json"));
const ha = (min) => Timestamp.fromMillis(Date.now() - min * 60000), id = (o) => [U.ana, o].sort().join("_");
const gente = [["dani", "Daniela Moreira da Silva"], ["edu", "Eduardo Lima"], ["fabi", "Fabiana Costa"], ["gui", "Guilherme Rocha"], ["hele", "Helena Prado"], ["bruno", "Bruno Reparos"]];
for (const [k, nome] of gente) await db.doc(`perfis_publicos/${U[k]}`).set({ nome, verificado: k === "bruno", ultimoAcesso: ha(k === "edu" ? 0.2 : 300) }, { merge: true });
const conv = (k, d, min, extra = {}) => db.doc(`conversas/${id(U[k])}`).set({ participantes: [U.ana, U[k]].sort(), atualizadoEm: ha(min), ...d, ...extra });
const nova = async (k, textos, min, extra) => {
  await conv(k, { ultimaMensagem: textos.at(-1), ultimaMensagemRemetenteId: U[k], lidoEm: { [U.ana]: ha(min + 500) } }, min, extra);
  for (const [i, t] of textos.entries()) await db.collection(`conversas/${id(U[k])}/mensagens`).add({ remetenteId: U[k], texto: t, criadoEm: ha(min + textos.length - i - 1) });
};
await db.recursiveDelete(db.doc(`conversas/${id(U.bruno)}`));
await nova("bruno", ["Oi, Ana", "Posso ir amanhã às 9h?", "Fica R$ 180 com o material"], 4, { contexto: { tipo: "servicos", titulo: "Bruno Reparos" } });
await conv("dani", { ultimaMensagem: "Combinado, obrigada!", ultimaMensagemRemetenteId: U.ana, lidoEm: { [U.dani]: ha(1) } }, 35, { fixadaPara: { [U.ana]: true } });
await conv("edu", { ultimaMensagem: "Mensagem de voz (0:12)", ultimaMensagemRemetenteId: U.ana, entregueEm: { [U.edu]: ha(50) } }, 60, { silenciadaPara: { [U.ana]: true } });
await conv("fabi", { ultimaMensagem: "📞 Chamada de voz perdida", ultimaMensagemRemetenteId: U.fabi, lidoEm: { [U.ana]: ha(5) } }, 1500);
await nova("gui", ["Oi! Vi seu perfil"], 90, { pedido: { de: U.gui, status: "pendente", em: ha(90) } });
// Chat que alguém só abriu (versões antigas), sem mensagem: não é solicitação.
await db.doc("perfis_publicos/iris-so-abriu").set({ nome: "Iris Campos" }); await db.doc(`conversas/${id("iris-so-abriu")}`).set({ participantes: [U.ana, "iris-so-abriu"].sort(), ultimaMensagem: "", atualizadoEm: ha(2), pedido: { de: "iris-so-abriu", status: "pendente", em: ha(2) } });
await conv("hele", { ultimaMensagem: "Até mais", ultimaMensagemRemetenteId: U.hele, lidoEm: { [U.ana]: ha(1) } }, 3000, { arquivadaPara: { [U.ana]: ha(2000) } });
const cham = (k, saiu, tipo, status, min, seg = 0) => db.collection("chamadas").add({ de: saiu ? U.ana : U[k], para: saiu ? U[k] : U.ana, conv: id(U[k]), tipo, status, criadoEm: ha(min), ...(seg ? { aceitaEm: ha(min - .1), fimEm: Timestamp.fromMillis(Date.now() - (min - .1) * 60000 + seg * 1000) } : {}) });
for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete();
await cham("fabi", false, "audio", "perdida", 20); await cham("fabi", false, "audio", "perdida", 25); await cham("edu", true, "video", "encerrada", 200, 754); await cham("dani", true, "audio", "cancelada", 2000);
console.log("ok", U.ana);
process.exit(0);
