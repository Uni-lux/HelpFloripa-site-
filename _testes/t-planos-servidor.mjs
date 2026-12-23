// Planos pelo servidor (functions/planos.js, função "planos"): preço da tabela, quem pode cada ação, datas, bônus da
// primeira assinatura, negociação com cobrança, registro (admin_log) e aviso gravados pelo servidor.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001) e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
const DIA = 864e5;
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const fn = httpsCallable(f, "planos");
  return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const ana = await cliente("ana"), bruno = await cliente("bruno"), admin = await cliente("admin"), dani = await cliente("dani");

// Começo limpo: sem plano, pedidos nem negociação da Ana e do Bruno.
for (const uid of [U.ana, U.bruno]) {
  for (const s of (await db.collection("planos_pedidos").where("uid", "==", uid).get()).docs) await s.ref.delete();
  await db.doc(`planos/${uid}`).delete(); await db.doc(`planos_negociacoes/${uid}`).delete();
}
const logs = async (alvo, acao) => (await db.collection("admin_log").where("alvo", "==", alvo).where("acao", "==", acao).get()).docs.map((d) => d.data());
const avisos = async (uid) => (await db.collection("avisos").where("uid", "==", uid).get()).docs.map((d) => d.data());

console.log("Pedido da pessoa");
let r = await ana("pedido", { plano: "pro", meses: 3, valor: 1 });
ok(r.ok && r.pedido.valor === 107.73 && r.pedido.status === "pendente", `valor vem da tabela, não do aparelho (${r.pedido?.valor})`);
const id1 = r.id;
ok(/^HF[A-Z0-9]+$/.test(r.pedido.txid) && r.pedido.email === "ana@teste.com" && r.pedido.uid === U.ana, "txid, e-mail e uid preenchidos pelo servidor");
r = await ana("pedido", { plano: "pro", meses: 3 }); ok(r.ok && r.id === id1, "pedido igual ainda pendente é reaproveitado");
r = await ana("pedido", { plano: "pro", meses: 2 }); ok(!r.ok && r.code === "functions/invalid-argument", "período fora da tabela é recusado");
r = await ana("pedido", { plano: "ouro", meses: 1 }); ok(!r.ok, "plano que não existe é recusado");
r = await ana("pedido", { negociacao: true }); ok(!r.ok && /condição aprovada/.test(r.msg), "pagar negociação sem negociação aprovada é recusado");
r = await bruno("cancelarPedido", { id: id1 }); ok(!r.ok, "outra pessoa não cancela o pedido");
r = await ana("ativar", { id: id1 }); ok(!r.ok && r.code === "functions/permission-denied", "a pessoa não ativa o próprio pedido");
r = await dani("ativar", { id: id1 }); ok(!r.ok && r.code === "functions/permission-denied", "moderação não ativa plano (só donos)");

console.log("Painel: confirmar o pagamento");
r = await admin("ativar", { id: id1 });
ok(r.ok && r.bonus === 30, "dono ativa; primeira assinatura ganha +30 dias");
let pl = (await db.doc(`planos/${U.ana}`).get()).data();
const dias = Math.round((pl.ate.toMillis() - Date.now()) / DIA);
ok(pl.plano === "pro" && pl.pedidoId === id1 && pl.ativadoPor === U.admin && dias >= 119 && dias <= 120, `plano Pro até ~120 dias (${dias})`);
ok((await db.doc(`planos_pedidos/${id1}`).get()).get("status") === "pago", "pedido marcado como pago");
let lg = await logs(U.ana, "plano_ativar");
ok(lg.length === 1 && lg[0].por === U.admin && lg[0].porNome === "Carla Equipe" && /Pix confirmado no painel/.test(lg[0].detalhe), "registro gravado pelo servidor com o nome de quem fez");
ok((await avisos(U.ana)).some((a) => /Pro está ativo/.test(a.titulo) && /30 dias grátis/.test(a.texto)), "aviso para a pessoa com o bônus");
r = await admin("ativar", { id: id1 }); ok(!r.ok && /já foi decidido/.test(r.msg), "pedido já pago não ativa de novo");

console.log("Segunda assinatura (sem bônus, soma ao plano atual)");
r = await ana("pedido", { plano: "pro", meses: 1 });
const id2 = r.id;
r = await admin("ativar", { id: id2 });
pl = (await db.doc(`planos/${U.ana}`).get()).data();
const dias2 = Math.round((pl.ate.toMillis() - Date.now()) / DIA);
ok(r.ok && r.bonus === 0 && dias2 >= 149 && dias2 <= 150, `sem bônus e soma 30 dias ao fim do atual (${dias2})`);

