// Moderação pelo servidor (functions/moderacao.js, função "moderacao"): quem pode, sanção com histórico e conteúdo
// guardado, tirar a sanção, selo (pedido aprovado / dono direto / menor de 18), esconder e mostrar, banir de programa,
// má-fé, denúncias e reportes — sempre com o registro (admin_log) gravado pelo servidor.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001) e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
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
  const fn = httpsCallable(f, "moderacao", { timeout: 120000 });
  return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const ana = await cliente("ana"), admin = await cliente("admin"), dani = await cliente("dani");
const logs = async (alvo, acao) => (await db.collection("admin_log").where("alvo", "==", alvo).where("acao", "==", acao).get()).docs.map((d) => d.data());
const T = Timestamp.now();

// Preparo: um negócio e uma publicação do Bruno; Edu sem selo; pedido de verificação do Edu em análise.
await db.doc(`negocios/${U.bruno}_servicos`).set({ donoId: U.bruno, tipo: "servicos", nome: "Bruno Reparos", descricao: "Conserto", criadoEm: T, atualizadoEm: T });
await db.doc("diario/modPost1").set({ autorId: U.bruno, nome: "Bruno", texto: "Olá", criadoEm: T });
await db.doc(`sancoes/${U.bruno}`).delete();
await db.doc(`usuarios/${U.edu}`).set({ verificado: false, dataNascimento: "1990-05-01" }, { merge: true });
await db.doc(`verificacoes/${U.edu}`).set({ uid: U.edu, status: "em_analise" });
for (const id of [`negocios_${U.bruno}_servicos`, "diario_modPost1"]) await db.doc(`guardados/${id}`).delete();

console.log("Quem pode");
let r = await ana("sancao", { uid: U.bruno, tipo: "suspensao", dias: 7, motivo: "Teste" });
ok(!r.ok && r.code === "functions/permission-denied", "pessoa comum não modera");
r = await dani("sancao", { uid: U.admin, tipo: "suspensao", dias: 7, motivo: "Teste" });
ok(!r.ok && /dono do site/.test(r.msg), "moderação não suspende alguém da equipe");
r = await dani("sancao", { uid: U.dani, tipo: "suspensao", dias: 7, motivo: "Teste" });
ok(!r.ok, "ninguém se pune");

console.log("Sanção");
r = await dani("sancao", { uid: U.bruno, tipo: "suspensao", dias: 5, motivo: "Teste" }); ok(!r.ok, "duração fora da lista é recusada");
r = await dani("sancao", { uid: U.bruno, tipo: "suspensao", dias: 7, motivo: "Golpe no chat" });
let sc = (await db.doc(`sancoes/${U.bruno}`).get()).data();
ok(r.ok && sc.tipo === "suspensao" && sc.historico.length === 1 && sc.por === U.dani, "moderação suspende por 7 dias, com histórico");
let neg = (await db.doc(`negocios/${U.bruno}_servicos`).get()).data(), gd = (await db.doc(`guardados/negocios_${U.bruno}_servicos`).get()).data();
ok(neg.guardado === true && !neg.nome && gd?.motivo === "sancao" && gd.dados.nome === "Bruno Reparos" && Math.abs(gd.ate.toMillis() - sc.ate.toMillis()) < 5000, "o negócio vira esqueleto e o conteúdo fica guardado até o fim");
ok((await db.doc("diario/modPost1").get()).get("guardado") === true, "a publicação também some");
ok((await logs(U.bruno, "suspender")).some((l) => l.porNome === "Daniel Moderação"), "registro gravado pelo servidor");
ok((await db.collection("avisos").where("uid", "==", U.bruno).where("tipo", "==", "grave").get()).size >= 1, "aviso grave para a pessoa");
r = await dani("tirarSancao", { uid: U.bruno, motivo: "Engano" });
sc = (await db.doc(`sancoes/${U.bruno}`).get()).data(); neg = (await db.doc(`negocios/${U.bruno}_servicos`).get()).data();
ok(r.ok && sc.historico.length === 2 && sc.historico[1].tipo === "removida" && sc.ate.toMillis() <= Date.now(), "tirar a sanção guarda no histórico");
ok(neg.nome === "Bruno Reparos" && !neg.guardado && !(await db.doc(`guardados/negocios_${U.bruno}_servicos`).get()).exists, "o conteúdo volta igual");

