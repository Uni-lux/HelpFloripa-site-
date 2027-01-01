// =====================================================
// Avaliações e reclamações pelo SERVIDOR (09/12/2026). Antes o aparelho gravava a avaliação e o resumo (notas/)
// juntos e as regras conferiam tudo (muitas leituras por gravação). Agora a função "avaliacoes" confere as mesmas
// condições e grava avaliação + resumo numa transação; as regras de avaliacoes, notas, reclamacoes, queixas e cotas
// ficam só de leitura.
// Ações:
//   avaliar            { tipo: negocio|cliente, negocioId, alvoId (cliente), nota 1–5, comentario, pedidoId? }
//                      negocio: cliente avalia (n_{negocio}_{uid}); cliente: o dono avalia o cliente (c_{negocio}_{cliente}).
//                      Já existe = edição (troca a nota no resumo, sem contar de novo).
//   responderReclamacao { avalId, texto }     o negócio responde (ou corrige) a avaliação de 1–2 estrelas
//   resolverReclamacao  { avalId, resolvido } o cliente marca como resolvida (ou não)
//   queixa             { negocioId, motivo, texto, foto? }  abre ou reabre (cota: 3 a cada 30 dias)
//   responderQueixa    { id, texto }          o negócio responde (enquanto aberta)
//   resolverQueixa     { id }                 o cliente marca como resolvida
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { FieldPath, FieldValue } from "firebase-admin/firestore";
import { contarDia } from "./limite-dia.js";
import { indexarJa } from "./reclamacoes-indice.js"; // busca, filtros e números nacionais (campo rec)

const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,160}$/.test(v);
const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
export const TIPOS = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
export const MOTIVOS = ["atraso", "qualidade", "cobranca", "ausencia", "atendimento", "golpe", "outro"];
export const DIAS_CONTA = 3, LIMITE_COTA = 3, JANELA_DIAS = 30;
const FOTO = /^(data:image\/(jpeg|png|webp);base64,|https:\/\/firebasestorage\.googleapis\.com\/|https:\/\/lh3\.googleusercontent\.com\/)/;
export const fotoOk = (v) => v === "" || (typeof v === "string" && FOTO.test(v) && v.length < 250000);

// ---------- quem pode ----------
async function conta(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para avaliar ou reclamar.");
  const s = await db.doc(`sancoes/${auth.uid}`).get();
  if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > Date.now())) throw erro("permission-denied", "Sua conta está suspensa no momento, por isso não é possível avaliar ou reclamar.");
  return auth.uid;
}
// Conta com 3 dias (cadastro antigo sem a data começa a contar agora).
async function contaAntiga(db, uid) {
  const u = await db.doc(`usuarios/${uid}`).get();
  const criado = ms(u.get("criadoEm"));
  if (!criado) {
    if (u.exists) await u.ref.set({ criadoEm: FieldValue.serverTimestamp() }, { merge: true });
    throw erro("failed-precondition", `Para evitar contas falsas, avaliar e reclamar fica liberado ${DIAS_CONTA} dias depois do cadastro. Sua conta começou a contar agora.`);
  }
  const falta = Math.ceil((DIAS_CONTA * 864e5 - (Date.now() - criado)) / 864e5);
  if (falta > 0) throw erro("failed-precondition", `Para evitar contas falsas, contas novas podem avaliar e reclamar depois de ${DIAS_CONTA} dias. Falta${falta > 1 ? "m" : ""} ${falta} ${falta === 1 ? "dia" : "dias"}.`);
}
async function semBloqueio(db, a, b) {
  const [x, y] = await Promise.all([db.doc(`bloqueios/${a}_${b}`).get(), db.doc(`bloqueios/${b}_${a}`).get()]);
  if (x.exists || y.exists) throw erro("permission-denied", "Não é possível: há um bloqueio entre vocês.");
}
async function falaram(db, a, b) {
  const c = await db.doc(`conversas/${par(a, b)}`).get();
  return c.exists ? c.get("falaram") || {} : {};
}
async function negocio(db, negocioId) {
  if (!idOk(negocioId)) throw erro("invalid-argument", "Negócio inválido.");
  const n = await db.doc(`negocios/${negocioId}`).get();
  if (!n.exists) throw erro("not-found", "Negócio não encontrado.");
  return { id: n.id, ...n.data() };
}
// "Atendimento confirmado": pedido real entre os dois, do mesmo negócio.
async function pedidoConfere(db, pedidoId, cliente, negocioId) {
  if (!pedidoId) return false;
  if (!idOk(pedidoId)) throw erro("invalid-argument", "Pedido inválido.");
  const p = await db.doc(`pedidos/${pedidoId}`).get();
  if (!p.exists || p.get("clienteId") !== cliente || p.get("negocioId") !== negocioId) throw erro("failed-precondition", "Este atendimento não é entre vocês.");
  return true;
}

