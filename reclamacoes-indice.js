// =====================================================
// Índice nacional das Reclamações (02/01/2027). Cada reclamação (queixas/{id} e avaliacoes/{id} de negócio com nota 1 ou 2)
// leva um campo `rec` que só o servidor grava:
//   rec = { em: quando reclamou, sit: pendente|respondida|resolvida, resp: teve resposta escrita, mot, t: tempo de resposta,
//           uf, ibge, tipo, f: [chaves de filtro], busca: [palavras] }
// `f` guarda as combinações já prontas ("SC|saude|pendente"): UM índice (rec.f + rec.em) serve para lugar, área, situação,
// negócio e pessoa, em qualquer mistura. Chaves: LUGAR|AREA|SITUACAO (br, SC, c4205407) · r:UID|NEGOCIO|SITUACAO (recebidas)
// · e:UID||SITUACAO (enviadas). Vazio = todas; SITUACAO também aceita "resp" (com resposta escrita, só para contar).
// Os números de cada pessoa ficam somados em notas/rec_{uid} { r: recebidas, e: enviadas } e mudam na MESMA transação, pela
// diferença entre o `rec` antigo e o novo: repetir não conta duas vezes.
// notas/rec_estado { v, fase, cursor, pronto, fila }: preenchimento das antigas e a fila do que precisa ser refeito
// (rodadaReclamacoes, chamada pela horaCerta a cada 5 min). Enquanto `pronto` não chega, a página usa o jeito antigo.
// Sem firebase-admin aqui (recebe o db). Copiado para functions/ no predeploy, junto com o busca.js.
// =====================================================
import { termosBusca, palavrasDe } from "./busca.js";

export const VERSAO = 1;
const SITS = ["pendente", "respondida", "resolvida"];
const MOTIVOS = { atraso: "Atraso ou prazo não cumprido", qualidade: "Qualidade do serviço ou produto", cobranca: "Cobrança indevida ou valor diferente", ausencia: "Não compareceu ou não entregou", atendimento: "Atendimento ou comunicação", golpe: "Suspeita de golpe", outro: "Outro motivo" };
const AREAS = { servicos: "Freelances", delivery: "Delivery", lojinha: "Shopping", imoveis: "Imóveis", saude: "Saúde", automotivo: "Automotivo" };
const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
// O banco devolve os campos em outra ordem: compara sempre na mesma.
const emOrdem = (v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort().map((k) => [k, emOrdem(v[k])]) : v);
const igual = (a, b) => JSON.stringify(emOrdem(a)) === JSON.stringify(emOrdem(b));

// Tempo até a resposta: "h0".."h23" (horas) ou "d1".."d400" (dias), como a página escreve.
export function chaveTempo(x) {
  if (!(x > 0) || x >= 400 * 864e5) return "";
  const h = x / 36e5;
  return h < 1 ? "h0" : h < 23.5 ? `h${Math.round(h)}` : `d${Math.max(1, Math.round(h / 24))}`;
}

// Como fica o `rec` de um documento (null = não é reclamação). velho: o rec de antes (negócio apagado não perde o lugar).
export function montarRec({ col, d, resposta, negocio: n, alvo: p, autor: a, velho }) {
  const queixa = col === "queixas";
  if (!queixa && !(d.tipo === "negocio" && (d.nota === 1 || d.nota === 2))) return null;
  const em = queixa ? d.abertaEm || d.criadoEm : d.criadoEm;
  if (!em || !d.alvoId || !d.negocioId) return null;
  const texto = String((queixa ? d.resposta : resposta?.texto) || ""), quando = queixa ? d.respondidaEm : resposta?.criadoEm;
  const sit = (queixa ? d.status === "resolvida" : resposta?.resolvido === true) ? "resolvida" : texto ? "respondida" : "pendente";
  const tipo = n?.tipo || String(d.negocioId).split("_").pop(), lugar = n?.uf || n?.cidade ? n : p?.uf ? p : null;
  const uf = lugar ? String(lugar.uf || String(lugar.cidade || "").match(/[\/,-]\s*([A-Za-z]{2})\s*$/)?.[1] || "").toUpperCase() : velho?.uf || "", ibge = lugar ? Number(lugar.cidadeIbge) || 0 : velho?.ibge || 0;
  const f = new Set(), fins = ["", sit, ...(texto ? ["resp"] : [])];
  for (const s of fins) {
    for (const l of ["br", uf, ibge ? "c" + ibge : ""]) if (l) { f.add(`${l}||${s}`); f.add(`${l}|${tipo}|${s}`); }
    f.add(`r:${d.alvoId}||${s}`); f.add(`r:${d.alvoId}|${d.negocioId}|${s}`);
    if (d.autorId) f.add(`e:${d.autorId}||${s}`);
  }
  const relato = queixa ? d.texto : d.comentario, nomeAutor = a?.nome || d.autorNome || "";
  const busca = [...new Set([...termosBusca([n?.nome, p?.nome, p?.nickname, nomeAutor, lugar?.cidade, AREAS[tipo], queixa ? MOTIVOS[d.motivo] : ""]), ...palavrasDe(`${relato || ""} ${texto}`).filter((w) => w.length > 2).map((w) => w.slice(0, 15))])].slice(0, 220);
  return { em, sit, resp: !!texto, mot: queixa ? MOTIVOS[d.motivo] ? d.motivo : "outro" : "nota", t: texto ? chaveTempo(ms(quando) - ms(em)) : "", uf, ibge, tipo, f: [...f].sort(), busca };
}