// Comunidade também sai do ar na suspensão; sanção tirada com a conta desativada pela própria pessoa.
await db.doc("comunidade/modCom1").set({ donoId: U.bruno, categoria: "doacao", titulo: "Sofá", status: "disponivel", criadoEm: T, atualizadoEm: T });
await db.doc("guardados/comunidade_modCom1").delete();
await dani("sancao", { uid: U.bruno, tipo: "suspensao", dias: 7, motivo: "Golpe" });
ok((await db.doc("comunidade/modCom1").get()).get("guardado") === true, "o anúncio da Comunidade também some na suspensão");
await db.doc(`usuarios/${U.bruno}`).set({ desativacao: { ate: null, modo: "manual" } }, { merge: true });
await dani("tirarSancao", { uid: U.bruno, motivo: "Engano" });
const gc = (await db.doc("guardados/comunidade_modCom1").get()).data(), ic = (await db.doc("comunidade/modCom1").get()).data();
ok(gc?.motivo === "conta" && gc.porEquipe === false && ic.guardado === true && ic.ocultoPelaEquipe === false, "conta desativada pela pessoa: continua escondido, mas volta quando ela reativar");
await db.doc(`usuarios/${U.bruno}`).update({ desativacao: FieldValue.delete() });
{ const g = await db.collection("guardados").where("dono", "==", U.bruno).get(); for (const x of g.docs) { await db.doc(`${x.get("colecao")}/${x.get("docId")}`).set(x.get("dados")); await x.ref.delete(); } }
await db.doc("comunidade/modCom1").delete();

console.log("Selo");
r = await dani("selo", { uid: U.edu, sim: true, detalhe: "x" }); ok(!r.ok && /pedido de verificação aprovado/.test(r.msg), "moderação não dá o selo sem o pedido aprovado");
await db.doc(`verificacoes/${U.edu}`).update({ status: "aprovada" });
r = await dani("selo", { uid: U.edu, sim: true, detalhe: "Pedido aprovado" });
ok(r.ok && (await db.doc(`usuarios/${U.edu}`).get()).get("verificado") === true && (await logs(U.edu, "verificar")).length >= 1, "com o pedido aprovado, a moderação dá o selo");
r = await dani("selo", { uid: U.edu, sim: false, detalhe: "Nome mudou" });
ok(r.ok && (await db.doc(`usuarios/${U.edu}`).get()).get("verificado") === false, "a moderação tira o selo");
await db.doc(`verificacoes/${U.edu}`).update({ status: "em_analise" });
r = await dani("selo", { uid: U.edu, sim: true, direto: true, detalhe: "Parceiro oficial" }); ok(!r.ok, "só o dono dá o selo direto");
r = await admin("selo", { uid: U.edu, sim: true, direto: true, detalhe: "curto" }); ok(!r.ok, "selo direto exige dizer como a identidade foi confirmada");
await db.doc(`usuarios/${U.edu}`).update({ dataNascimento: new Date(Date.now() - 16 * 365.25 * 864e5).toISOString().slice(0, 10) });
r = await admin("selo", { uid: U.edu, sim: true, direto: true, detalhe: "Contrato assinado em 10/10" }); ok(!r.ok && /maiores de 18/.test(r.msg), "menor de 18 não ganha selo");
await db.doc(`usuarios/${U.edu}`).update({ dataNascimento: "1990-05-01" });
r = await admin("selo", { uid: U.edu, sim: true, direto: true, detalhe: "Contrato assinado em 10/10" });
ok(r.ok && (await db.doc(`usuarios/${U.edu}`).get()).get("verificado") === true && (await db.collection("avisos").where("uid", "==", U.edu).get()).docs.some((d) => /verificado/.test(d.get("titulo"))), "dono dá o selo direto (com aviso)");

