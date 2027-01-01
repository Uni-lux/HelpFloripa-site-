// =====================================================
// Planos pelo servidor (09/12/2026): pedidos de assinatura, condição especial/parceria e as ações do painel.
// Antes o aparelho gravava direto em planos_pedidos, planos_negociacoes e planos, e as regras conferiam tudo (muito
// texto nas regras e o valor vinha do navegador). Agora o site chama a função "planos" com uma ação e é AQUI que se
// confere quem pode, o preço (planos-base.js, o mesmo arquivo do site) e as datas; o servidor grava o registro de
// ações (admin_log) e o aviso para a pessoa. As regras dessas 3 coleções ficam só de leitura.
// Ações da pessoa:
//   pedido            assinar (plano + meses, valor da tabela) ou pagar a negociação aprovada ({ negociacao: true });
//                     pedido igual ainda pendente é reaproveitado
//   cancelarPedido    { id }
//   negociacao        condição especial (baixa renda, 50%) ou parceria; um pedido por pessoa
//   cancelarNegociacao
// Ações dos donos do site (admins/{uid}.papel == "dono"):
//   ativar            { id } confirma o Pix e liga o plano (mesma conta do Mercado Pago: bônus, crédito, negociação)
//   recusarPedido     { id, motivo }
//   resolverOcorrencia { id, pagamento, situacao: devolvida|conferida, obs } dinheiro que caiu e não ligou plano
//   encerrar          { uid }
//   ajustar           { uid, ate (ms), tipos|null, semSelo }
//   negConversa       { uid, detalhe }
//   aprovarNeg        { uid, plano, dias | ate, tipos, semSelo, valor, responsavel, resposta }
//   recusarNeg        { uid, resposta } (também cancela a cobrança de uma condição esperando o pagamento)
//   responsavel       { uid, responsavel|null }
// =====================================================
import { contarDia } from "./limite-dia.js";
import { dataPdfPerigoso } from "./exame-arquivo.js";
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { PLANOS, valorPeriodo, nomePlano, precoBaixaRenda, TIPOS_PERFIL, NOMES_PERFIL } from "./planos-base.js";
import { ligarPlanoTx, fimDoPlano, ESPERA_CARTAO_MS } from "./pagamentos.js";

const DIA = 864e5;
const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const ms = (t) => t?.toMillis?.() ?? (typeof t === "number" ? t : 0);
const reais = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (t) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const nMeses = (m) => (m === 1 ? "1 mês" : `${m} meses`);
const duracao = (dias) => (dias % 30 ? `${dias} dias` : nMeses(dias / 30));
const agora = () => Date.now();
export const MESES_OK = [1, 3, 6, 12];
export const MAX_PENDENTES = 5;
const DOCS_RENDA = /^(cadunico|bolsa|bpc|cnis|renda|desemprego|tarifa|mei|isento)$/;
const TIPOS_NEG = { apoio: "Condição especial", parceria: "Parceria ou negociação" };
const ABERTA = ["novo", "em_conversa"];

// ---------- quem pode ----------
async function contaLiberada(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para continuar.");
  const s = await db.doc(`sancoes/${auth.uid}`).get();
  if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > agora())) throw erro("permission-denied", "Sua conta está com uma restrição no momento.");
}
// Donos do site: o papel tem que estar escrito (sem o campo, não é dono).
async function donoDoSite(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  const a = await db.doc(`admins/${auth.uid}`).get();
  if (!a.exists || a.get("papel") !== "dono") throw erro("permission-denied", "Só os donos do site cuidam dos planos.");
  const u = await db.doc(`usuarios/${auth.uid}`).get();
  return { uid: auth.uid, nome: txt(a.get("nome") || u.get("nome") || "", 80) };
}
async function nomeDe(db, uid) {
  const [a, u] = await Promise.all([db.doc(`admins/${uid}`).get(), db.doc(`usuarios/${uid}`).get()]);
  return txt(a.get("nome") || u.get("nome") || "", 80);
}
// Registro de ações e aviso para a pessoa (dentro da transação ou num lote).
function registrar(g, eu, acao, alvo, detalhe, ref = "") {
  g.create(g._db.collection("admin_log").doc(), { acao, alvo, detalhe: txt(detalhe, 1000), ...(ref ? { ref } : {}), por: eu.uid, porNome: eu.nome, em: FieldValue.serverTimestamp() });
}
function avisar(g, eu, uid, titulo, texto, tipo = "info") {
  g.create(g._db.collection("avisos").doc(), { uid, titulo: txt(titulo, 120), texto: String(texto || "").slice(0, 2000), tipo, por: eu.uid, em: FieldValue.serverTimestamp(), lidoEm: null });
}
const comDb = (g, db) => Object.assign(g, { _db: db });