// Média ajustada de um negócio (poucas notas puxam para 3,8): é por ela que o Início acha os mais bem avaliados do Brasil. Só nos neg_*.
export const topoDe = (r) => Math.round(((Number(r?.soma) || 0) + 3 * 3.8) / ((Number(r?.total) || 0) + 3) * 10000) / 10000;
// Os resumos de antes disso: preenche em pedaços, uma vez só (horaCerta). Estado em notas/topo_estado.
export async function rodadaTopo(db, { lote = 300 } = {}) {
  const ref = db.doc("notas/topo_estado"), e = (await ref.get()).data() || {}; if (e.pronto) return { feitos: 0, pronto: true };
  const s = await db.collection("notas").orderBy(FieldPath.documentId()).startAfter(e.cursor || "neg_").endBefore("neg_\uf8ff").limit(lote).get();
  let feitos = 0;
  await Promise.all(s.docs.map((d) => db.runTransaction(async (tx) => { const r = (await tx.get(d.ref)).data(); if (!r?.total || r.topo === topoDe(r)) return; tx.update(d.ref, { topo: topoDe(r) }); feitos++; })));
  const pronto = s.size < lote; await ref.set({ pronto, cursor: s.docs.at(-1)?.id || e.cursor || "" });
  return { feitos, pronto };
}

// ---------- avaliar (negócio ou cliente) ----------
async function avaliar(db, eu, d) {
  const nota = Number(d.nota);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw erro("invalid-argument", "Escolha de 1 a 5 estrelas.");
  const comentario = txt(d.comentario, 500);
  const n = await negocio(db, d.negocioId);
  let id, alvo, chave, cliente;
  if (d.tipo === "negocio") {
    alvo = n.donoId; cliente = eu;
    if (alvo === eu) throw erro("failed-precondition", "Você não pode avaliar o seu próprio negócio.");
    id = `n_${n.id}_${eu}`; chave = `neg_${n.id}`;
    await contaAntiga(db, eu);
    await semBloqueio(db, eu, alvo);
    const f = await falaram(db, eu, alvo);
    if (!f[eu] || !f[alvo]) throw erro("failed-precondition", `Para avaliar, converse com ${txt(n.nome, 80) || "o negócio"} pelo chat do Help Floripa e espere a resposta. Assim só avalia quem foi atendido de verdade.`);
    const legado = await db.collection("avaliacoes").where("autorId", "==", eu).where("negocioId", "==", n.id).limit(5).get();
    if (legado.docs.some((x) => x.id.startsWith("p_") && x.get("tipo") === "negocio")) throw erro("already-exists", "Você já avaliou este negócio.");
  } else if (d.tipo === "cliente") {
    alvo = String(d.alvoId || ""); cliente = alvo;
    if (n.donoId !== eu) throw erro("permission-denied", "Este atendimento não é de um negócio seu, por isso não é possível avaliar o cliente por aqui.");
    if (!idOk(alvo) || alvo === eu) throw erro("invalid-argument", "Você não pode avaliar a si mesmo.");
    id = `c_${n.id}_${alvo}`; chave = `cli_${alvo}`;
    await semBloqueio(db, eu, alvo);
    const f = await falaram(db, eu, alvo);
    if (!f[alvo]) throw erro("failed-precondition", "O cliente ainda não escreveu para você nesta conversa. A avaliação do cliente libera assim que ele mandar uma mensagem.");
    if (!f[eu]) throw erro("failed-precondition", "Mande uma mensagem para o cliente nesta conversa antes de avaliar.");
  } else throw erro("invalid-argument", "Tipo de avaliação inválido.");
  const confirmado = await pedidoConfere(db, d.pedidoId ? String(d.pedidoId) : "", cliente, n.id);
  // Nome e foto de quem avalia = os do perfil público.
  const pp = await db.doc(`perfis_publicos/${eu}`).get();
  const autorNome = txt(pp.get("nome"), 80);
  const fotoP = String(pp.get("fotoPerfil") || "");
  const autorFoto = /^https:/.test(fotoP) && FOTO.test(fotoP) ? fotoP : ""; // só o link: foto inteira aqui pesava em toda lista
  const refA = db.doc(`avaliacoes/${id}`), refN = db.doc(`notas/${chave}`);
  let editada = false;
  await db.runTransaction(async (tx) => {
    const [a, r] = await Promise.all([tx.get(refA), tx.get(refN)]);
    const res = r.exists ? r.data() : null, topo = (soma, total) => (d.tipo === "negocio" ? { topo: topoDe({ soma, total }) } : {});
    if (a.exists) {
      const antes = a.data();
      if (antes.autorId !== eu) throw erro("already-exists", "Você já avaliou.");
      editada = true;
      const mud = { nota, comentario, atualizadoEm: FieldValue.serverTimestamp() };
      if (confirmado && !antes.pedidoId) mud.pedidoId = String(d.pedidoId);
      tx.update(refA, mud);
      if (antes.nota !== nota && res) tx.set(refN, { ...topo((res.soma || 0) - antes.nota + nota, res.total), soma: (res.soma || 0) - antes.nota + nota, [`n${antes.nota}`]: Math.max(0, (res[`n${antes.nota}`] || 0) - 1), [`n${nota}`]: (res[`n${nota}`] || 0) + 1, ultima: id, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true });
      return;
    }
    tx.set(refA, {
      tipo: d.tipo, autorId: eu, autorNome, autorFoto, alvoId: alvo, negocioId: n.id, nota, comentario,
      ...(confirmado ? { pedidoId: String(d.pedidoId) } : {}), chaves: [chave], criadoEm: FieldValue.serverTimestamp()
    });
    if (!res) tx.set(refN, { ...topo(nota, 1), total: 1, soma: nota, n1: 0, n2: 0, n3: 0, n4: 0, n5: 0, [`n${nota}`]: 1, ultima: id, atualizadoEm: FieldValue.serverTimestamp() });
    else tx.set(refN, { ...topo((res.soma || 0) + nota, (res.total || 0) + 1), total: (res.total || 0) + 1, soma: (res.soma || 0) + nota, [`n${nota}`]: (res[`n${nota}`] || 0) + 1, ultima: id, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true });
  });
  if (d.tipo === "negocio") await indexarJa(db, "avaliacoes", id); // também quando a nota sobe e deixa de ser reclamação
  return { ok: true, id, nota, editada, chave };
}