console.log("Recusar, cancelar, ajustar e encerrar");
r = await ana("pedido", { plano: "plus", meses: 1 }); const id3 = r.id;
r = await admin("recusarPedido", { id: id3, motivo: "" }); ok(!r.ok, "recusar sem motivo é recusado");
r = await admin("recusarPedido", { id: id3, motivo: "Pagamento não encontrado" });
ok(r.ok && (await db.doc(`planos_pedidos/${id3}`).get()).get("status") === "recusado", "dono recusa o pedido");
ok((await avisos(U.ana)).some((a) => /não confirmado/.test(a.titulo)) && (await logs(U.ana, "plano_recusar")).length === 1, "aviso e registro da recusa");
r = await ana("pedido", { plano: "plus", meses: 1 }); const id4 = r.id;
r = await ana("cancelarPedido", { id: id4 }); ok(r.ok && (await db.doc(`planos_pedidos/${id4}`).get()).get("status") === "cancelado", "a pessoa cancela o próprio pedido");
r = await ana("cancelarPedido", { id: id4 }); ok(!r.ok, "cancelar de novo é recusado");
const novoFim = Date.now() + 200 * DIA;
r = await admin("ajustar", { uid: U.ana, ate: novoFim, tipos: ["servicos", "delivery"], semSelo: true });
pl = (await db.doc(`planos/${U.ana}`).get()).data();
ok(r.ok && pl.ate.toMillis() === novoFim && pl.tipos.join() === "servicos,delivery" && pl.semSelo === true && pl.pedidoId === id2, "ajuste: prazo, perfis e selo (mantém a origem)");
r = await admin("ajustar", { uid: U.ana, ate: Date.now() + 900 * DIA, tipos: null }); ok(!r.ok, "ajuste para mais de 2 anos é recusado");
r = await admin("ajustar", { uid: U.ana, ate: novoFim, tipos: ["cassino"] }); ok(!r.ok, "perfil que não existe é recusado");
r = await admin("encerrar", { uid: U.ana });
pl = (await db.doc(`planos/${U.ana}`).get()).data();
ok(r.ok && pl.plano === "gratis" && pl.pedidoId === id2, "encerrar guarda de onde o plano veio (não volta o bônus)");

