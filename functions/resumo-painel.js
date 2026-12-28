// =====================================================
// Resumo do painel, montado no servidor (resumo-base.js, copiado no predeploy). Função resumoPainel, só para a equipe:
//   ver { lugar }                 o resumo pronto de um lugar ("br", "uf_SC", "cid_Florianópolis/SC"); a receita só para donos
//   bairro { uf, cidade, bairro } calcula na hora (há bairros demais para guardar um por um)
//   cidadesNovas { de, ate }      de onde vieram as contas novas entre dois dias
//   atualizar                     monta de novo agora (dono e moderação; no máximo de 10 em 10 min)
// A versão agendada roda de hora em hora e decide sozinha se já é hora: quanto maior a plataforma, mais espaçado (cada
// rodada lê todos os documentos uma vez). painel_resumo/{id} = { json, em }: texto, para não virar milhares de índices.
// =====================================================
import { FieldPath } from "firebase-admin/firestore";
import { montarResumo, cidadesNovas, somarPessoas, diaBR } from "./resumo-base.js";
import { nivelPlano, PLANOS } from "./planos-base.js";

const erro = (HttpsError, c, m) => { throw new HttpsError(c, m, { hf: true }); };
const ID = (lugar) => encodeURIComponent(lugar); // "/" não pode no nome do documento
const MIN = 6e4, H = 60 * MIN, PAG = 2000;
export const intervalo = (lidos) => (lidos < 2000 ? H : lidos < 20000 ? 6 * H : 24 * H);

// Todos os documentos em ordem de id, em páginas, só com os campos pedidos.
const leitor = (db) => async function* (col, campos) {
  let ultimo = null;
  for (;;) {
    let q = db.collection(col).orderBy(FieldPath.documentId()).select(...campos).limit(PAG); if (ultimo) q = q.startAfter(ultimo);
    const s = await q.get();
    for (const d of s.docs) yield { ...d.data(), id: d.id };
    if (s.size < PAG) return; ultimo = s.docs[s.size - 1].id;
  }
};

// Uma montagem por vez: a trava vence sozinha se a função cair no meio.
export async function rodarResumo(db, { forcar = false } = {}) {
  const est = db.doc("painel_resumo/_estado"), agora = Date.now();
  const pode = await db.runTransaction(async (tx) => {
    const e = (await tx.get(est)).data() || {}, idade = agora - (e.em || 0);
    if ((e.rodando || 0) > agora) return "rodando";
    if (e.em && idade < (forcar ? 10 * MIN : intervalo(e.lidos || 0) - 5 * MIN)) return "recente";
    tx.set(est, { rodando: agora + 31 * MIN }, { merge: true }); return "";
  });
  if (pode) return { feito: false, motivo: pode };
  try {
    const r = await montarResumo(leitor(db), { nivelPlano, PLANOS, agora }), w = db.bulkWriter();
    for (const [id, x] of r.lugares) w.set(db.doc("painel_resumo/" + ID(id)), { json: JSON.stringify(x), em: agora });
    // Lugar que ficou sem ninguém não pode continuar mostrando o número antigo.
    const velhos = await db.collection("painel_resumo").where("em", "<", agora).select().get();
    velhos.docs.forEach((d) => { if (d.id !== "_estado" && !r.lugares.has(decodeURIComponent(d.id))) w.delete(d.ref); });
    await w.close();
    await est.set({ em: agora, lidos: r.lidos, segundos: Math.round((Date.now() - agora) / 1000), rodando: 0 });
    return { feito: true, lidos: r.lidos, lugares: r.lugares.size };
  } catch (e) { await est.set({ rodando: 0 }, { merge: true }).catch(() => {}); throw e; }
}