// ---------- resposta pública às avaliações de 1–2 estrelas ----------
async function responderReclamacao(db, eu, d) {
  if (!idOk(d.avalId)) throw erro("invalid-argument", "Avaliação inválida.");
  const texto = txt(d.texto, 1000);
  if (texto.length < 2) throw erro("invalid-argument", "Escreva a resposta.");
  const a = await db.doc(`avaliacoes/${d.avalId}`).get();
  if (!a.exists || a.get("tipo") !== "negocio" || a.get("nota") > 2) throw erro("not-found", "Reclamação não encontrada.");
  if (a.get("alvoId") !== eu) throw erro("permission-denied", "Só o negócio avaliado responde.");
  const ref = db.doc(`reclamacoes/${d.avalId}`);
  await db.runTransaction(async (tx) => {
    const r = await tx.get(ref);
    if (r.exists) tx.update(ref, { texto, editadoEm: FieldValue.serverTimestamp() });
    else tx.set(ref, { texto, autorId: eu, criadoEm: FieldValue.serverTimestamp() });
  });
  await indexarJa(db, "avaliacoes", d.avalId);
  return { ok: true };
}
async function resolverReclamacao(db, eu, d) {
  if (!idOk(d.avalId)) throw erro("invalid-argument", "Avaliação inválida.");
  const [a, r] = await Promise.all([db.doc(`avaliacoes/${d.avalId}`).get(), db.doc(`reclamacoes/${d.avalId}`).get()]);
  if (!a.exists || a.get("autorId") !== eu) throw erro("permission-denied", "Só quem reclamou marca como resolvida.");
  if (!r.exists) throw erro("failed-precondition", "O negócio ainda não respondeu.");
  await r.ref.update({ resolvido: d.resolvido === true, resolvidoEm: FieldValue.serverTimestamp() });
  await indexarJa(db, "avaliacoes", d.avalId);
  return { ok: true };
}