// ---------- conferências sem ler nada (testáveis) ----------
export function tiposOk(l) {
  if (l == null) return null;
  if (!Array.isArray(l) || !l.length || l.some((t) => !TIPOS_PERFIL.includes(t))) throw erro("invalid-argument", "Marque pelo menos um perfil.");
  const u = TIPOS_PERFIL.filter((t) => l.includes(t));
  return u.length === TIPOS_PERFIL.length ? null : u; // todos = sem lista (vale até para os que a pessoa criar depois)
}
// Pedido de condição especial/parceria vindo do aparelho → documento (nome e e-mail vêm da conta, não do aparelho).
export function montarNegociacao(d, uid, conta) {
  const tipo = d?.tipo;
  if (!TIPOS_NEG[tipo]) throw erro("invalid-argument", "Escolha o tipo do pedido.");
  if (!PLANOS[d.plano]) throw erro("invalid-argument", "Escolha o plano.");
  const mensagem = txt(d.mensagem, 1500);
  if (mensagem.length < 20) throw erro("invalid-argument", "Conte um pouco mais (pelo menos 20 letras).");
  const contato = txt(d.contato, 40);
  const doc = { uid, nome: txt(conta.nome, 80), email: txt(conta.email, 120), tipo, plano: d.plano, contato, mensagem, status: "novo", criadoEm: FieldValue.serverTimestamp() };
  if (tipo === "apoio") {
    if (!DOCS_RENDA.test(String(d.comprovanteTipo || ""))) throw erro("invalid-argument", "Escolha o documento que comprova a baixa renda.");
    if (d.declaracao !== true) throw erro("invalid-argument", "Confirme a declaração para enviar.");
    const c = d.comprovante;
    const url = String(c?.url || "");
    const okUrl = url.length <= 750000 && (/^data:(image\/jpeg|application\/pdf);base64,/.test(url)
      || url.startsWith(`https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/negociacoes%2F${uid}%2F`)
      || (process.env.FUNCTIONS_EMULATOR === "true" && /^http:\/\/127\.0\.0\.1:9199\//.test(url) && url.includes(`/o/negociacoes%2F${uid}%2F`)));
    if (!c || !["imagem", "arquivo"].includes(c.tipo) || !okUrl) throw erro("invalid-argument", "Anexe a foto ou o PDF do documento que comprova a renda.");
    const meses = Number(d.mesesPedidos);
    const perigo = dataPdfPerigoso(url); if (perigo) throw erro("invalid-argument", perigo);
    Object.assign(doc, { valorProposto: precoBaixaRenda(d.plano), comprovanteTipo: d.comprovanteTipo, declaracao: true,
      comprovante: { tipo: c.tipo, url, nome: txt(c.nome, 120) }, ...(Number.isInteger(meses) && meses >= 1 && meses <= 12 ? { mesesPedidos: meses } : {}) });
  } else {
    const v = Math.round((Number(d.valorProposto) || 0) * 100) / 100;
    if (!(v >= 0 && v <= 1000)) throw erro("invalid-argument", "Confira o valor.");
    doc.valorProposto = v;
  }
  const perfis = Number(d.perfisPedidos);
  if (Number.isInteger(perfis) && perfis >= 1 && perfis <= 5) doc.perfisPedidos = perfis;
  return doc;
}
const novoTxid = (uid) => ("HF" + uid.slice(0, 6) + agora().toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 25);
const semData = (o) => { const x = { ...o }; delete x.criadoEm; return x; };

// ---------- ações da pessoa ----------
async function pedido(db, auth, d) {
  await contaLiberada(db, auth);
  const uid = auth.uid;
  const u = await db.doc(`usuarios/${uid}`).get();
  const conta = { nome: txt(u.get("nome"), 80), email: txt(auth.token.email || u.get("email"), 120) };
  let base;
  if (d.negociacao === true) {
    const n = (await db.doc(`planos_negociacoes/${uid}`).get()).data();
    if (n?.status !== "aguardando_pagamento" || !PLANOS[n.planoConcedido] || !(Number(n.valorAcordado) > 0)) throw erro("failed-precondition", "Não há condição aprovada esperando o pagamento. Fale com a equipe pelo Suporte.");
    base = { plano: n.planoConcedido, meses: Number(n.meses) || 1, valor: Math.round(Number(n.valorAcordado) * 100) / 100, negociacaoId: uid };
  } else {
    if (!PLANOS[d.plano] || !MESES_OK.includes(Number(d.meses))) throw erro("invalid-argument", "Escolha o plano e o período.");
    base = { plano: d.plano, meses: Number(d.meses), valor: valorPeriodo(d.plano, Number(d.meses)) };
  }
  await contarDia(db, uid, "planoPed");
  // Tudo numa transação: dois toques (ou duas abas) ao mesmo tempo não criam dois pedidos iguais.
  return db.runTransaction(async (tx) => {
    const pend = (await tx.get(db.collection("planos_pedidos").where("uid", "==", uid).where("status", "==", "pendente"))).docs;
    const igual = pend.find((s) => { const p = s.data(); return p.plano === base.plano && p.meses === base.meses && Math.abs(Number(p.valor) - base.valor) < 0.009 && (p.negociacaoId || "") === (base.negociacaoId || ""); });
    if (igual) return { id: igual.id, pedido: semData(igual.data()) };
    if (pend.length >= MAX_PENDENTES) throw erro("resource-exhausted", "Você já tem pedidos esperando o pagamento. Cancele um deles antes de fazer outro.");
    const doc = { uid, ...conta, ...base, txid: novoTxid(uid), status: "pendente", criadoEm: FieldValue.serverTimestamp() };
    const ref = db.collection("planos_pedidos").doc();
    tx.create(ref, doc);
    return { id: ref.id, pedido: semData(doc) };
  });
}
async function cancelarPedido(db, auth, d, { cancelarPix }) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (!idOk(d.id)) throw erro("invalid-argument", "Pedido inválido.");
  const ref = db.doc(`planos_pedidos/${d.id}`);
  const pedidoAntes = await db.runTransaction(async (tx) => {
    const p = (await tx.get(ref)).data();
    if (!p || p.uid !== auth.uid) throw erro("not-found", "Pedido não encontrado.");
    if (p.status !== "pendente") throw erro("failed-precondition", p.status === "pago" ? "Este pedido já foi pago." : "Este pedido já foi encerrado.");
    if (p.mpCartao?.status === "enviando" && agora() - p.mpCartao.em < ESPERA_CARTAO_MS) throw erro("failed-precondition", "O pagamento com cartão está sendo processado. Espere um minuto.");
    tx.update(ref, { status: "cancelado", canceladoEm: FieldValue.serverTimestamp() });
    return p;
  });
  await cancelarPix(pedidoAntes); // o QR Code não fica valendo depois do cancelamento
  return { ok: true };
}
async function negociacao(db, auth, d) {
  await contaLiberada(db, auth);
  const uid = auth.uid, ref = db.doc(`planos_negociacoes/${uid}`);
  const u = await db.doc(`usuarios/${uid}`).get();
  const doc = montarNegociacao(d, uid, { nome: u.get("nome"), email: auth.token.email || u.get("email") });
  await db.runTransaction(async (tx) => {
    const atual = (await tx.get(ref)).data();
    if (atual && !["aprovado", "recusado", "cancelado"].includes(atual.status)) throw erro("failed-precondition", "Você já tem um pedido com a equipe. Espere a resposta ou cancele antes de pedir de novo.");
    tx.set(ref, doc);
  });
  return { ok: true, negociacao: semData(doc) };
}
async function cancelarNegociacao(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  const ref = db.doc(`planos_negociacoes/${auth.uid}`);
  await db.runTransaction(async (tx) => {
    const n = (await tx.get(ref)).data();
    if (!n || ![...ABERTA, "aguardando_pagamento"].includes(n.status)) throw erro("failed-precondition", "Não há pedido aberto para cancelar.");
    tx.update(ref, { status: "cancelado", comprovante: FieldValue.delete(), canceladoEm: FieldValue.serverTimestamp() });
  });
  return { ok: true };
}

// ---------- ações dos donos ----------
async function ativar(db, eu, d, { cancelarPix }) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Pedido inválido.");
  const ref = db.doc(`planos_pedidos/${d.id}`);
  let ped = null;
  const resp = await db.runTransaction(async (tx) => {
    const p = ped = (await tx.get(ref)).data();
    if (!p) throw erro("not-found", "Pedido não encontrado.");
    if (p.status !== "pendente") throw erro("failed-precondition", "Este pedido já foi decidido.");
    if (!PLANOS[p.plano]) throw erro("failed-precondition", "Pedido com plano inválido.");
    const r = await ligarPlanoTx(db, tx, ref, d.id, p, { quem: eu.uid, porNome: eu.nome, comoPagou: `o seu Pix de ${reais(p.valor)}`, detalheLog: "Pix confirmado no painel" });
    if (r.erro) throw erro("failed-precondition", "A negociação deste pedido não espera mais este pagamento (valor, plano ou situação mudou). Recuse o pedido ou confira a negociação.");
    return { ok: true, ate: r.ate, bonus: r.bonus };
  });
  await cancelarPix(ped);
  return resp;
}
async function recusarPedido(db, eu, d, { cancelarPix }) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Pedido inválido.");
  const motivo = txt(d.motivo, 300);
  if (!motivo) throw erro("invalid-argument", "Escreva o motivo.");
  const ref = db.doc(`planos_pedidos/${d.id}`);
  const ped = await db.runTransaction(async (tx) => {
    const p = (await tx.get(ref)).data();
    if (!p) throw erro("not-found", "Pedido não encontrado.");
    if (p.status !== "pendente") throw erro("failed-precondition", "Este pedido já foi decidido.");
    tx.update(ref, { status: "recusado", motivo, decididoPor: eu.uid, decididoEm: FieldValue.serverTimestamp() });
    const g = comDb(tx, db);
    registrar(g, eu, "plano_recusar", p.uid, motivo, "planos_pedidos:" + d.id);
    avisar(g, eu, p.uid, `Pedido do plano ${nomePlano(p.plano)} não confirmado`, `Não conseguimos confirmar o pagamento do pedido #${d.id.slice(-6).toUpperCase()}. Motivo: ${motivo}. Se você já pagou, envie o comprovante pelo Suporte.`, "alerta");
    return p;
  });
  await cancelarPix(ped);
  return { ok: true };
}
// Dinheiro que entrou e não ligou plano (pagamentos.js, anotarOcorrencia): os donos devolvem no Mercado Pago e marcam aqui.
async function resolverOcorrencia(db, eu, d) {
  if (!idOk(d.id) || !/^[0-9A-Za-z]{1,40}$/.test(String(d.pagamento || ""))) throw erro("invalid-argument", "Ocorrência inválida.");
  if (!["devolvida", "conferida"].includes(d.situacao)) throw erro("invalid-argument", "Escolha como foi resolvido.");
  const obs = txt(d.obs, 300);
  if (d.situacao === "conferida" && obs.length < 5) throw erro("invalid-argument", "Escreva o que foi feito.");
  const ref = db.doc(`planos_pedidos/${d.id}`), k = `ocorrencias.${d.pagamento}`;
  await db.runTransaction(async (tx) => {
    const p = (await tx.get(ref)).data(), o = p?.ocorrencias?.[d.pagamento];
    if (!o) throw erro("not-found", "Ocorrência não encontrada.");
    if (o.situacao !== "aberta") throw erro("failed-precondition", "Esta ocorrência já foi resolvida.");
    tx.update(ref, { [`${k}.situacao`]: d.situacao, [`${k}.obs`]: obs, [`${k}.resolvidaPor`]: eu.uid, [`${k}.resolvidaEm`]: FieldValue.serverTimestamp() });
    const g = comDb(tx, db);
    registrar(g, eu, "pagamento_resolvido", p.uid, `Pagamento ${d.pagamento} · ${reais(o.valor)} · ${d.situacao}${obs ? " · " + obs : ""}`, "planos_pedidos:" + d.id);
    if (d.situacao === "devolvida") avisar(g, eu, p.uid, "Seu pagamento foi devolvido", `Devolvemos ${reais(o.valor)} do pedido #${d.id.slice(-6).toUpperCase()}.${obs ? " " + obs : ""} No Pix o valor costuma voltar no mesmo dia; no cartão, pode levar até 2 faturas.`);
  });
  return { ok: true };
}
async function encerrar(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  const ref = db.doc(`planos/${d.uid}`);
  await db.runTransaction(async (tx) => {
    const p = (await tx.get(ref)).data();
    if (!p || p.plano === "gratis") throw erro("failed-precondition", "Esta conta não tem plano ativo.");
    // Guarda de onde o plano veio: sem isso o site oferecia de novo o bônus da primeira assinatura.
    const origem = {}; ["pedidoId", "negociacaoId"].forEach((k) => { if (p[k]) origem[k] = p[k]; });
    tx.set(ref, { plano: "gratis", ate: Timestamp.fromMillis(agora()), ...origem, ativadoEm: FieldValue.serverTimestamp(), ativadoPor: eu.uid });
    registrar(comDb(tx, db), eu, "plano_encerrar", d.uid, `${nomePlano(p.plano)} encerrado pela equipe`);
  });
  return { ok: true };
}
async function ajustar(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  const tipos = tiposOk(d.tipos), semSelo = d.semSelo === true;
  const ref = db.doc(`planos/${d.uid}`);
  return db.runTransaction(async (tx) => {
    const p = (await tx.get(ref)).data();
    if (!p || !PLANOS[p.plano]) throw erro("failed-precondition", "Esta conta não tem plano para ajustar.");
    const fimAtual = ms(p.ate), ate = Number(d.ate);
    if (!(ate === fimAtual || (ate > agora() + 3600e3 && ate <= agora() + 730 * DIA))) throw erro("invalid-argument", "Escolha uma data entre amanhã e daqui a 2 anos.");
    const novo = { plano: p.plano, ate: Timestamp.fromMillis(ate), ativadoEm: FieldValue.serverTimestamp(), ativadoPor: eu.uid };
    ["pedidoId", "negociacaoId", "meses", "teste", "dias"].forEach((k) => { if (p[k] != null) novo[k] = p[k]; });
    if (tipos) novo.tipos = tipos;
    if (semSelo) novo.semSelo = true;
    tx.set(ref, novo);
    const antes = Array.isArray(p.tipos) && p.tipos.length ? p.tipos : null;
    const mudouPrazo = ate !== fimAtual, mudouPerfis = String(tipos) !== String(antes);
    const txtPerfis = tipos ? tipos.map((t) => NOMES_PERFIL[t]).join(", ") : "todos os perfis";
    const g = comDb(tx, db);
    registrar(g, eu, "plano_ajustar", d.uid, `${nomePlano(p.plano)} · até ${dataBR(ate)} · ${txtPerfis}${semSelo ? " · sem selo" : ""}`);
    if (mudouPrazo || mudouPerfis) avisar(g, eu, d.uid, `Seu plano ${nomePlano(p.plano)} foi ajustado`, `O plano ${nomePlano(p.plano)} agora vale até ${dataBR(ate)} para ${tipos ? `estes perfis: ${txtPerfis}` : "todos os seus negócios"}.`);
    return { ok: true };
  });
}
async function negConversa(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  const ref = db.doc(`planos_negociacoes/${d.uid}`);
  await db.runTransaction(async (tx) => {
    const n = (await tx.get(ref)).data();
    if (!n) throw erro("not-found", "Pedido não encontrado.");
    if (n.status !== "novo") return; // já em conversa (ou decidido): nada a fazer
    tx.update(ref, { status: "em_conversa", decididoPor: eu.uid, decididoEm: FieldValue.serverTimestamp() });
    registrar(comDb(tx, db), eu, "negociacao_conversa", d.uid, txt(d.detalhe, 200) || "Em conversa", "planos_negociacoes:" + d.uid);
  });
  return { ok: true };
}
async function responsavelDe(db, uid) {
  if (uid == null || uid === "") return null;
  if (!idOk(uid)) throw erro("invalid-argument", "Responsável inválido.");
  const a = await db.doc(`admins/${uid}`).get();
  if (!a.exists || a.get("papel") !== "dono") throw erro("invalid-argument", "Só os donos do site podem cuidar dos planos.");
  return { uid, nome: await nomeDe(db, uid) };
}
async function responsavel(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  const r = await responsavelDe(db, d.responsavel);
  const ref = db.doc(`planos_negociacoes/${d.uid}`);
  await db.runTransaction(async (tx) => {
    const n = (await tx.get(ref)).data();
    if (!n || !ABERTA.includes(n.status)) throw erro("failed-precondition", "Este pedido já foi decidido.");
    tx.update(ref, { responsavel: r?.uid || null, responsavelNome: r?.nome || null, assumidoEm: FieldValue.serverTimestamp() });
    registrar(comDb(tx, db), eu, r ? (r.uid === eu.uid ? "assumiu" : "passou") : "liberou", `planos_negociacoes:${d.uid}`, r?.nome || "");
  });
  return { ok: true, responsavelNome: r?.nome || null };
}
async function aprovarNeg(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  if (!PLANOS[d.plano]) throw erro("invalid-argument", "Escolha o plano.");
  const valor = Math.round((Number(d.valor) || 0) * 100) / 100;
  if (!(valor >= 0 && valor <= 5000)) throw erro("invalid-argument", "Confira o valor (de 0 a R$ 5.000).");
  const tipos = tiposOk(d.tipos), semSelo = d.semSelo === true, resposta = txt(d.resposta, 600);
  const resp = (await responsavelDe(db, d.responsavel)) || { uid: eu.uid, nome: eu.nome };
  const refNeg = db.doc(`planos_negociacoes/${d.uid}`), refPlano = db.doc(`planos/${d.uid}`);
  return db.runTransaction(async (tx) => {
    const [sn, sp] = await Promise.all([tx.get(refNeg), tx.get(refPlano)]);
    const n = sn.data();
    if (!n) throw erro("not-found", "Pedido não encontrado.");
    if (!ABERTA.includes(n.status)) throw erro("failed-precondition", "Este pedido já foi decidido.");
    const atual = sp.exists ? sp.data() : null;
    let ate;
    if (d.ate != null) {
      ate = Number(d.ate);
      if (!(ate > agora() + 3600e3 && ate <= agora() + 730 * DIA)) throw erro("invalid-argument", "Escolha uma data entre amanhã e daqui a 2 anos.");
    } else {
      const dias = Number(d.dias);
      if (!(Number.isInteger(dias) && dias >= 1 && dias <= 730)) throw erro("invalid-argument", "Escolha por quanto tempo.");
      ate = fimDoPlano(atual, d.plano, 0, dias);
    }
    const dias = Math.max(1, Math.min(800, Math.ceil((ate - agora()) / DIA)));
    const meses = Math.max(1, Math.min(24, Math.round(dias / 30) || 1));
    const cobrar = valor > 0;
    tx.update(refNeg, { status: cobrar ? "aguardando_pagamento" : "aprovado", planoConcedido: d.plano, meses, valorAcordado: valor, resposta, dias,
      tipos: tipos || FieldValue.delete(), semSelo, responsavel: resp.uid, responsavelNome: resp.nome, comprovante: FieldValue.delete(),
      decididoPor: eu.uid, decididoEm: FieldValue.serverTimestamp() });
    if (!cobrar) tx.set(refPlano, { plano: d.plano, ate: Timestamp.fromMillis(ate), meses, negociacaoId: d.uid, dias, ...(tipos ? { tipos } : {}), ...(semSelo ? { semSelo: true } : {}), ativadoEm: FieldValue.serverTimestamp(), ativadoPor: eu.uid });
    const txtPerfis = tipos ? tipos.map((t) => NOMES_PERFIL[t]).join(", ") : "todos os perfis";
    const g = comDb(tx, db), P = nomePlano(d.plano);
    registrar(g, eu, "negociacao_aprovar", d.uid, `${TIPOS_NEG[n.tipo] || "Pedido"} · ${P} · ${dias} dias · ${valor ? reais(valor) : "sem custo"} · ${cobrar ? "esperando o pagamento" : "até " + dataBR(ate)} · ${txtPerfis}${semSelo ? " · sem selo" : ""} · responsável ${resp.nome}`, "planos_negociacoes:" + d.uid);
    if (cobrar) avisar(g, eu, d.uid, `Pedido aprovado: pague ${reais(valor)} para ativar o ${P}`, `${resposta ? resposta + "\n\n" : ""}Condição aprovada: plano ${P} por ${duracao(dias)}, ${reais(valor)} no total, para ${tipos ? `estes perfis: ${txtPerfis}` : "todos os seus negócios"}.\n\nPara pagar: abra Meus negócios e toque em "Condição aprovada" (ou Planos). O Pix sai com o valor certo. O plano liga quando o pagamento for confirmado, e o tempo começa a contar a partir daí.`);
    else avisar(g, eu, d.uid, `Seu pedido foi aprovado: plano ${P}`, `${resposta ? resposta + "\n\n" : ""}O plano ${P} vale até ${dataBR(ate)} para ${tipos ? `estes perfis: ${txtPerfis}` : "todos os seus negócios"}.`);
    return { ok: true, cobrar, ate, dias, meses, responsavelNome: resp.nome };
  });
}
async function recusarNeg(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  const resposta = txt(d.resposta, 600);
  if (!resposta) throw erro("invalid-argument", "Escreva a resposta.");
  const ref = db.doc(`planos_negociacoes/${d.uid}`);
  await db.runTransaction(async (tx) => {
    const n = (await tx.get(ref)).data();
    if (!n) throw erro("not-found", "Pedido não encontrado.");
    const cobranca = n.status === "aguardando_pagamento";
    if (!cobranca && !ABERTA.includes(n.status)) throw erro("failed-precondition", "Este pedido já foi decidido.");
    tx.update(ref, { status: "recusado", resposta, comprovante: FieldValue.delete(), decididoPor: eu.uid, decididoEm: FieldValue.serverTimestamp() });
    const g = comDb(tx, db);
    registrar(g, eu, "negociacao_recusar", d.uid, cobranca ? `Cobrança cancelada: ${resposta}` : resposta, "planos_negociacoes:" + d.uid);
    avisar(g, eu, d.uid, cobranca ? "Sua condição especial foi cancelada" : n.tipo === "parceria" ? "Sobre a sua proposta de negociação" : "Sobre o seu pedido de condição especial", resposta);
  });
  return { ok: true };
}

// ---------- entrada ----------
const DA_PESSOA = { pedido, cancelarPedido, negociacao, cancelarNegociacao };
const DOS_DONOS = { ativar, recusarPedido, resolverOcorrencia, encerrar, ajustar, negConversa, aprovarNeg, recusarNeg, responsavel };
export async function acaoPlanos(db, auth, d = {}, { cancelarPix = async () => false } = {}) {
  const acao = d?.acao;
  if (DA_PESSOA[acao]) return DA_PESSOA[acao](db, auth, d, { cancelarPix });
  if (DOS_DONOS[acao]) { const eu = await donoDoSite(db, auth); return DOS_DONOS[acao](db, eu, d, { cancelarPix }); }
  throw erro("invalid-argument", "Ação desconhecida.");
}