const cache = new Map();
const lembrar = async (k, fn) => { const c = cache.get(k); if (c && c.ate > Date.now()) return c.v; const v = await fn(); if (cache.size > 200) cache.clear(); cache.set(k, { v, ate: Date.now() + 10 * MIN }); return v; };
// Contou de novo (em qualquer cópia da função): o que estava lembrado da contagem anterior não vale mais.
const contagem = async (db) => (await db.doc("painel_resumo/_estado").get()).get("em") || Date.now();

export async function acaoResumo(db, HttpsError, auth, dados = {}) {
  if (!auth) erro(HttpsError, "unauthenticated", "Entre na sua conta.");
  const papel = (await db.doc(`admins/${auth.uid}`).get()).get("papel");
  if (!["dono", "moderacao", "suporte", "comercial"].includes(papel)) erro(HttpsError, "permission-denied", "Só a equipe do Help Floripa vê estes números.");
  const { acao } = dados;
  if (acao === "atualizar") {
    if (!["dono", "moderacao"].includes(papel)) erro(HttpsError, "permission-denied", "Só os donos e a moderação atualizam os números.");
    const r = await rodarResumo(db, { forcar: true }); if (r.feito) cache.clear(); return r;
  }
  if (acao === "ver") {
    const lugar = String(dados.lugar || "br"); if (!/^(br|uf_[A-Z]{2}|cid_.{1,100})$/.test(lugar)) erro(HttpsError, "invalid-argument", "Lugar inválido.");
    let d = await db.doc("painel_resumo/" + ID(lugar)).get();
    if (!d.exists && lugar === "br") { await rodarResumo(db); d = await db.doc("painel_resumo/br").get(); } // 1ª vez
    if (!d.exists) return { vazio: true };
    const x = JSON.parse(d.get("json")); if (papel !== "dono") delete x.rec;
    return { x, em: d.get("em") };
  }
  if (acao === "cidadesNovas") {
    const { de, ate } = dados; if (![de, ate].every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))) erro(HttpsError, "invalid-argument", "Período inválido.");
    return { lista: await lembrar(`cid|${de}|${ate}|${await contagem(db)}`, async () => {
      const s = await db.collection("painel_resumo").where(FieldPath.documentId(), ">=", "cid_").where(FieldPath.documentId(), "<", "cid`").get();
      return cidadesNovas(s.docs.map((d) => [decodeURIComponent(d.id), JSON.parse(d.get("json"))]), de, ate);
    }) };
  }
  if (acao === "bairro") {
    const uf = String(dados.uf || ""), cidade = String(dados.cidade || "").slice(0, 80), bairro = String(dados.bairro || "").slice(0, 60);
    if (!/^[A-Z]{2}$/.test(uf) || !cidade || !bairro) erro(HttpsError, "invalid-argument", "Bairro inválido.");
    return { em: Date.now(), x: await lembrar(`bai|${uf}|${cidade}|${bairro}`, async () => {
      const contas = await db.collection("usuarios").where("uf", "==", uf).where("cidade", "==", cidade).where("endereco.bairro", "==", bairro).select("criadoEm", "dataNascimento", "privacidade.mostrarOnline").get();
      const lista = [], donos = new Set(), docs = contas.docs;
      for (let i = 0; i < docs.length; i += 300) {
        const l = docs.slice(i, i + 300), p = await db.getAll(...l.map((d) => db.doc("perfis_publicos/" + d.id)), { fieldMask: ["ultimoAcesso", "criadoEm"] });
        l.forEach((d, k) => lista.push({ criadoEm: p[k].get("criadoEm"), ...d.data(), id: d.id, ultimoAcesso: p[k].get("ultimoAcesso") }));
      }
      for (let i = 0; i < docs.length; i += 30) (await db.collection("negocios").where("donoId", "in", docs.slice(i, i + 30).map((d) => d.id)).select("donoId").get()).docs.forEach((d) => donos.add(d.get("donoId")));
      return somarPessoas(lista, diaBR(Date.now()), donos);
    }) };
  }
  erro(HttpsError, "invalid-argument", "Ação desconhecida.");
}
