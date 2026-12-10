// Verificação do perfil pelo servidor (functions/verificacao.js, função "verificacao"): pedido (e-mail, idade, conta
// nova, sanção, fotos JPEG, links, prazo de 30 dias depois de não aprovado, limite por dia), cancelar apagando as
// fotos, analisar e decidir (selo, fotos apagadas, negócios sem verificação de volta, aviso e registro).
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
  const fn = httpsCallable(f, "verificacao", { timeout: 120000 });
  return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const [ana, edu, gui, hele, admin, dani] = await Promise.all(["ana", "edu", "gui", "hele", "admin", "dani"].map(cliente));
const JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD" + "A".repeat(2000);
const pedido = (x = {}) => ({ categoria: "profissional", nomeLegal: "Pessoa de Teste", conhecidoComo: "Teste", documentoTipo: "rg", documento: JPG, selfie: JPG, links: ["instagram.com/teste"], motivo: "Tenho perfis falsos.", ...x });
const ler = async (uid) => (await db.doc(`verificacoes/${uid}`).get()).data();
const conta = async (uid) => (await db.doc(`usuarios/${uid}`).get()).data();
const velho = Timestamp.fromMillis(Date.now() - 60 * 864e5);

// Preparo
for (const uid of [U.ana, U.edu, U.gui, U.hele]) {
  await db.doc(`verificacoes/${uid}`).delete(); await db.doc(`servidor_limites/${uid}`).delete(); await db.doc(`sancoes/${uid}`).delete();
  await db.doc(`usuarios/${uid}`).set({ verificado: false, solicitacaoVerificacao: false, dataNascimento: "1990-05-01", criadoEm: velho }, { merge: true });
  await db.doc(`perfis_publicos/${uid}`).set({ verificado: false }, { merge: true });
}

console.log("Pedir");
let r = await ana("pedir", pedido({ documento: "data:image/png;base64,iVBORw0K" }));
ok(!r.ok && /JPEG/.test(r.msg), "documento que não é JPEG é recusado");
r = await ana("pedir", pedido({ selfie: "" })); ok(!r.ok && /selfie/.test(r.msg), "sem a selfie é recusado");
r = await ana("pedir", pedido({ documento: "data:image/jpeg;base64,/9j/" + "A".repeat(710000) })); ok(!r.ok && /grande/.test(r.msg), "documento > 700 KB é recusado");
r = await ana("pedir", pedido({ categoria: "rei" })); ok(!r.ok && /tipo de perfil/.test(r.msg), "tipo de perfil estranho é recusado");
r = await ana("pedir", pedido({ nomeLegal: "Ana" })); ok(!r.ok, "nome do documento curto demais é recusado");
r = await ana("pedir", pedido({ links: ["javascript:alert(1)"] })); ok(!r.ok && /link/.test(r.msg), "link estranho é recusado");
r = await ana("pedir", pedido({ links: ["a.com", "b.com", "c.com", "d.com"] })); ok(!r.ok, "mais de 3 links é recusado");

const n17 = new Date(); n17.setFullYear(n17.getFullYear() - 17);
await db.doc(`usuarios/${U.gui}`).set({ dataNascimento: n17.toISOString().slice(0, 10) }, { merge: true });
r = await gui("pedir", pedido()); ok(!r.ok && /18 anos/.test(r.msg), "menor de 18 não pede");
await db.doc(`usuarios/${U.gui}`).set({ dataNascimento: "1990-05-01", criadoEm: Timestamp.now() }, { merge: true });
r = await gui("pedir", pedido()); ok(!r.ok && /7 dias/.test(r.msg), "conta com menos de 7 dias não pede");
await db.doc(`sancoes/${U.hele}`).set({ tipo: "suspensao", ate: Timestamp.fromMillis(Date.now() + 864e5) });
r = await hele("pedir", pedido()); ok(!r.ok && /suspensão/.test(r.msg), "conta suspensa não pede");
await db.doc(`sancoes/${U.hele}`).delete();