// Soma (ou tira) uma reclamação dos números.
function somar(s, rec, neg, k) {
  const mais = (o, c) => { const v = (o[c] || 0) + k; if (v > 0) o[c] = v; else delete o[c]; };
  mais(s, "n"); mais(s, rec.sit); if (rec.resp) mais(s, "resp");
  if (!neg) return;
  for (const c of ["m", "t", "g"]) s[c] ||= {};
  mais(s.m, rec.mot); if (rec.t) mais(s.t, rec.t);
  const g = (s.g[neg] ||= {}); mais(g, "n"); mais(g, rec.sit); if (rec.resp) mais(g, "resp"); if (!g.n) delete s.g[neg];
}
const pesa = (r) => (r ? [r.sit, r.resp, r.mot, r.t] : null);

// Refaz o `rec` de uma reclamação e acerta os números das duas pessoas.
export async function indexar(db, col, id) {
  const ref = db.doc(`${col}/${id}`);
  return db.runTransaction(async (tx) => {
    const s = await tx.get(ref); if (!s.exists) return false;
    const d = s.data(), velho = d.rec || null, ehNeg = col === "queixas" || d.tipo === "negocio";
    let novo = null;
    if (ehNeg && d.alvoId && d.negocioId) {
      const [n, p, a, r] = await tx.getAll(db.doc(`negocios/${d.negocioId}`), db.doc(`perfis_publicos/${d.alvoId}`), db.doc(`perfis_publicos/${d.autorId || "-"}`), db.doc(`reclamacoes/${id}`));
      novo = montarRec({ col, d, resposta: col === "avaliacoes" && r.exists ? r.data() : null, negocio: n.exists && n.get("guardado") !== true ? n.data() : null, alvo: p.data(), autor: a.data(), velho });
    }
    const mud = {}, semFoto = col === "avaliacoes" && String(d.autorFoto || "").startsWith("data:");
    if (semFoto) mud.autorFoto = ""; // a foto vem do perfil público; repetida aqui pesava até 200 KB por nota
    const limpo = (r) => r && { ...r, em: ms(r.em) };
    if (!igual(limpo(velho), limpo(novo))) mud.rec = novo;
    if (!Object.keys(mud).length) return false;
    if (!igual(pesa(velho), pesa(novo))) {
      const rA = db.doc(`notas/rec_${d.alvoId}`), rE = d.autorId ? db.doc(`notas/rec_${d.autorId}`) : null;
      const [sa, se] = rE ? await tx.getAll(rA, rE) : await tx.getAll(rA);
      const A = sa.data()?.r || {}, E = se?.data()?.e || {};
      if (velho) { somar(A, velho, d.negocioId, -1); somar(E, velho, "", -1); }
      if (novo) { somar(A, novo, d.negocioId, 1); somar(E, novo, "", 1); }
      tx.set(rA, { r: A }, { mergeFields: ["r"] });
      if (rE) tx.set(rE, { e: E }, { mergeFields: ["e"] });
    }
    tx.update(ref, mud);
    return true;
  }, { maxAttempts: 15 });
}

