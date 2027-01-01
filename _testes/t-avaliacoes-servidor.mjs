// Avaliações e reclamações pelo servidor (functions/avaliacoes.js, função "avaliacoes"): quem pode avaliar (conversa,
// conta com 3 dias, bloqueio, dono), avaliação + resumo juntos, edição sem contar de novo, nome do perfil público,
// negócio avaliando cliente, resposta pública e "resolvida", reclamação aberta (queixa) com a cota de 3 em 30 dias.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001) e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const fn = httpsCallable(f, "avaliacoes", { timeout: 60000 });
  return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const T = Timestamp.now(), VELHO = Timestamp.fromMillis(Date.now() - 20 * 864e5);
const NEG = `${U.fabi}_servicos`;
const gui = await cliente("gui"), hele = await cliente("hele"), fabi = await cliente("fabi");
const ids = [`n_${NEG}_${U.gui}`, `n_${NEG}_${U.hele}`, `c_${NEG}_${U.gui}`];
async function limpar() {
  for (const id of ids) { await db.doc(`avaliacoes/${id}`).delete(); await db.doc(`reclamacoes/${id}`).delete(); }
  for (const c of [`neg_${NEG}`, `cli_${U.gui}`]) await db.doc(`notas/${c}`).delete();
  await db.doc(`queixas/${NEG}_${U.gui}`).delete();
  for (const u of [U.gui, U.hele]) await db.doc(`cotas/${u}`).delete();
  for (const b of [`${U.fabi}_${U.hele}`, `${U.hele}_${U.fabi}`]) await db.doc(`bloqueios/${b}`).delete();
  await db.doc(`usuarios/${U.hele}`).set({ criadoEm: VELHO }, { merge: true });
  await db.doc("pedidos/avPedido1").delete();
}
await limpar();
await db.doc(`conversas/${par(U.gui, U.fabi)}`).set({ participantes: [U.gui, U.fabi].sort(), falaram: { [U.gui]: true } }, { mergeFields: ["participantes", "falaram"] });
await db.doc(`conversas/${par(U.hele, U.fabi)}`).set({ participantes: [U.hele, U.fabi].sort(), falaram: { [U.hele]: true, [U.fabi]: true } }, { merge: true });
const notas = async () => (await db.doc(`notas/neg_${NEG}`).get()).data() || {};