console.log("Esconder, mostrar e banir de programa");
r = await dani("esconder", { col: "diario", id: "modPost1", motivo: "moderacao" });
ok(r.ok && (await db.doc("guardados/diario_modPost1").get()).get("motivo") === "moderacao", "esconder publicação");
r = await dani("mostrar", { col: "diario", id: "modPost1" });
ok(r.ok && (await db.doc("diario/modPost1").get()).get("texto") === "Olá", "mostrar devolve igual");
r = await dani("esconder", { col: "usuarios", id: U.ana }); ok(!r.ok, "coleção fora da lista é recusada");
r = await dani("banirPrograma", { uid: U.bruno, tipo: "servicos", dias: 30, motivo: "Golpe" });
const pb = (await db.doc(`programa_banidos/${U.bruno}_servicos`).get()).data();
ok(r.ok && pb.tipo === "servicos" && pb.ate.toMillis() > Date.now() + 29 * 864e5 && (await db.doc(`negocios/${U.bruno}_servicos`).get()).get("guardado") === true, "banir de Freelances por 30 dias esconde o perfil");
r = await dani("mostrar", { col: "negocios", id: `${U.bruno}_servicos` });

console.log("Má-fé");
r = await dani("maFe", { uid: U.bruno, nivel: 1, motivo: "Duas contas" });
const bans = await Promise.all(["servicos", "delivery", "automotivo"].map((t) => db.doc(`programa_banidos/${U.bruno}_${t}`).get()));
ok(r.ok && bans.every((b) => /^Má-fé ao anunciar/.test(b.get("motivo"))), "nível 1: banido de todos os programas de anúncio");
ok((await logs(U.bruno, "punir_ma_fe")).length >= 1, "registro da punição");

console.log("Denúncias e reportes");
await db.doc("denuncias/modDen1").set({ tipo: "perfil", alvoId: U.bruno, itemId: U.bruno, autorId: U.ana, motivo: "golpe", status: "nova", criadoEm: T });
r = await dani("responsavelDenuncia", { id: "modDen1", responsavel: U.dani });
ok(r.ok && (await db.doc("denuncias/modDen1").get()).get("responsavelNome") === "Daniel Moderação", "assumir a denúncia");
r = await dani("denuncia", { id: "modDen1", status: "resolvida", acaoTomada: "aviso", nota: "Avisado" });
ok(r.ok && (await db.doc("denuncias/modDen1").get()).get("analisadaPor") === U.dani && (await db.doc("denuncias/modDen1").get()).get("acao") === "aviso" && (await logs(U.bruno, "denuncia_resolvida")).length >= 1, "resolver a denúncia (ação tomada e registro)");
r = await dani("denuncia", { id: "modDen1", status: "descartada" }); ok(!r.ok && /já foi decidida/.test(r.msg), "decidida não muda");
await db.doc("reportes/modRep1").set({ tipo: "atendimento", chamadoId: "abc123", autorId: U.ana, alvoId: U.dani, motivo: "grosseria", status: "novo", criadoEm: T });
r = await dani("reporte", { id: "modRep1", status: "em_analise" }); ok(!r.ok && /sobre você/.test(r.msg), "ninguém decide o reporte sobre si mesmo");
await db.doc("reportes/modRep1").update({ alvoId: U.fabi }); r = await dani("reporte", { id: "modRep1", status: "em_analise" }); ok(r.ok, "reporte em análise");
r = await dani("reporte", { id: "modRep1", status: "novo" }); ok(!r.ok, "não volta para novo");
r = await dani("reporte", { id: "modRep1", status: "resolvido", nota: "Conversado" }); ok(r.ok && (await db.doc("reportes/modRep1").get()).get("status") === "resolvido", "reporte resolvido");

// Limpa o que o teste criou.
for (const p of [`sancoes/${U.bruno}`, `verificacoes/${U.edu}`, "denuncias/modDen1", "reportes/modRep1", "diario/modPost1", `negocios/${U.bruno}_servicos`]) await db.doc(p).delete();
for (const t of ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"]) await db.doc(`programa_banidos/${U.bruno}_${t}`).delete();
for (const s of (await db.collection("guardados").where("dono", "==", U.bruno).get()).docs) await s.ref.delete();
for (const uid of [U.bruno, U.edu]) for (const s of (await db.collection("avisos").where("uid", "==", uid).get()).docs) await s.ref.delete();
await db.doc(`usuarios/${U.edu}`).update({ verificado: false });
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