console.log("Negociação (baixa renda) da pessoa");
const NEG = { tipo: "apoio", plano: "plus", contato: "(48) 99999-0000", mensagem: "Sou autônomo e a renda caiu bastante este mês, preciso de ajuda.", mesesPedidos: 3, comprovanteTipo: "bolsa", declaracao: true, comprovante: { tipo: "imagem", url: "data:image/jpeg;base64,/9j/4AAQ", nome: "bolsa.jpg" } };
r = await bruno("negociacao", { ...NEG, declaracao: false }); ok(!r.ok && /declaração/.test(r.msg), "sem a declaração é recusada");
r = await bruno("negociacao", { ...NEG, comprovante: { tipo: "arquivo", url: "data:text/html;base64,PGgxPg==", nome: "x.html" } }); ok(!r.ok, "anexo html é recusado");
r = await bruno("negociacao", { ...NEG, comprovante: { tipo: "imagem", url: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/negociacoes%2Foutra%2Fa.jpg", nome: "a.jpg" } }); ok(!r.ok, "anexo na pasta de outra pessoa é recusado");
r = await bruno("negociacao", { ...NEG, valorProposto: 0.01 });
let ng = (await db.doc(`planos_negociacoes/${U.bruno}`).get()).data();
ok(r.ok && ng.status === "novo" && ng.valorProposto === 14.95 && ng.email === "bruno@teste.com", "pedido enviado; preço da baixa renda vem do servidor");
r = await bruno("negociacao", NEG); ok(!r.ok && /já tem um pedido/.test(r.msg), "não pede de novo com um aberto");

console.log("Painel: negociação");
r = await admin("responsavel", { uid: U.bruno, responsavel: U.dani }); ok(!r.ok, "responsável tem que ser dono do site");
r = await admin("responsavel", { uid: U.bruno, responsavel: U.admin });
ok(r.ok && (await db.doc(`planos_negociacoes/${U.bruno}`).get()).get("responsavelNome") === "Carla Equipe" && (await logs(`planos_negociacoes:${U.bruno}`, "assumiu")).length >= 1, "dono assume (com registro)");
r = await admin("negConversa", { uid: U.bruno, detalhe: "Em conversa" }); ok(r.ok && (await db.doc(`planos_negociacoes/${U.bruno}`).get()).get("status") === "em_conversa", "em conversa");
r = await admin("aprovarNeg", { uid: U.bruno, plano: "plus", dias: 90, tipos: null, semSelo: false, valor: 44.85, resposta: "Aprovado" });
ng = (await db.doc(`planos_negociacoes/${U.bruno}`).get()).data();
ok(r.ok && r.cobrar && ng.status === "aguardando_pagamento" && ng.valorAcordado === 44.85 && !ng.comprovante && !(await db.doc(`planos/${U.bruno}`).get()).exists, "aprovar com valor: espera o pagamento, sem plano, documento apagado");
ok((await avisos(U.bruno)).some((a) => /pague R\$/.test(a.titulo)), "aviso para pagar");
r = await bruno("pedido", { negociacao: true });
ok(r.ok && r.pedido.valor === 44.85 && r.pedido.negociacaoId === U.bruno && r.pedido.meses === 3, "a pessoa gera o pedido com o valor combinado");
const idN = r.id;
r = await admin("ativar", { id: idN });
pl = (await db.doc(`planos/${U.bruno}`).get()).data(); ng = (await db.doc(`planos_negociacoes/${U.bruno}`).get()).data();
const diasN = Math.round((pl.ate.toMillis() - Date.now()) / DIA);
ok(r.ok && r.bonus === 0 && pl.negociacaoId === U.bruno && pl.dias === 90 && diasN >= 89 && diasN <= 90 && ng.status === "aprovado" && ng.pedidoId === idN, `pagamento da negociação liga o combinado, sem bônus (${diasN} dias)`);

console.log("Negociação recusada e sem custo");
r = await bruno("negociacao", { tipo: "parceria", plano: "premium", contato: "", mensagem: "Posso divulgar o Help Floripa na minha loja em troca do plano.", valorProposto: 20 });
ok(r.ok, "depois de decidida, pede de novo (parceria)");
r = await admin("aprovarNeg", { uid: U.bruno, plano: "premium", ate: Date.now() + 30 * DIA, tipos: ["servicos"], semSelo: true, valor: 0, resposta: "Parceria fechada" });
pl = (await db.doc(`planos/${U.bruno}`).get()).data();
ok(r.ok && !r.cobrar && pl.plano === "premium" && pl.tipos.join() === "servicos" && pl.semSelo === true, "sem custo: o plano liga na hora");
r = await admin("recusarNeg", { uid: U.bruno, resposta: "Não" }); ok(!r.ok && /decidido/.test(r.msg), "decidida não é recusada depois");
await db.doc(`planos_negociacoes/${U.ana}`).set({ uid: U.ana, tipo: "parceria", plano: "pro", status: "aguardando_pagamento", planoConcedido: "pro", meses: 1, valorAcordado: 30, criadoEm: Timestamp.now() });
r = await ana("cancelarNegociacao"); ok(r.ok && (await db.doc(`planos_negociacoes/${U.ana}`).get()).get("status") === "cancelado", "a pessoa desiste da condição aprovada");
await db.doc(`planos_negociacoes/${U.ana}`).update({ status: "aguardando_pagamento" });
r = await admin("recusarNeg", { uid: U.ana, resposta: "O pagamento não chegou." });
ok(r.ok && (await logs(U.ana, "negociacao_recusar")).some((l) => /Cobrança cancelada/.test(l.detalhe)) && (await avisos(U.ana)).some((a) => /condição especial foi cancelada/.test(a.titulo)), "dono cancela a cobrança (registro e aviso)");

// Limpa o que o teste criou (os avisos de "alerta" abririam janela nos outros testes).
for (const uid of [U.ana, U.bruno]) {
  for (const s of (await db.collection("planos_pedidos").where("uid", "==", uid).get()).docs) await s.ref.delete();
  for (const s of (await db.collection("avisos").where("uid", "==", uid).where("por", "==", U.admin).get()).docs) await s.ref.delete();
  await db.doc(`planos/${uid}`).delete(); await db.doc(`planos_negociacoes/${uid}`).delete();
}
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