const ESTADO = "notas/rec_estado";
// Põe na fila o que precisa ser refeito: "avaliacoes/ID", "queixas/ID", "p:UID" (nome mudou) ou "n:NEGOCIO" (nome ou cidade mudou).
export async function enfileirar(db, item) {
  const ref = db.doc(ESTADO);
  await db.runTransaction(async (tx) => {
    const fila = (await tx.get(ref)).get("fila") || [];
    if (fila.includes(item)) return;
    // Fila grande demais (algo falhou por muito tempo): confere tudo de novo, sem perder nada.
    tx.set(ref, fila.length >= 500 ? { fila: [], pronto: false, fase: "", cursor: "" } : { fila: [...fila, item] }, { merge: true });
  });
}
// Na hora, dentro da ação da pessoa; não deu = fica na fila (a gravação dela já valeu).
export async function indexarJa(db, col, id) {
  for (let i = 0; i < 2; i++) { try { await indexar(db, col, id); return; } catch (e) { console.warn("reclamações: índice", col, id, e?.message || e); } }
  await enfileirar(db, `${col}/${id}`).catch((e) => console.error("reclamações: fila", id, e?.message || e));
}
// Negócio ou pessoa com reclamações mudou de nome/cidade: refaz por trás.
export async function avisarMudanca(db, uid, item) {
  try { if ((await db.doc(`notas/rec_${uid}`).get()).exists) await enfileirar(db, item); } catch (e) { console.warn("reclamações: aviso", item, e?.message || e); }
}

// As da mesma pessoa vão uma atrás da outra (mudam os mesmos números; juntas ficariam se esperando), pessoas diferentes ao mesmo tempo.
async function porPessoa(docs, n, fn) {
  const filas = new Map(); docs.forEach((d) => { const k = d.get("alvoId") || d.id; filas.set(k, [...(filas.get(k) || []), d]); });
  const todas = [...filas.values()].sort((a, b) => b.length - a.length);
  await Promise.all(Array.from({ length: n }, async () => { for (let f; (f = todas.shift());) for (const d of f) await fn(d); }));
}
async function refazer(db, item) {
  if (/^(avaliacoes|queixas)\//.test(item)) { const [c, id] = item.split("/"); await indexar(db, c, id); return 1; }
  const alvo = item.slice(2), chaves = item.startsWith("n:") ? [`r:${alvo.slice(0, alvo.lastIndexOf("_"))}|${alvo}|`] : [`r:${alvo}||`, `e:${alvo}||`];
  let n = 0;
  for (const chave of chaves) for (const col of ["avaliacoes", "queixas"]) {
    const s = await db.collection(col).where("rec.f", "array-contains", chave).select("alvoId").get();
    await porPessoa(s.docs, 10, (d) => indexar(db, col, d.id)); n += s.size;
  }
  return n;
}

// Uma rodada: primeiro a fila, depois um pedaço das antigas. tirarFoto(ref, dados): passa a foto da reclamação para o Storage.
export async function rodadaReclamacoes(db, { tirarFoto = null, tempo = 90000, lote = 200 } = {}) {
  const fim = Date.now() + tempo, ref = db.doc(ESTADO), e = (await ref.get()).data() || {}, r = { refeitas: 0, antigas: 0, pronto: !!e.pronto && e.v === VERSAO };
  const feitos = [];
  for (const item of e.fila || []) { if (Date.now() > fim) break; try { r.refeitas += await refazer(db, item); feitos.push(item); } catch (x) { console.error("reclamações: fila", item, x?.message || x); } }
  if (feitos.length) await db.runTransaction(async (tx) => { const f = (await tx.get(ref)).get("fila") || []; tx.update(ref, { fila: f.filter((x) => !feitos.includes(x)) }); });
  if (r.pronto) return r;
  let fase = e.v === VERSAO && e.fase ? e.fase : "avaliacoes", cursor = e.v === VERSAO ? e.cursor || "" : "";
  while (Date.now() < fim) {
    let q = db.collection(fase).orderBy("__name__").limit(lote); if (cursor) q = q.startAfter(cursor);
    const s = await q.get();
    await porPessoa(s.docs, 12, async (d) => { if (fase === "queixas" && tirarFoto) await tirarFoto(d.ref, d.data()).catch((x) => console.warn("reclamações: foto", d.id, x?.message || x)); await indexar(db, fase, d.id); });
    r.antigas += s.size; cursor = s.docs.at(-1)?.id || cursor;
    if (s.size < lote) { if (fase === "queixas") { r.pronto = true; await ref.set({ v: VERSAO, pronto: true, fase: "", cursor: "" }, { merge: true }); return r; } fase = "queixas"; cursor = ""; }
    await ref.set({ v: VERSAO, pronto: false, fase, cursor }, { merge: true });
  }
  return r;
}
