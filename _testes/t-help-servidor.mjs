// Presentes, Help e localização ao vivo pelo servidor (item 6, 09/12/2026):
//  - função "presentes": quem pode mandar (pref_publicas.presentes), bloqueio, gorjeta, preço dos itens pelo cardápio,
//    negócio escondido, limite do dia, responder/cancelar/usar/concluir com as situações certas;
//  - função "help": pedido (avisados só do Social, id repetido não duplica, chamado urgente da equipe), vou ajudar
//    (só um), desistir, encerrar (quem ajuda só resolve), escalar (perto + chamado);
//  - ação "local": conversa existe, bloqueio, tempo permitido.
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
  const chamar = (nome) => { const fn = httpsCallable(f, nome, { timeout: 60000 }); return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } }; };
  return { pres: chamar("presentes"), help: chamar("help") };
}
const edu = await cliente("edu"), fabi = await cliente("fabi"), gui = await cliente("gui");
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const NEG = "presTeste_delivery";
async function limpar() {
  for (const u of [U.edu, U.fabi, U.gui]) {
    for (const col of [["presentes", "de"], ["sos", "uid"], ["locais_vivos", "uid"]]) {
      const s = await db.collection(col[0]).where(col[1], "==", u).get();
      for (const d of s.docs) await d.ref.delete();
    }
    const s = await db.collection("suporte").where("uid", "==", u).where("categoria", "==", "sos").get();
    for (const d of s.docs) await db.recursiveDelete(d.ref);
    await db.doc(`servidor_limites/${u}`).delete();
    await db.doc(`pref_publicas/${u}`).set({ presentes: "seguindo" }, { merge: true });
  }
  for (const id of [`${U.fabi}_${U.edu}`, `${U.edu}_${U.fabi}`, `${U.gui}_${U.fabi}`, `${U.fabi}_${U.gui}`, `${U.gui}_${U.edu}`, `${U.edu}_${U.gui}`]) {
    await db.doc(`bloqueios/${id}`).delete(); await db.doc(`relacoes/${id}`).delete();
  }
  for (const [a, b] of [[U.edu, U.fabi], [U.edu, U.gui], [U.fabi, U.gui]]) { await db.doc(`vinculos/${par(a, b)}`).delete(); await db.doc(`conversas/${par(a, b)}`).delete(); }
  await db.doc(`negocios/${NEG}`).delete();
  await db.doc("corridas/corridaGorjTeste").delete();
}
await limpar();
const presente = async (id) => (await db.doc(`presentes/${id}`).get()).data();

console.log("Presentes: quem pode mandar");
let r = await edu.pres("enviar", { para: U.fabi, tipo: "mimo", mimo: "rosa", mensagem: "Oi" });
ok(!r.ok && /não recebe presentes de você/.test(r.msg), "quem a pessoa não segue não manda (padrão: seguindo)");
await db.doc(`relacoes/${U.fabi}_${U.edu}`).set({ tipo: "seguir", seguidorId: U.fabi, alvoId: U.edu, criadoEm: Timestamp.now() });
r = await edu.pres("enviar", { para: U.fabi, tipo: "mimo", mimo: "rosa", mensagem: "Oi" });
ok(r.ok && r.resumo === "Uma rosa" && r.emoji === "🌹", "quem ela segue manda (resumo e emoji vêm do servidor)");
const p1 = r.id;
let p = await presente(p1);
ok(p.de === U.edu && p.para === U.fabi && p.status === "pendente" && p.deNome && p.paraNome, "presente gravado com os nomes das contas");
r = await edu.pres("enviar", { para: U.fabi, tipo: "mimo", mimo: "xyz" });
ok(!r.ok && /mimo/.test(r.msg), "mimo desconhecido é recusado");
r = await edu.pres("enviar", { para: U.edu, tipo: "mimo", mimo: "rosa" });
ok(!r.ok, "não manda presente para si mesmo");
r = await edu.pres("enviar", { para: U.fabi, tipo: "pix", valor: 5000 });
ok(!r.ok && /R\$ 1 a R\$ 2000/.test(r.msg), "dinheiro acima de R$ 2000 é recusado");
await db.doc(`pref_publicas/${U.fabi}`).set({ presentes: "ninguem" }, { merge: true });
r = await edu.pres("enviar", { para: U.fabi, tipo: "pix", valor: 20 });
ok(!r.ok, "pessoa com 'Ninguém' não recebe");
await db.doc(`pref_publicas/${U.fabi}`).set({ presentes: "todos" }, { merge: true });
r = await gui.pres("enviar", { para: U.fabi, tipo: "pix", valor: 20 });
ok(r.ok, "pessoa com 'Todo mundo' recebe de qualquer um");
await db.doc(`bloqueios/${U.fabi}_${U.gui}`).set({ de: U.fabi, para: U.gui, criadoEm: Timestamp.now() });
r = await gui.pres("enviar", { para: U.fabi, tipo: "pix", valor: 20 });
ok(!r.ok && /Não é possível/.test(r.msg), "com bloqueio não manda");
await db.doc(`bloqueios/${U.fabi}_${U.gui}`).delete();