// ---------- reclamações abertas pelo cliente (queixas) ----------
async function queixa(db, eu, d, { tirarFoto } = {}) {
  if (!MOTIVOS.includes(d.motivo)) throw erro("invalid-argument", "Escolha o motivo.");
  const texto = txt(d.texto, 1000);
  if (texto.length < 20) throw erro("invalid-argument", "Conte o que aconteceu (pelo menos 20 letras).");
  const foto = String(d.foto || "");
  if (!fotoOk(foto)) throw erro("invalid-argument", "Foto inválida ou grande demais.");
  const n = await negocio(db, d.negocioId);
  if (!TIPOS.includes(n.tipo)) throw erro("invalid-argument", "Negócio inválido.");
  if (n.donoId === eu) throw erro("failed-precondition", "Você não pode reclamar do seu próprio negócio.");
  await contaAntiga(db, eu);
  await semBloqueio(db, eu, n.donoId);
  if (!(await falaram(db, eu, n.donoId))[eu]) throw erro("failed-precondition", `Para reclamar, mande antes uma mensagem para ${txt(n.nome, 80) || "o negócio"} pelo chat do Help Floripa.`);
  const autorNome = txt((await db.doc(`perfis_publicos/${eu}`).get()).get("nome"), 80);
  const ref = db.doc(`queixas/${n.id}_${eu}`), refCota = db.doc(`cotas/${eu}`);
  let reaberta = false;
  await db.runTransaction(async (tx) => {
    const [q, c] = await Promise.all([tx.get(ref), tx.get(refCota)]);
    const atual = q.exists ? q.data() : null;
    if (atual?.status === "aberta") throw erro("already-exists", "Você já tem uma reclamação aberta para este negócio.");
    const cota = c.exists ? c.data() : null;
    const novaJanela = !cota || Date.now() - ms(cota.inicio) > JANELA_DIAS * 864e5;
    if (!novaJanela && (cota.n || 0) >= LIMITE_COTA) throw erro("resource-exhausted", `Você já abriu ${LIMITE_COTA} reclamações nos últimos ${JANELA_DIAS} dias.`);
    tx.set(refCota, novaJanela ? { inicio: FieldValue.serverTimestamp(), n: 1, ultimaEm: FieldValue.serverTimestamp() } : { inicio: cota.inicio, n: (cota.n || 0) + 1, ultimaEm: FieldValue.serverTimestamp() });
    const base = { motivo: d.motivo, texto, foto, status: "aberta", abertaEm: FieldValue.serverTimestamp(), resposta: null, respondidaEm: null, resolvidaEm: null };
    if (atual) { reaberta = true; tx.update(ref, { ...base, aberturas: (atual.aberturas || 1) + 1 }); }
    else tx.set(ref, { ...base, negocioId: n.id, alvoId: n.donoId, autorId: eu, autorNome, negocioNome: txt(n.nome, 80), tipo: n.tipo, aberturas: 1, criadoEm: FieldValue.serverTimestamp() });
  });
  // A foto vai para o Storage e a reclamação guarda só o link (dentro dela pesava em toda lista). Não subiu = fica como estava.
  if (tirarFoto) await tirarFoto(ref, { autorId: eu, foto }).catch((e) => console.warn("queixa: foto", e?.message || e));
  await indexarJa(db, "queixas", ref.id);
  return { ok: true, id: ref.id, reaberta };
}
async function responderQueixa(db, eu, d) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Reclamação inválida.");
  const texto = txt(d.texto, 1000);
  if (texto.length < 2) throw erro("invalid-argument", "Escreva a resposta.");
  const ref = db.doc(`queixas/${d.id}`);
  await db.runTransaction(async (tx) => {
    const q = await tx.get(ref);
    if (!q.exists) throw erro("not-found", "Reclamação não encontrada.");
    if (q.get("alvoId") !== eu) throw erro("permission-denied", "Só o negócio responde.");
    if (q.get("status") !== "aberta") throw erro("failed-precondition", "Esta reclamação já foi resolvida.");
    tx.update(ref, { resposta: texto, respondidaEm: FieldValue.serverTimestamp() });
  });
  await indexarJa(db, "queixas", d.id);
  return { ok: true };
}
async function resolverQueixa(db, eu, d) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Reclamação inválida.");
  const ref = db.doc(`queixas/${d.id}`);
  await db.runTransaction(async (tx) => {
    const q = await tx.get(ref);
    if (!q.exists) throw erro("not-found", "Reclamação não encontrada.");
    if (q.get("autorId") !== eu) throw erro("permission-denied", "Só quem reclamou marca como resolvida.");
    if (q.get("status") !== "aberta") throw erro("failed-precondition", "Esta reclamação já está resolvida.");
    tx.update(ref, { status: "resolvida", resolvidaEm: FieldValue.serverTimestamp() });
  });
  await indexarJa(db, "queixas", d.id);
  return { ok: true };
}

// ---------- entrada ----------
const ACOES = { avaliar, responderReclamacao, resolverReclamacao, queixa, responderQueixa, resolverQueixa };
export async function acaoAvaliacoes(db, auth, d = {}, op = {}) {
  const fn = ACOES[d?.acao];
  if (!fn) throw erro("invalid-argument", "Ação desconhecida.");
  const eu = await conta(db, auth);
  // queixa já tem o limite dela (cotas).
  const conta1 = { avaliar: "avalia", resolverReclamacao: "avalia", resolverQueixa: "avalia", responderReclamacao: "avalResp", responderQueixa: "avalResp" }[d.acao];
  if (conta1) await contarDia(db, eu, conta1);
  return fn(db, eu, d, op);
}