console.log("Avaliar o negócio");
let r = await gui("avaliar", { tipo: "negocio", negocioId: NEG, nota: 5 });
ok(!r.ok && /espere a resposta/.test(r.msg), "sem o negócio ter respondido: recusa com o motivo");
await db.doc(`conversas/${par(U.gui, U.fabi)}`).set({ falaram: { [U.fabi]: true } }, { merge: true });
r = await fabi("avaliar", { tipo: "negocio", negocioId: NEG, nota: 5 });
ok(!r.ok && /próprio negócio/.test(r.msg), "o dono não avalia o próprio negócio");
await db.doc(`usuarios/${U.hele}`).set({ criadoEm: T }, { merge: true });
r = await hele("avaliar", { tipo: "negocio", negocioId: NEG, nota: 4 });
ok(!r.ok && /3 dias/.test(r.msg), "conta nova (menos de 3 dias) não avalia");
await db.doc(`usuarios/${U.hele}`).set({ criadoEm: VELHO }, { merge: true });
await db.doc(`bloqueios/${U.fabi}_${U.hele}`).set({ bloqueadorId: U.fabi, bloqueadoId: U.hele, em: T });
r = await hele("avaliar", { tipo: "negocio", negocioId: NEG, nota: 4 });
ok(!r.ok && /bloqueio/.test(r.msg), "com bloqueio não avalia");
await db.doc(`bloqueios/${U.fabi}_${U.hele}`).delete();
r = await gui("avaliar", { tipo: "negocio", negocioId: NEG, nota: 6 });
ok(!r.ok, "nota 6 é recusada");
r = await gui("avaliar", { tipo: "negocio", negocioId: NEG, nota: 5, comentario: "Excelente faxina" });
ok(r.ok && !r.editada, "Gui avalia (5)");
r = await hele("avaliar", { tipo: "negocio", negocioId: NEG, nota: 2, comentario: "Chegou atrasada" });
ok(r.ok, "Hele avalia (2)");
let n = await notas();
ok(n.total === 2 && n.soma === 7 && n.n5 === 1 && n.n2 === 1, "resumo: 2 notas, soma 7");
const a = (await db.doc(`avaliacoes/n_${NEG}_${U.gui}`).get()).data();
const pp = (await db.doc(`perfis_publicos/${U.gui}`).get()).data();
ok(a.autorId === U.gui && a.alvoId === U.fabi && a.autorNome === pp.nome && a.chaves[0] === `neg_${NEG}`, "avaliação com o autor e o nome do perfil público");
r = await gui("avaliar", { tipo: "negocio", negocioId: NEG, nota: 3 });
n = await notas();
ok(r.ok && r.editada && n.total === 2 && n.soma === 5 && n.n5 === 0 && n.n3 === 1, "editar troca a nota sem contar de novo");
r = await gui("avaliar", { tipo: "negocio", negocioId: NEG, nota: 3, pedidoId: "naoExiste" });
ok(!r.ok, "pedido que não é entre os dois é recusado");
await db.doc("pedidos/avPedido1").set({ vendedorId: U.fabi, clienteId: U.gui, negocioId: NEG, tipo: "servicos", criadoEm: T });
r = await gui("avaliar", { tipo: "negocio", negocioId: NEG, nota: 3, pedidoId: "avPedido1" });
ok(r.ok && (await db.doc(`avaliacoes/n_${NEG}_${U.gui}`).get()).data().pedidoId === "avPedido1", "pedido real marca \"atendimento confirmado\"");

console.log("O negócio avalia o cliente");
r = await gui("avaliar", { tipo: "cliente", negocioId: NEG, alvoId: U.hele, nota: 5 });
ok(!r.ok && /negócio seu/.test(r.msg), "quem não é o dono não avalia clientes do negócio");
r = await fabi("avaliar", { tipo: "cliente", negocioId: NEG, alvoId: U.gui, nota: 4 });
ok(r.ok, "dona avalia o cliente que conversou");
ok(((await db.doc(`notas/cli_${U.gui}`).get()).data() || {}).total === 1, "resumo do cliente");

console.log("Resposta pública (avaliação de 1–2 estrelas)");
const idH = `n_${NEG}_${U.hele}`;
r = await gui("responderReclamacao", { avalId: idH, texto: "Não fui eu" });
ok(!r.ok, "outra pessoa não responde");
r = await fabi("responderReclamacao", { avalId: `n_${NEG}_${U.gui}`, texto: "Obrigada" });
ok(!r.ok, "avaliação de 3 estrelas não é reclamação");
r = await fabi("responderReclamacao", { avalId: idH, texto: "Desculpe, o trânsito estava parado." });
ok(r.ok && (await db.doc(`reclamacoes/${idH}`).get()).data()?.autorId === U.fabi, "a dona responde");
r = await fabi("responderReclamacao", { avalId: idH, texto: "Desculpe o atraso, vamos compensar." });
ok(r.ok && (await db.doc(`reclamacoes/${idH}`).get()).data()?.editadoEm, "a dona corrige a resposta");
r = await gui("resolverReclamacao", { avalId: idH, resolvido: true });
ok(!r.ok, "só quem reclamou marca resolvida");
r = await hele("resolverReclamacao", { avalId: idH, resolvido: true });
ok(r.ok && (await db.doc(`reclamacoes/${idH}`).get()).data()?.resolvido === true, "Hele marca como resolvida");