r = await ana("pedir", pedido()); if (!r.ok) console.log(r);
let v = await ler(U.ana), c = await conta(U.ana);
ok(r.ok && v?.status === "pendente" && v.uid === U.ana && v.documento === JPG && v.selfie === JPG && v.links[0] === "https://instagram.com/teste" && v.criadoEm, "pedido gravado pelo servidor (link com https)");
ok(c.solicitacaoVerificacao === true && c.solicitacaoVerificacaoEm, "conta marcada como pedido em análise");
r = await ana("pedir", pedido()); ok(!r.ok && /em análise/.test(r.msg), "não pede de novo com pedido em análise");

console.log("Cancelar");
r = await ana("cancelar"); v = await ler(U.ana); c = await conta(U.ana);
ok(r.ok && v.status === "cancelada" && !("documento" in v) && !("selfie" in v) && c.solicitacaoVerificacao === false, "cancelou e as duas fotos saíram");
r = await ana("cancelar"); ok(!r.ok, "nada para cancelar");
r = await ana("pedir", pedido()); ok(r.ok && (await ler(U.ana)).status === "pendente", "cancelado: pede de novo na hora");

console.log("Quem decide");
r = await ana("decidir", { uid: U.edu, aprovar: true }); ok(!r.ok && r.code === "functions/permission-denied", "pessoa comum não decide");
await edu("pedir", pedido({ nomeLegal: "Eduardo Lima" }));
await db.doc(`admins/${U.dani}`).get().then(async (a) => {
  await db.doc(`verificacoes/${U.dani}`).set({ uid: U.dani, status: "pendente" });
  r = await dani("decidir", { uid: U.dani, aprovar: true }); ok(!r.ok && /próprio pedido/.test(r.msg), "a moderação não decide o próprio pedido");
  await db.doc(`verificacoes/${U.dani}`).delete();
});

console.log("Analisar e aprovar");
// Negócio do Edu fora do ar por falta de verificação: guardado (jeito novo) e só com a marca (jeito antigo).
const T = Timestamp.now(), MARCA = Timestamp.fromMillis(Date.parse("2999-11-30T00:00:00Z"));
await db.doc(`negocios/${U.edu}_servicos`).set({ donoId: U.edu, tipo: "servicos", ocultoAte: MARCA, ocultoPelaEquipe: true, guardado: true });
await db.doc(`guardados/negocios_${U.edu}_servicos`).set({ colecao: "negocios", docId: `${U.edu}_servicos`, dono: U.edu, dados: { donoId: U.edu, tipo: "servicos", nome: "Edu Reparos", criadoEm: T, atualizadoEm: T }, motivo: "sem_verif", porEquipe: true, ate: null, por: U.dani, em: T });
await db.doc(`anuncios/vfAnEdu`).set({ donoId: U.edu, titulo: "Casa", ocultoAte: MARCA, ocultoPelaEquipe: true });
r = await dani("analisar", { uid: U.edu }); v = await ler(U.edu);
ok(r.ok && v.status === "em_analise" && v.analisadaPor === U.dani && v.documento === JPG, "em análise (as fotos ficam até a decisão)");
r = await dani("analisar", { uid: U.edu }); ok(!r.ok, "analisar de novo é recusado");
const n18 = new Date(); n18.setFullYear(n18.getFullYear() - 17);
await db.doc(`usuarios/${U.edu}`).set({ dataNascimento: n18.toISOString().slice(0, 10) }, { merge: true });
r = await dani("decidir", { uid: U.edu, aprovar: true }); ok(!r.ok && /18/.test(r.msg), "menor de 18 não é aprovado");
await db.doc(`usuarios/${U.edu}`).set({ dataNascimento: "1990-05-01" }, { merge: true });
r = await dani("decidir", { uid: U.edu, aprovar: true });
v = await ler(U.edu); c = await conta(U.edu);
const pub = (await db.doc(`perfis_publicos/${U.edu}`).get()).data();
ok(r.ok && v.status === "aprovada" && !("documento" in v) && !("selfie" in v) && v.analisadaEm, "aprovado: as fotos saíram do pedido");
ok(c.verificado === true && c.solicitacaoVerificacao === false && pub.verificado === true, "selo na conta e no perfil público");
const neg = (await db.doc(`negocios/${U.edu}_servicos`).get()).data(), an = (await db.doc("anuncios/vfAnEdu").get()).data();
ok(neg.nome === "Edu Reparos" && !neg.guardado && !(await db.doc(`guardados/negocios_${U.edu}_servicos`).get()).exists, "negócio guardado por falta de verificação voltou ao ar");
ok(an.ocultoAte === null, "anúncio escondido do jeito antigo voltou ao ar");
const logA = (await db.collection("admin_log").where("alvo", "==", U.edu).where("acao", "==", "verificar").get()).docs.map((d) => d.data());
ok(logA.some((l) => /Eduardo Lima/.test(l.detalhe) && l.por === U.dani), "registro de ações com o nome do documento");
const avA = (await db.collection("avisos").where("uid", "==", U.edu).get()).docs.map((d) => d.data());
ok(avA.some((a) => a.titulo === "Seu perfil foi verificado"), "aviso para a pessoa");
r = await dani("decidir", { uid: U.edu, aprovar: false, motivo: "Mudou de ideia." }); ok(!r.ok && /decidido/.test(r.msg), "pedido decidido não muda");
r = await edu("pedir", pedido()); ok(!r.ok && /já é verificado/.test(r.msg), "verificado não pede de novo");