console.log("Presentes: produto e vale (preço pelo cardápio)");
await db.doc(`negocios/${NEG}`).set({ donoId: U.gui, tipo: "delivery", nome: "Lanches Teste", itens: [{ nome: "X-burguer", preco: 25 }, { nome: "Suco", preco: 8.5 }, { nome: "Esgotado", preco: 10, disponivel: false }] });
r = await edu.pres("enviar", { para: U.fabi, tipo: "produto", negocioId: NEG, itens: [{ i: 0, qtd: 2 }, { i: 1, qtd: 1 }], valor: 1 });
p = r.ok ? await presente(r.id) : {};
ok(r.ok && p.valor === 58.5 && p.itens[0].preco === 25 && p.itens[0].nome === "X-burguer" && p.donoId === U.gui, "preço e nome dos itens vêm do cardápio (o valor mandado é ignorado)");
const pProd = r.id;
r = await edu.pres("enviar", { para: U.fabi, tipo: "produto", negocioId: NEG, itens: [{ i: 2, qtd: 1 }] });
ok(!r.ok && /mudou/.test(r.msg), "item indisponível é recusado");
r = await edu.pres("enviar", { para: U.fabi, tipo: "produto", negocioId: NEG, itens: [{ i: 0, qtd: 100 }] });
ok(!r.ok, "quantidade acima de 99 é recusada");
r = await edu.pres("enviar", { para: U.fabi, tipo: "vale", negocioId: NEG, valor: 50 });
ok(r.ok && (await presente(r.id)).donoId === U.gui, "vale num negócio (dono do negócio vem do servidor)");
const pVale = r.id;
await db.doc(`negocios/${NEG}`).update({ ocultoAte: Timestamp.fromMillis(Date.now() + 864e5) });
r = await edu.pres("enviar", { para: U.fabi, tipo: "vale", negocioId: NEG, valor: 50 });
ok(!r.ok && /não está disponível/.test(r.msg), "negócio escondido não recebe presente");

console.log("Presentes: responder, usar, concluir");
r = await edu.pres("responder", { id: p1, aceitar: true });
ok(!r.ok, "quem mandou não aceita pela outra pessoa");
r = await gui.pres("responder", { id: p1, aceitar: true });
ok(!r.ok && /não encontrado/.test(r.msg), "outra pessoa não mexe (nem vê)");
r = await fabi.pres("responder", { id: p1, aceitar: true });
ok(r.ok && (await presente(p1)).status === "aceito", "quem recebe aceita");
r = await fabi.pres("responder", { id: p1, aceitar: false });
ok(!r.ok && /já foi respondido/.test(r.msg), "não responde duas vezes");
r = await edu.pres("cancelar", { id: p1 });
ok(!r.ok, "depois de aceito, quem mandou não desiste");
r = await fabi.pres("usar", { id: pVale });
ok(!r.ok && /Aceite/.test(r.msg), "vale só se usa depois de aceito");
await fabi.pres("responder", { id: pVale, aceitar: true });
r = await edu.pres("concluir", { id: pVale });
ok(!r.ok && /ainda não foi usado/.test(r.msg) && (await presente(pVale)).status === "aceito", "quem mandou não \"conclui\" o vale antes de quem recebeu usar");
r = await fabi.pres("usar", { id: pVale });
ok(r.ok && (await presente(pVale)).status === "usado", "quem recebe usa o vale");
r = await fabi.pres("usar", { id: pVale });
ok(!r.ok && /já foi usado/.test(r.msg), "não usa duas vezes");
r = await edu.pres("concluir", { id: pVale });
ok(r.ok && (await presente(pVale)).status === "concluido", "quem mandou marca como concluído");
r = await edu.pres("cancelar", { id: pProd });
ok(r.ok && (await presente(pProd)).status === "cancelado", "quem mandou desiste antes da resposta");
r = await fabi.pres("usar", { id: p1 });
ok(!r.ok, "mimo não se usa");