console.log("Reclamação aberta (queixa) e cota");
const qid = `${NEG}_${U.gui}`;
r = await gui("queixa", { negocioId: NEG, motivo: "atraso", texto: "curto" });
ok(!r.ok, "relato curto é recusado");
r = await gui("queixa", { negocioId: NEG, motivo: "hack", texto: "Atrasou duas semanas e ninguém avisou nada." });
ok(!r.ok, "motivo fora da lista é recusado");
r = await gui("queixa", { negocioId: NEG, motivo: "atraso", texto: "Atrasou duas semanas e ninguém avisou nada." });
let q = (await db.doc(`queixas/${qid}`).get()).data();
ok(r.ok && q.status === "aberta" && q.alvoId === U.fabi && q.aberturas === 1 && q.autorNome === pp.nome, "abre a reclamação");
r = await gui("queixa", { negocioId: NEG, motivo: "atraso", texto: "Atrasou duas semanas e ninguém avisou nada." });
ok(!r.ok && /já tem uma reclamação aberta/.test(r.msg), "não abre outra enquanto está aberta");
r = await gui("responderQueixa", { id: qid, texto: "Oi" });
ok(!r.ok, "o cliente não responde a própria reclamação");
r = await fabi("responderQueixa", { id: qid, texto: "Vamos remarcar sem custo." });
ok(r.ok && (await db.doc(`queixas/${qid}`).get()).data().resposta === "Vamos remarcar sem custo.", "a dona responde");
r = await fabi("resolverQueixa", { id: qid });
ok(!r.ok, "a dona não marca resolvida");
r = await gui("resolverQueixa", { id: qid });
ok(r.ok && (await db.doc(`queixas/${qid}`).get()).data().status === "resolvida", "Gui marca resolvida");
for (const k of [2, 3]) {
  r = await gui("queixa", { negocioId: NEG, motivo: "qualidade", texto: `Reabrindo pela ${k}ª vez: o problema voltou.` });
  ok(r.ok && r.reaberta, `reabre (${k}ª na cota)`);
  q = (await db.doc(`queixas/${qid}`).get()).data();
  ok(q.aberturas === k && q.resposta === null, `reabertura ${k}: conta e limpa a resposta`);
  await gui("resolverQueixa", { id: qid });
}
r = await gui("queixa", { negocioId: NEG, motivo: "outro", texto: "Quarta vez no mês, não dá mais para aceitar." });
ok(!r.ok && /3 reclamações/.test(r.msg), "a 4ª em 30 dias é recusada (cota)");

console.log("Média para os mais bem avaliados do Brasil (Início)");
const certo = (x) => Math.abs(x.topo - ((x.soma + 11.4) / (x.total + 3))) < .0002; let n0 = await notas();
ok(certo(n0), `a avaliação já grava a média ajustada (${n0.topo})`);
ok((await db.doc(`notas/cli_${U.gui}`).get()).get("topo") === undefined, "nota de cliente não entra na lista");
const rodar = async (q = "") => (await fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/horaCertaAgora?so=topo" + q)).json();
await db.doc("notas/topo_estado").delete(); await db.doc("notas/neg_antigoA_servicos").set({ total: 20, soma: 100 }); await db.doc("notas/neg_antigoB_servicos").set({ total: 1, soma: 5 });
let voltas = 0, fim; do fim = await rodar("&lote=1"); while (!fim.pronto && ++voltas < 60);
const A = (await db.doc("notas/neg_antigoA_servicos").get()).data(), B = (await db.doc("notas/neg_antigoB_servicos").get()).data();
ok(fim.pronto && certo(A) && certo(B) && A.topo > B.topo, `os antigos são preenchidos aos poucos; vinte notas 5 ficam acima de uma só (${A.topo} > ${B.topo})`);
ok((await rodar()).feitos === 0, "depois de pronto não refaz");
for (const x of ["neg_antigoA_servicos", "neg_antigoB_servicos", "topo_estado"]) await db.doc("notas/" + x).delete();

await limpar();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