console.log("Não aprovar");
r = await dani("decidir", { uid: U.ana, aprovar: false }); ok(!r.ok && /motivo/.test(r.msg), "não aprovar sem motivo é recusado");
r = await dani("decidir", { uid: U.ana, aprovar: false, motivo: "Documento ilegível." });
v = await ler(U.ana); c = await conta(U.ana);
ok(r.ok && v.status === "recusada" && v.motivoRecusa === "Documento ilegível." && !("documento" in v) && !("selfie" in v), "não aprovado com o motivo e sem as fotos");
ok(c.verificado === false && c.solicitacaoVerificacao === false, "conta sem selo");
const avR = (await db.collection("avisos").where("uid", "==", U.ana).where("titulo", "==", "Pedido de verificação não aprovado").get()).docs.map((d) => d.data());
ok(avR.some((a) => /30 dias/.test(a.texto)), "aviso com o motivo e os 30 dias");
r = await ana("pedir", pedido()); ok(!r.ok && /a partir de/.test(r.msg), "antes de 30 dias não pede de novo");
await db.doc(`verificacoes/${U.ana}`).update({ analisadaEm: Timestamp.fromMillis(Date.now() - 31 * 864e5) });
r = await ana("pedir", pedido()); v = await ler(U.ana);
ok(r.ok && v.status === "pendente" && !("motivoRecusa" in v) && !("analisadaPor" in v), "30 dias depois pede de novo (pedido limpo)");

console.log("Pedido antigo (sem documento)");
await db.doc(`verificacoes/${U.hele}`).delete();
await db.doc(`usuarios/${U.hele}`).set({ solicitacaoVerificacao: true, verificacaoPedido: { nomeLegal: "Helena", semDocumento: true } }, { merge: true });
r = await dani("decidir", { uid: U.hele, aprovar: true }); ok(!r.ok && /só um dono/.test(r.msg), "a moderação não aprova pedido sem documento");
r = await admin("decidir", { uid: U.hele, aprovar: true }); c = await conta(U.hele);
ok(r.ok && c.verificado === true && !c.verificacaoPedido, "o dono aprova o pedido antigo");

console.log("Limite por dia");
await db.doc(`servidor_limites/${U.gui}`).set({ dia: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), verif: 5 });
await db.doc(`usuarios/${U.gui}`).set({ criadoEm: velho }, { merge: true });
r = await gui("pedir", pedido()); ok(!r.ok && /muitos pedidos/.test(r.msg), "5 pedidos por dia no máximo");

// Limpeza
for (const uid of [U.ana, U.edu, U.gui, U.hele]) { await db.doc(`verificacoes/${uid}`).delete(); await db.doc(`servidor_limites/${uid}`).delete(); }
await db.doc(`usuarios/${U.hele}`).set({ verificado: false }, { merge: true });
await db.doc(`negocios/${U.edu}_servicos`).delete(); await db.doc("anuncios/vfAnEdu").delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