console.log("Presentes: gorjeta");
await db.doc("corridas/corridaGorjTeste").set({ clienteId: U.edu, entregadorId: U.gui, status: "concluida" });
await db.doc(`pref_publicas/${U.gui}`).set({ presentes: "ninguem" }, { merge: true });
r = await edu.pres("enviar", { para: U.gui, tipo: "pix", valor: 5, corridaId: "corridaGorjTeste" });
ok(r.ok && (await presente(r.id)).corridaId === "corridaGorjTeste", "gorjeta vale mesmo com 'Ninguém'");
r = await fabi.pres("enviar", { para: U.gui, tipo: "pix", valor: 5, corridaId: "corridaGorjTeste" });
ok(!r.ok && /Gorjeta só/.test(r.msg), "outra pessoa não dá gorjeta por essa corrida");
r = await edu.pres("enviar", { para: U.gui, tipo: "mimo", mimo: "rosa", corridaId: "corridaGorjTeste" });
ok(!r.ok, "gorjeta só em dinheiro");

console.log("Presentes: limite do dia");
await db.doc(`servidor_limites/${U.edu}`).set({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), pres: 30 });
r = await edu.pres("enviar", { para: U.fabi, tipo: "mimo", mimo: "cafe" });
ok(!r.ok && /30 presentes hoje/.test(r.msg), "31º presente do dia é recusado");

console.log("Help: pedir");
await db.doc(`vinculos/${par(U.edu, U.fabi)}`).set({ participantes: [U.edu, U.fabi].sort(), status: "aceito", de: U.edu, para: U.fabi });
const ONDE = { lat: -27.5954321, lng: -48.5480123, precisao: 12 };
r = await edu.help("enviar", { tipo: "xyz", ...ONDE, avisados: [], perto: "agora", equipe: false });
ok(!r.ok && /acontecendo/.test(r.msg), "tipo desconhecido é recusado");
const idS = db.collection("sos").doc().id;
r = await edu.help("enviar", { id: idS, tipo: "saude", texto: "Passando mal", ...ONDE, avisados: [U.fabi, U.gui, U.edu], perto: "depois", equipe: true });
let s = (await db.doc(`sos/${idS}`).get()).data();
ok(r.ok && r.id === idS && JSON.stringify(s.avisados) === JSON.stringify([U.fabi]), "avisados: só quem é do Social (gui e a própria pessoa saem)");
ok(s.publico === false && s.escalarMin === 3 && s.status === "aberto" && s.geo4?.length === 4 && s.lat === -27.59543, "Social primeiro, escala em 3 min, ponto arredondado");
ok(!s.suporteId, "equipe só junto com a escalada");
r = await edu.help("enviar", { id: idS, tipo: "saude", ...ONDE, avisados: [U.fabi], perto: "depois", equipe: true });
ok(r.ok && r.repetido === true && (await db.collection("sos").where("uid", "==", U.edu).get()).size === 1, "envio repetido com o mesmo id não duplica");
r = await gui.help("enviar", { id: idS, tipo: "saude", ...ONDE, avisados: [], perto: "agora", equipe: false });
ok(!r.ok, "id de pedido de outra pessoa é recusado");

console.log("Help: vou ajudar");
r = await gui.help("aceitar", { id: idS });
ok(!r.ok && /acesso/.test(r.msg), "quem não é do Social não aceita pedido só do Social");
r = await edu.help("aceitar", { id: idS });
ok(!r.ok && /é seu/.test(r.msg), "quem pediu não aceita o próprio");
r = await fabi.help("aceitar", { id: idS });
s = (await db.doc(`sos/${idS}`).get()).data();
ok(r.ok && s.status === "atendido" && s.ajudanteId === U.fabi && s.ajudanteNome, "o Social aceita (nome vem da conta)");
r = await fabi.help("aceitar", { id: idS });
ok(!r.ok && /já aceitou/.test(r.msg), "não aceita duas vezes");
r = await fabi.help("encerrar", { id: idS, status: "cancelado" });
ok(!r.ok && /Só quem pediu/.test(r.msg), "quem ajuda não cancela");
r = await fabi.help("desistir", { id: idS });
s = (await db.doc(`sos/${idS}`).get()).data();
ok(r.ok && s.status === "aberto" && s.ajudanteId === "" && s.ajudanteNome === "" && s.aceitoEm === null, "quem ajuda desiste e libera o pedido");

