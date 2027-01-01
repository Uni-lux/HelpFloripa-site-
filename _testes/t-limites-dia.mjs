// Limites por dia contra spam (functions/limite-dia.js, 01/01/2027): no limite recusa com o texto certo e details.hf; abaixo dele conta; dia novo zera; pedidos
// juntos não furam; seguir e pedir vínculo acima do limite são desfeitos pelo servidor. Uso: FUNCOES=1 ./emulador.sh + node seed.mjs && node t-limites-dia.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app"; import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs"; import { LIMITES_DIA as L } from "../functions/limite-dia.js";
const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm")); let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }), a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true }); await signInWithEmailAndPassword(a, "edu@teste.com", "teste123");
const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
const chamar = async (fn, d) => { try { return { ok: true, ...(await httpsCallable(f, fn, { timeout: 60000 })(d)).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message, hf: e.details?.hf }; } };
const E = U.edu, lim = db.doc(`servidor_limites/${E}`), dia = new Date(Date.now() - 108e5).toISOString().slice(0, 10), T = Timestamp.now(), anu = { titulo: "Casa teste", finalidade: "venda", categoria: "casa", preco: 1000, bairro: "Centro", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, descricao: "Casa boa para teste", fotos: [] };
await db.doc(`usuarios/${E}`).set({ verificado: true }, { merge: true }); await db.doc(`anuncios/ld1`).set({ ...anu, donoId: E, tipo: "imovel", ativo: true, criadoEm: T, atualizadoEm: T });
await db.doc("suporte/ld1").set({ uid: E, status: "aberto", assunto: "x", categoria: "outro", criadoEm: T, atualizadoEm: T });
const CASOS = [["negNovo", "negocios", { acao: "salvar", tipo: "automotivo", dados: { nome: "Oficina do Edu", categoria: "mecanica", categorias: ["mecanica"], descricao: "Oficina de teste completa", bairro: "Centro", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, fotos: [], itens: [] } }],
  ["anuNovo", "negocios", { acao: "anuncio", dados: anu }], ["negMuda", "negocios", { acao: "anuncioParcial", id: "ld1", campos: { busca: ["casa"] } }], ["avalia", "avaliacoes", { acao: "avaliar" }], ["avalResp", "avaliacoes", { acao: "responderReclamacao" }],
  ["perfilMuda", "perfil", { acao: "salvar", bio: "oi" }], ["corridaCad", "corrida", { acao: "cadastro" }], ["supMsg", "suporte", { acao: "mensagem", id: "ld1", texto: "oi" }], ["planoPed", "planos", { acao: "pedido", plano: "plus", meses: 1 }]];
for (const [t, fn, d] of CASOS) {
  await lim.set({ dia, [t]: L[t][0], sos: 1 }); const r = await chamar(fn, d); ok(!r.ok && r.code === "functions/resource-exhausted" && r.msg === L[t][1] && r.hf === true, `${t}: no limite recusa (${r.code || "passou"} ${r.msg || ""})`);
  await lim.set({ dia, [t]: 1, sos: 1 }); const q = await chamar(fn, d), s = (await lim.get()).data(); ok(q.code !== "functions/resource-exhausted" && s[t] === 2 && s.sos === 1, `  abaixo dele conta e não mexe nos outros (${s[t]}; ${q.ok ? "ok" : q.msg})`);
}
await lim.set({ dia: "2020-01-01", negMuda: 300 }); ok((await chamar("negocios", CASOS[2][2])).ok && (await lim.get()).get("negMuda") === 1, "dia novo começa do zero");
await lim.set({ dia, negMuda: 297 }); { const r = await Promise.all([...Array(8)].map(() => chamar("negocios", CASOS[2][2]))); ok(r.filter((x) => x.ok).length <= 3 && (await lim.get()).get("negMuda") <= 300, `8 juntos com 3 vagas: passaram ${r.filter((x) => x.ok).length}`); }
await lim.set({ dia, perfilMuda: 60 }); { const r = await chamar("perfil", { acao: "salvar", atendimento: {} }); ok(r.code !== "functions/resource-exhausted", "tempo de resposta (automático) não conta"); }
// Nomes no padrão (nome-padrao.js): o novo é conferido e arrumado; o que já estava gravado maior continua valendo.
{ await lim.delete(); const neg = CASOS[0][2], com = (nome, itens = []) => chamar("negocios", { ...neg, dados: { ...neg.dados, nome, itens } }), ref = db.doc(`negocios/${E}_automotivo`), velho = "Nome antigo bem maior do que o limite novo de quarenta e cinco";
  let r = await com("x y".repeat(20)); ok(!r.ok && /no máximo 45/.test(r.msg) && r.hf, "nome maior que 45 é recusado: " + r.msg); r = await com("Chame (48) 99999-0000"); ok(!r.ok && /campos próprios/.test(r.msg), "telefone no nome é recusado");
  r = await com("OFICINA   DO EDU SILVAAAAA!!!!", [{ nome: "Troca  de óleo!!!", preco: 10 }]); const d = (await ref.get()).data(); ok(r.ok && d.nome === "Oficina do Edu Silva!" && d.itens[0].nome === "Troca de óleo!", `nome e item arrumados: ${d?.nome} / ${d?.itens?.[0]?.nome}`);
  await ref.update({ nome: velho }); r = await com(velho); ok(r.ok && (await ref.get()).get("nome") === velho, "nome antigo maior continua salvando"); }
const some = async (ref) => { for (let i = 0; i < 40; i++) { if (!(await ref.get()).exists) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
for (const [t, ref, doc] of [["seguir", db.doc(`relacoes/${E}_${U.gui}`), { tipo: "seguir", seguidorId: E, alvoId: U.gui, criadoEm: T }], ["vinculo", db.doc(`vinculos/ld_teste`), { de: E, para: U.gui, participantes: [E, U.gui], tipoDe: "amigo", tipoPara: "amigo", status: "pendente", criadoEm: T }]]) {
  await ref.delete(); await new Promise((r) => setTimeout(r, 600)); await lim.set({ dia, [t]: L[t][0] }); await ref.set(doc); ok(await some(ref), `${t}: acima do limite o servidor desfaz`);
  await lim.set({ dia, [t]: 0 }); await ref.set(doc); for (let i = 0; i < 40 && !(await lim.get()).get(t); i++) await new Promise((r) => setTimeout(r, 250)); ok((await lim.get()).get(t) === 1 && (await ref.get()).exists, "  normal: fica e conta 1"); await ref.delete();
}
await lim.delete(); for (const c of ["anuncios", "negocios"]) for (const x of (await db.collection(c).where("donoId", "==", E).get()).docs) if (x.id !== "an2" && !/_servicos$/.test(x.id)) await x.ref.delete(); await db.doc("suporte/ld1").delete();
console.log(falhas ? falhas + " FALHA(S)" : "TUDO CERTO"); process.exit(falhas ? 1 : 0);
