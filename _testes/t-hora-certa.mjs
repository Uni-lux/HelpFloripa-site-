// Agendadas e escondidos na hora certa (13/12/2026, item 3): função horaCerta (rodada pelo horaCertaAgora no emulador).
//  - agendada vencida vai para o Diário entrando COMO O AUTOR (regras de sempre, limite diário, nome de agora);
//  - agendada do futuro fica; agendada adulterada é recusada pelas regras (5 tentativas e para); autor suspenso espera;
//  - guardados de suspensão/desativação vencidos voltam; sanção renovada ou conta desativada continuam escondidos.
// Uso: FUNCOES=1 ./emulador.sh e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { USUARIOS as U } from "./nav.mjs";

const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const rodar = async () => (await fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/horaCertaAgora")).json();
const agora = Date.now(), passado = Timestamp.fromMillis(agora - 60000), futuro = Timestamp.fromMillis(agora + 3 * 864e5);
const ids = ["hcVenc", "hcFut", "hcMal", "hcSusp"];
async function limpar() {
  for (const id of ids) { await db.doc(`agendadas/${id}`).delete(); await db.doc(`diario/${id}`).delete(); await db.doc(`servidor_agendadas/${id}`).delete(); }
  for (const u of [U.ana, U.edu, U.fabi, U.gui]) { await db.doc(`ritmo/${u}`).delete(); await db.doc(`sancoes/${u}`).delete(); await db.doc(`usuarios/${u}`).update({ desativacao: FieldValue.delete() }).catch(() => {}); }
  for (const id of ["hcN1", "hcN2", "hcN3", "hcN4"]) { await db.doc(`negocios/${id}`).delete(); await db.doc(`guardados/negocios_${id}`).delete(); }
}
await limpar();
await db.doc(`perfis_publicos/${U.ana}`).update({ nome: "Ana Nome Novo" });
const base = (uid) => ({ autorId: uid, nome: "Nome Antigo", fotoPerfil: "", mediaUrl: "", mediaTipo: "" });
await db.doc("agendadas/hcVenc").set({ autorId: U.ana, quando: passado, dados: { ...base(U.ana), texto: "Agendada vencida" }, criadoEm: Timestamp.fromMillis(agora - 864e5) });
await db.doc("agendadas/hcFut").set({ autorId: U.ana, quando: futuro, dados: { ...base(U.ana), texto: "Agendada do futuro" }, criadoEm: Timestamp.now() });
// Adulterada: campo que o Diário não aceita (as agendadas não conferem o conteúdo quando são guardadas).
await db.doc("agendadas/hcMal").set({ autorId: U.edu, quando: passado, dados: { ...base(U.edu), texto: "x", verificado: true, curtidas: 999 }, criadoEm: Timestamp.now() });
await db.doc("agendadas/hcSusp").set({ autorId: U.fabi, quando: passado, dados: { ...base(U.fabi), texto: "Da Fabi suspensa" }, criadoEm: Timestamp.now() });
await db.doc(`sancoes/${U.fabi}`).set({ tipo: "suspensao", motivo: "teste", ate: futuro });

// Guardados: N1 suspensão que acabou; N2 suspensão renovada; N3 desativação com data que passou; N4 suspensão que acabou
// mas a pessoa desativou a conta (sem data).
const esqueleto = (dono) => ({ donoId: dono, tipo: "servicos", ocultoAte: Timestamp.fromDate(new Date("2999-12-31")), ocultoPelaEquipe: true, guardado: true });
async function guardado(id, dono, motivo) {
  await db.doc(`negocios/${id}`).set(esqueleto(dono));
  await db.doc(`guardados/negocios_${id}`).set({ colecao: "negocios", docId: id, dono, dados: { donoId: dono, tipo: "servicos", nome: "Negócio " + id }, motivo, porEquipe: motivo !== "conta", ate: passado, por: "x", em: Timestamp.now() });
}
await guardado("hcN1", U.edu, "sancao");
await db.doc(`sancoes/${U.edu}`).set({ tipo: "suspensao", motivo: "teste", ate: passado });
await db.doc(`perfis_publicos/${U.edu}`).update({ desativadaAte: passado });
await guardado("hcN2", U.fabi, "sancao");
await guardado("hcN3", U.gui, "conta");
await db.doc(`usuarios/${U.gui}`).update({ desativacao: { em: Timestamp.now(), ate: passado, modo: "automatica", motivo: "pausa" } });
await guardado("hcN4", U.ana, "sancao");
await db.doc(`sancoes/${U.ana}`).set({ tipo: "suspensao", motivo: "teste", ate: passado });

let r = await rodar();
console.log("  rodada:", JSON.stringify(r));
console.log("Agendadas");
const pub = (await db.doc("diario/hcVenc").get()).data();
ok(pub && !(await db.doc("agendadas/hcVenc").get()).exists, "agendada vencida foi para o Diário e saiu das agendadas");
ok(pub?.texto === "Agendada vencida" && pub.criadoEm && pub.nome === "Ana Nome Novo", "publicada com a data de agora e o nome de agora");
ok(((await db.doc(`ritmo/${U.ana}`).get()).data()?.pub || 0) === 1, "contou no limite diário de publicações da autora");
ok((await db.doc("agendadas/hcFut").get()).exists && !(await db.doc("diario/hcFut").get()).exists, "a do futuro continua guardada");
ok(!(await db.doc("diario/hcMal").get()).exists && (await db.doc("servidor_agendadas/hcMal").get()).data()?.n === 1, "adulterada: as regras do Diário recusam (1 tentativa anotada)");
ok(!(await db.doc("diario/hcSusp").get()).exists && (await db.doc("agendadas/hcSusp").get()).exists, "autora suspensa: fica para depois");
for (let i = 0; i < 6; i++) await rodar();
ok((await db.doc("servidor_agendadas/hcMal").get()).data()?.n === 5 && (await db.doc("agendadas/hcMal").get()).exists, "adulterada: para depois de 5 tentativas (fica para o aparelho)");
await db.doc(`sancoes/${U.fabi}`).update({ ate: passado });
await rodar();
ok((await db.doc("diario/hcSusp").get()).exists, "suspensão acabou: a agendada sai na rodada seguinte");

console.log("Escondidos");
const n1 = (await db.doc("negocios/hcN1").get()).data();
ok(n1?.nome === "Negócio hcN1" && !n1.guardado && !(await db.doc("guardados/negocios_hcN1").get()).exists, "suspensão que acabou: o negócio volta igual");
ok((await db.doc(`perfis_publicos/${U.edu}`).get()).data()?.desativadaAte === null, "e o perfil público deixa de estar desativado");
// N2: a sanção da Fabi estava ativa na 1ª rodada → continuou; depois acabou e voltou.
const n3 = (await db.doc("negocios/hcN3").get()).data();
ok(n3?.nome === "Negócio hcN3" && !(await db.doc(`usuarios/${U.gui}`).get()).data()?.desativacao, "desativação com data que passou: volta e a conta deixa de estar desativada");
// Sanção renovada: escondido continua com a data nova.
await guardado("hcN2", U.fabi, "sancao");
await db.doc(`sancoes/${U.fabi}`).set({ tipo: "suspensao", motivo: "de novo", ate: futuro });
await rodar();
const g2 = (await db.doc("guardados/negocios_hcN2").get()).data();
ok(g2 && g2.motivo === "sancao" && g2.ate.toMillis() === futuro.toMillis() && (await db.doc("negocios/hcN2").get()).data().guardado, "sanção renovada: continua escondido até a data nova");
// Suspensão acabou, mas a pessoa desativou a conta (sem data): continua escondido pela conta.
await guardado("hcN4", U.ana, "sancao");
await db.doc(`usuarios/${U.ana}`).update({ desativacao: { em: Timestamp.now(), ate: null, modo: "manual", motivo: "pausa" } });
await rodar();
const g4 = (await db.doc("guardados/negocios_hcN4").get()).data();
ok(g4 && g4.motivo === "conta" && g4.ate === null && g4.porEquipe === false && (await db.doc("negocios/hcN4").get()).data().ocultoPelaEquipe === false, "suspensão acabou com a conta desativada: fica escondido pela conta (a pessoa devolve ao reativar)");

await limpar();
await db.doc(`perfis_publicos/${U.ana}`).update({ nome: "Ana" }).catch(() => {});
console.log(falhas ? `\n${falhas} falharam` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