console.log("Help: escalar e encerrar");
r = await fabi.help("escalar", { id: idS });
ok(!r.ok, "outra pessoa não escala");
r = await edu.help("escalar", { id: idS, manual: true });
s = (await db.doc(`sos/${idS}`).get()).data();
ok(r.ok && s.publico === true && s.escaladoEm && r.suporteId && s.suporteId === r.suporteId, "quem pediu escala: público + chamado urgente");
const ch = (await db.doc(`suporte/${s.suporteId}`).get()).data();
ok(ch?.categoria === "sos" && ch.prioridade === "urgente" && ch.uid === U.edu, "chamado da equipe é urgente, na conta de quem pediu");
r = await gui.help("aceitar", { id: idS });
ok(r.ok, "depois de escalar, quem está perto aceita");
r = await gui.help("encerrar", { id: idS, status: "resolvido" });
ok(r.ok && (await db.doc(`sos/${idS}`).get()).data().status === "resolvido", "quem ajuda marca resolvido");
r = await edu.help("encerrar", { id: idS, status: "cancelado" });
ok(!r.ok && /já foi encerrado/.test(r.msg), "encerrado não muda de novo");
r = await gui.help("enviar", { tipo: "acidente", ...ONDE, avisados: [], perto: "agora", equipe: true });
s = r.ok ? (await db.doc(`sos/${r.id}`).get()).data() : {};
ok(r.ok && s.publico === true && s.escalarMin === 0 && s.suporteId, "sem Social: perto na hora e equipe avisada na hora");
r = await gui.help("encerrar", { id: r.id, status: "cancelado" });
ok(r.ok, "quem pediu cancela");

console.log("Varredura de 22/12/2026: quem pode ajudar e pedidos esquecidos");
r = await edu.help("enviar", { tipo: "saude", ...ONDE, avisados: [], perto: "agora", equipe: false });
const idV = r.id;
await db.doc(`sancoes/${U.gui}`).set({ tipo: "banimento" });
r = await gui.help("aceitar", { id: idV });
ok(!r.ok && /suspensa/.test(r.msg), "conta banida não aceita ajudar");
r = await gui.help("enviar", { tipo: "saude", ...ONDE, avisados: [], perto: "agora", equipe: false });
ok(r.ok, "conta banida ainda consegue PEDIR ajuda (emergência)");
const idBan = r.id;
await db.doc(`sancoes/${U.gui}`).set({ tipo: "suspensao", ate: Timestamp.fromMillis(Date.now() - 1000) });
r = await gui.help("aceitar", { id: idV });
ok(r.ok, "suspensão que já acabou: volta a poder ajudar");
await db.doc(`sancoes/${U.gui}`).delete();
const rodada = async () => (await fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/horaCertaAgora")).json();
const st = async (id) => (await db.doc(`sos/${id}`).get()).get("status");
await rodada();
ok(await st(idV) === "atendido" && await st(idBan) === "aberto", "pedidos de agora continuam abertos");
await db.doc(`sos/${idV}`).update({ criadoEm: Timestamp.fromMillis(Date.now() - 4 * 3600e3) });
await db.doc(`sos/${idBan}`).update({ criadoEm: Timestamp.fromMillis(Date.now() - 3 * 3600e3 - 5 * 60e3) });
const rh = await rodada();
ok(await st(idV) === "expirado" && rh.sosExpirados >= 1, "pedido de 4 horas ainda aberto vira expirado");
ok(await st(idBan) === "aberto", "3h05: ainda dentro da folga de 10 min");
r = await edu.help("encerrar", { id: idV, status: "resolvido" });
ok(!r.ok && /já foi encerrado/.test(r.msg), "expirado não muda mais");
await limpar();

console.log("Localização ao vivo");
const conv = par(U.edu, U.fabi);
r = await edu.help("local", { conv, minutos: 60, ...ONDE });
ok(!r.ok && /Conversa não encontrada/.test(r.msg), "sem conversa é recusado");
await db.doc(`conversas/${conv}`).set({ participantes: [U.edu, U.fabi].sort(), ultimaMensagem: "" });
r = await edu.help("local", { conv, minutos: 600, ...ONDE });
ok(!r.ok && /quanto tempo/.test(r.msg), "tempo fora da lista é recusado");
r = await gui.help("local", { conv, minutos: 60, ...ONDE });
ok(!r.ok && /Conversa inválida/.test(r.msg), "quem não é da conversa não compartilha");
r = await edu.help("local", { conv, minutos: 60, ...ONDE, rumo: 90 });
let lv = r.ok ? (await db.doc(`locais_vivos/${r.id}`).get()).data() : {};
ok(r.ok && lv.uid === U.edu && lv.conv === conv && lv.parado === false && Math.abs(lv.ate.toMillis() - Date.now() - 3600e3) < 60000, "começa a compartilhar por 1 hora");
await db.doc(`bloqueios/${U.fabi}_${U.edu}`).set({ de: U.fabi, para: U.edu, criadoEm: Timestamp.now() });
r = await edu.help("local", { conv, minutos: 15, ...ONDE });
ok(!r.ok && /Não é possível/.test(r.msg), "com bloqueio não compartilha");

await limpar();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
