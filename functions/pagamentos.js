// =====================================================
// Pagamento automático dos planos pelo Mercado Pago (Pix com QR Code e cartão de crédito/débito).
// - O preço sai do planos-base.js (o mesmo arquivo do site, copiado aqui na hora de publicar): o servidor NUNCA usa o
//   valor que vem do navegador.
// - Todo pagamento leva external_reference = id do pedido (planos_pedidos/{id}).
// - O plano só liga quando a API do Mercado Pago (consultada com o Access Token) diz "approved" e o valor confere.
//   O aviso (webhook) só serve para avisar que algo mudou: o servidor sempre confere o pagamento na API.
// - A ativação faz o mesmo que o botão "Confirmar pagamento e ativar" do painel: pedido pago, planos/{uid} com a data
//   final (soma ao plano atual ou converte os dias de outro plano), +30 dias na primeira assinatura, aviso e registro.
// =====================================================
import crypto from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { PLANOS, valorPeriodo, nivelPlano, creditoDias, DIAS_BONUS, nomePlano } from "./planos-base.js";

const DIA = 864e5;
const EM_ANALISE = ["in_process", "pending", "authorized"];
const ms = (t) => t?.toMillis?.() ?? (t?.seconds ? t.seconds * 1000 : typeof t === "number" ? t : 0);
const reais = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const nMeses = (m) => (m === 1 ? "1 mês" : `${m} meses`);
const dataBR = (t) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
export const QUEM = "mercadopago";
export const NOME_QUEM = "Mercado Pago (automático)";

// ---------- API do Mercado Pago ----------
export function criarApi({ token, base = "https://api.mercadopago.com", buscar = fetch }) {
  return async function api(caminho, { metodo = "GET", corpo, chave } = {}) {
    const r = await buscar(base + caminho, {
      method: metodo,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(chave ? { "X-Idempotency-Key": chave } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined
    });
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(dados?.message || `Mercado Pago respondeu ${r.status}`); e.status = r.status; e.mp = dados; throw e; }
    return dados;
  };
}

// ---------- pedido válido para pagar ----------
// Pedido normal: preço da tabela (planos-base.js). Pedido de negociação aprovada (negociacaoId): o valor combinado pelo dono
// do site; as regras do Firestore só deixam criar com o valor igual ao da negociação, e a confirmação confere de novo.
export const valorDoPedido = (p) => (p?.negociacaoId ? Math.round(Number(p.valor) * 100) / 100 : valorPeriodo(p.plano, p.meses));
export function conferirPedido(p, uid) {
  if (!p) return "Pedido não encontrado.";
  if (p.uid !== uid) return "Este pedido é de outra conta.";
  if (!PLANOS[p.plano]) return "Pedido com plano ou período inválido.";
  if (p.negociacaoId ? !(Number.isInteger(p.meses) && p.meses >= 1 && p.meses <= 24 && valorDoPedido(p) > 0 && valorDoPedido(p) <= 5000) : ![1, 3, 6, 12].includes(p.meses)) return "Pedido com plano ou período inválido.";
  if (p.status !== "pendente") return p.status === "pago" ? "" : "Este pedido foi cancelado. Escolha o plano de novo.";
  return "";
}
const descricao = (p) => `Help Floripa - Plano ${nomePlano(p.plano)} (${p.negociacaoId ? "condição combinada" : nMeses(p.meses)})`;
const extras = (pedidoId, p, notificacao) => ({
  external_reference: pedidoId,
  metadata: { pedido_id: pedidoId, uid: p.uid, plano: p.plano, meses: p.meses },
  ...(notificacao ? { notification_url: notificacao } : {})
});

// Pix: QR Code e "copia e cola" do próprio Mercado Pago (vale 24 h). Reaproveita o do pedido se ainda vale por 10 min.
export function corpoPix(pedidoId, p, email, notificacao, agora = Date.now()) {
  return {
    transaction_amount: valorDoPedido(p),
    description: descricao(p),
    payment_method_id: "pix",
    payer: { email },
    date_of_expiration: new Date(agora + DIA).toISOString().replace("Z", "-00:00"),
    ...extras(pedidoId, p, notificacao)
  };
}
// Cartão: os dados vêm do formulário do Mercado Pago (Card Payment Brick), que troca o número do cartão por um token.
// O site nunca vê o número do cartão. À vista (1 parcela).
export function corpoCartao(pedidoId, p, f, email, notificacao) {
  const txt = (v, n) => (typeof v === "string" && v.length > 0 && v.length <= n ? v : "");
  const token = txt(f?.token, 200), meio = txt(f?.payment_method_id, 40);
  if (!token || !meio) return null;
  const id = f?.payer?.identification;
  return {
    transaction_amount: valorDoPedido(p),
    token,
    description: descricao(p),
    installments: 1,
    payment_method_id: meio,
    ...(f.issuer_id ? { issuer_id: String(f.issuer_id).slice(0, 20) } : {}),
    payer: { email: txt(f?.payer?.email, 120) || email, ...(id?.type && id?.number ? { identification: { type: String(id.type).slice(0, 10), number: String(id.number).replace(/\D/g, "").slice(0, 20) } } : {}) },
    statement_descriptor: "HELPFLORIPA",
    ...extras(pedidoId, p, notificacao)
  };
}

// Motivo de recusa do cartão em português (status_detail do Mercado Pago).
const RECUSAS = {
  cc_rejected_insufficient_amount: "Saldo ou limite insuficiente.",
  cc_rejected_bad_filled_security_code: "Código de segurança (CVV) incorreto.",
  cc_rejected_bad_filled_date: "Data de validade incorreta.",
  cc_rejected_bad_filled_card_number: "Número do cartão incorreto.",
  cc_rejected_bad_filled_other: "Confira os dados do cartão.",
  cc_rejected_call_for_authorize: "O banco pediu autorização: ligue para o seu banco e tente de novo.",
  cc_rejected_card_disabled: "Cartão bloqueado ou não ativado. Fale com o seu banco.",
  cc_rejected_duplicated_payment: "Você já fez um pagamento igual agora há pouco.",
  cc_rejected_high_risk: "O pagamento foi recusado pela análise de segurança. Tente o Pix ou outro cartão.",
  cc_rejected_max_attempts: "Muitas tentativas. Tente outro cartão ou o Pix.",
  cc_rejected_blacklist: "Não foi possível pagar com este cartão. Tente o Pix.",
  cc_rejected_other_reason: "O banco recusou o pagamento. Tente outro cartão ou o Pix."
};
export const textoRecusa = (det) => RECUSAS[det] || "O pagamento não foi aprovado. Confira os dados ou tente o Pix.";

// ---------- assinatura do aviso (webhook) ----------
// x-signature: "ts=...,v1=..."; conteúdo assinado: "id:{data.id};request-id:{x-request-id};ts:{ts};" (HMAC-SHA256).
// Sem segredo de verdade (vazio, curto ou o "pendente" posto só para o deploy passar) NENHUM aviso é aceito.
export const segredoServe = (s) => typeof s === "string" && s.trim().length >= 16;
export function assinaturaOk({ assinatura, requestId, dataId, segredo }) {
  if (!segredoServe(segredo)) return false;
  const partes = Object.fromEntries(String(assinatura || "").split(",").map((x) => x.trim().split("=")).filter((x) => x.length === 2));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(String(dataId)) ? String(dataId).toLowerCase() : String(dataId);
  const manifesto = `${dataId ? `id:${id};` : ""}${requestId ? `request-id:${requestId};` : ""}ts:${partes.ts};`;
  const certo = crypto.createHmac("sha256", segredo).update(manifesto).digest("hex");
  const a = Buffer.from(certo), b = Buffer.from(String(partes.v1));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- data final do plano (igual ao painel) ----------
export function fimDoPlano(atual, plano, meses, bonus, agora = Date.now()) {
  const mesmo = nivelPlano(atual) && atual.plano === plano;
  const base = mesmo ? Math.max(agora, ms(atual.ate)) : agora + creditoDias(atual, plano) * DIA;
  return base + (meses * 30 + bonus) * DIA;
}

// ---------- dinheiro que entrou e não liga plano (ocorrência) ----------
// planos_pedidos/{id}.ocorrencias.{id do pagamento} = { motivo, valor, moeda, meio, em, situacao: "aberta" | "devolvida" }.
// Aparece no painel (Planos → A resolver) para os donos devolverem no Mercado Pago. Motivos:
//   encerrado (pedido cancelado/recusado antes de o pagamento cair), duplicado (o pedido já estava pago),
//   manual (o pedido foi confirmado à mão no painel: conferir se é o mesmo pagamento),
//   valor (diferente do esperado), negociacao (a condição mudou) e estorno (o pagamento que ligou o plano foi devolvido
//   ou contestado no banco: o plano continua, os donos decidem).
const DEVOLVIDO = ["refunded", "charged_back"];
function anotarOcorrencia(db, tx, refPed, p, pg, motivo, situacao) {
  const id = String(pg.id), antes = p.ocorrencias?.[id];
  if (antes) { // aviso repetido: não anota nem avisa de novo
    if (situacao) tx.update(refPed, { mp: situacao });
    return;
  }
  const valor = Number(pg.transaction_amount) || 0;
  tx.update(refPed, {
    ...(situacao ? { mp: situacao } : {}),
    [`ocorrencias.${id}`]: { motivo, valor, moeda: String(pg.currency_id || ""), meio: String(pg.payment_method_id || ""), em: FieldValue.serverTimestamp(), situacao: "aberta" }
  });
  const curto = refPed.id.slice(-6).toUpperCase();
  tx.create(db.collection("admin_log").doc(), {
    acao: "pagamento_ocorrencia", alvo: p.uid, ref: "planos_pedidos:" + refPed.id, por: QUEM, porNome: NOME_QUEM, em: FieldValue.serverTimestamp(),
    detalhe: `Pagamento ${id} · ${reais(valor)} · ${motivo} · pedido #${curto}`
  });
  if (motivo !== "estorno" && motivo !== "manual") tx.create(db.collection("avisos").doc(), {
    uid: p.uid, tipo: "alerta", por: QUEM, em: FieldValue.serverTimestamp(), lidoEm: null,
    titulo: "Recebemos um pagamento que precisa de conferência",
    texto: `Um pagamento de ${reais(valor)} caiu no pedido #${curto}, mas ${motivo === "encerrado" ? "esse pedido já estava encerrado" : motivo === "duplicado" ? "esse pedido já tinha sido pago" : "o valor ou a condição não confere com o pedido"}. Por isso ele não ligou plano nenhum. A equipe vai conferir e resolver com você (devolução ou acerto). Se quiser, fale com a gente pelo Suporte.`
  });
}

// ---------- confirmar um pagamento consultado na API ----------
// Só liga o plano de um pedido que ainda está PENDENTE. Devolve "ativado", "ja-pago", "sem-pedido", "valor-diferente",
// "pedido-encerrado", "pago-em-dobro", "estornado", "devolvido", "negociacao-mudou" ou o status do Mercado Pago (pending...).
export async function confirmarPagamento(db, pg) {
  const pedidoId = String(pg?.external_reference || "");
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(pedidoId)) return "sem-pedido";
  const refPed = db.collection("planos_pedidos").doc(pedidoId);
  return db.runTransaction(async (tx) => {
    const sp = await tx.get(refPed);
    if (!sp.exists) return "sem-pedido";
    const p = sp.data();
    const idPg = String(pg.id), naMao = p.status === "pago" && p.decididoPor !== QUEM, doPlano = !naMao && p.mp?.id === idPg;
    if (DEVOLVIDO.includes(pg.status) && p.ocorrencias?.[idPg]?.situacao === "aberta" && p.ocorrencias[idPg].motivo !== "estorno") {
      // A devolução foi feita no Mercado Pago: a ocorrência se resolve sozinha.
      tx.update(refPed, { [`ocorrencias.${idPg}.situacao`]: "devolvida", [`ocorrencias.${idPg}.resolvidaEm`]: FieldValue.serverTimestamp(), [`ocorrencias.${idPg}.resolvidaPor`]: QUEM });
      return "devolvido";
    }
    if (p.status === "pago") {
      if (doPlano) {
        if (!DEVOLVIDO.includes(pg.status)) return "ja-pago";
        anotarOcorrencia(db, tx, refPed, p, pg, "estorno");
        return "estornado";
      }
      if (pg.status !== "approved") return "ja-pago";
      // Confirmado à mão no painel: pode ser este mesmo pagamento (aviso atrasado) ou um segundo; os donos conferem.
      anotarOcorrencia(db, tx, refPed, p, pg, naMao ? "manual" : "duplicado");
      return "pago-em-dobro";
    }
    const situacao = { id: String(pg.id), status: String(pg.status || ""), detalhe: String(pg.status_detail || ""), meio: String(pg.payment_method_id || ""), em: FieldValue.serverTimestamp() };
    // Cartão que estava em análise e foi decidido: libera o pedido para outra tentativa.
    const soltar = p.mpCartao?.id === idPg && !EM_ANALISE.includes(pg.status) ? { mpCartao: FieldValue.delete() } : {};
    if (pg.status !== "approved") { tx.update(refPed, { mp: situacao, ...soltar }); return String(pg.status || "desconhecido"); }
    // Cancelado ou recusado antes de o dinheiro cair: nunca liga o plano, vira ocorrência para os donos devolverem.
    if (p.status !== "pendente") { anotarOcorrencia(db, tx, refPed, p, pg, "encerrado", situacao); return "pedido-encerrado"; }
    const esperado = valorDoPedido(p);
    if (pg.currency_id !== "BRL" || Math.abs(Number(pg.transaction_amount) - esperado) > 0.009) {
      anotarOcorrencia(db, tx, refPed, p, pg, "valor", { ...situacao, alerta: `Valor pago ${pg.transaction_amount} ${pg.currency_id}, esperado ${esperado}` });
      return "valor-diferente";
    }
    const pix = pg.payment_method_id === "pix";
    const r = await ligarPlanoTx(db, tx, refPed, pedidoId, p, {
      quem: QUEM, porNome: NOME_QUEM, pedidoExtra: { mp: situacao, ...soltar, metodo: pix ? "pix" : "cartao" },
      comoPagou: `seu pagamento de ${reais(esperado)} (${pix ? "Pix" : "cartão"})`,
      detalheLog: `${pix ? "Pix" : "cartão"} automático (Mercado Pago ${pg.id})`
    });
    if (r.erro === "negociacao-mudou") {
      anotarOcorrencia(db, tx, refPed, p, pg, "negociacao", { ...situacao, alerta: "Pago, mas a negociação não espera mais este pagamento: confira no painel." });
      return "negociacao-mudou";
    }
    return "ativado";
  });
}

// ---------- ligar o plano de um pedido pago (dentro de uma transação) ----------
// Usado pelo Mercado Pago (automático) e pelo painel ("Confirmar pagamento e ativar", função planos). Lê tudo antes de
// gravar (regra das transações). Pedido normal: +30 dias na primeira assinatura. Pedido de negociação: confere que ela
// ainda espera este pagamento e liga o plano com o que foi combinado (dias, perfis, selo), sem bônus.
// Devolve { erro: "negociacao-mudou" } ou { ate, bonus, neg }.
export async function ligarPlanoTx(db, tx, refPed, pedidoId, p, { quem, porNome, pedidoExtra = {}, comoPagou, detalheLog }) {
  const uid = p.uid, k = p.plano, esperado = valorDoPedido(p);
  const refPlano = db.collection("planos").doc(uid);
  const [spl, pagos, neg] = await Promise.all([
    tx.get(refPlano),
    tx.get(db.collection("planos_pedidos").where("uid", "==", uid).where("status", "==", "pago").limit(1)),
    tx.get(db.collection("planos_negociacoes").doc(uid))
  ]);
  const atual = spl.exists ? spl.data() : null;
  let n = null;
  if (p.negociacaoId) {
    n = neg.exists ? neg.data() : null;
    if (p.negociacaoId !== uid || n?.status !== "aguardando_pagamento" || n.planoConcedido !== k || Math.abs(Number(n.valorAcordado) - esperado) > 0.009) return { erro: "negociacao-mudou" };
  }
  const primeira = !n && pagos.empty && neg.data()?.status !== "aprovado" && !atual?.pedidoId && !atual?.negociacaoId;
  const bonus = primeira ? DIAS_BONUS : 0;
  const diasNeg = n ? Number(n.dias) || (Number(n.meses) || 1) * 30 : 0;
  const ate = n ? fimDoPlano(atual, k, 0, diasNeg) : fimDoPlano(atual, k, p.meses, bonus);
  const tipos = n && Array.isArray(n.tipos) && n.tipos.length ? n.tipos : null;
  tx.update(refPed, { status: "pago", decididoPor: quem, decididoEm: FieldValue.serverTimestamp(), ...pedidoExtra });
  tx.set(refPlano, { plano: k, ate: Timestamp.fromMillis(ate), meses: n ? Number(n.meses) || p.meses : p.meses, pedidoId, ativadoEm: FieldValue.serverTimestamp(), ativadoPor: quem,
    ...(n ? { negociacaoId: uid, dias: diasNeg, ...(tipos ? { tipos } : {}), ...(n.semSelo ? { semSelo: true } : {}) } : {}) });
  if (n) tx.update(neg.ref, { status: "aprovado", pedidoId, pagoEm: FieldValue.serverTimestamp(), decididoPor: quem, decididoEm: FieldValue.serverTimestamp() });
  tx.create(db.collection("avisos").doc(), {
    uid, tipo: "info", por: quem, em: FieldValue.serverTimestamp(), lidoEm: null,
    titulo: `Seu plano ${nomePlano(k)} está ativo`,
    texto: `Recebemos ${comoPagou}.${bonus ? ` Como é a sua primeira assinatura, você ganhou mais ${bonus} dias grátis.` : ""} O plano ${nomePlano(k)} vale até ${dataBR(ate)} para ${tipos ? "os perfis combinados" : "todos os seus negócios"}. Obrigado!`
  });
  tx.create(db.collection("admin_log").doc(), {
    acao: "plano_ativar", alvo: uid, ref: "planos_pedidos:" + pedidoId, por: quem, porNome, em: FieldValue.serverTimestamp(),
    detalhe: `${nomePlano(k)} · ${n ? `${diasNeg} dias (negociação paga)` : nMeses(p.meses)}${bonus ? ` + ${bonus} dias grátis` : ""} · ${reais(esperado)} · ${detalheLog} · até ${dataBR(ate)}`
  });
  return { ate, bonus, neg: n };
}

// ---------- criar o pagamento de um pedido (Pix ou cartão) ----------
// Um pedido = uma cobrança. A chave de idempotência nasce e fica guardada AQUI, antes de chamar o Mercado Pago, e o
// "tentar de novo", o toque duplo e duas abas usam a MESMA chave: o Mercado Pago devolve o mesmo pagamento.
//   mpTentPix  { n, chave, em (ms) }: a mesma até o QR Code vencer.
//   mpCartao   { n, chave, em (ms), id?, status: "enviando" | "analise" }: trava enquanto um cartão está sendo cobrado ou
//              em análise. Cobrança sem resposta (caiu no meio) é procurada no Mercado Pago antes de tentar outra.
export class ErroPagamento extends Error { constructor(texto, codigo = "failed-precondition") { super(texto); this.codigo = codigo; } }
const recusou = (e) => e?.status >= 400 && e.status < 500 && ![401, 403, 408, 409, 425, 429].includes(e.status); // o Mercado Pago disse não: nada foi cobrado
export const ESPERA_CARTAO_MS = 90e3; // maior que o tempo máximo da função (60 s)

// Cancela no Mercado Pago o Pix que ainda não foi pago (pedido cancelado, recusado ou pago de outro jeito). Se não der,
// segue: um Pix pago depois vira ocorrência.
export async function cancelarPixMp(mp, p) {
  if (!p?.mpPix?.id) return false;
  try { await mp(`/v1/payments/${encodeURIComponent(p.mpPix.id)}`, { metodo: "PUT", corpo: { status: "cancelled" } }); return true; }
  catch { return false; }
}

async function lerPedido(tx, ref, uid) {
  const s = await tx.get(ref), p = s.exists ? s.data() : null;
  const erro = conferirPedido(p, uid);
  if (erro) throw new ErroPagamento(erro);
  return p;
}

// Um cartão já enviado: confere no Mercado Pago como ficou. Devolve a resposta pronta (pago) ou null (livre para tentar de novo).
async function resolverCartao(db, mp, ref, m) {
  let achados = [];
  if (m.id) achados = [await mp(`/v1/payments/${encodeURIComponent(m.id)}`)];
  else {
    const r = await mp(`/v1/payments/search?external_reference=${encodeURIComponent(ref.id)}&sort=date_created&criteria=desc`);
    achados = (Array.isArray(r?.results) ? r.results : []).filter((x) => x.payment_method_id !== "pix" && String(x.external_reference) === ref.id);
  }
  const pago = achados.find((x) => x.status === "approved");
  if (pago) { const r = await confirmarPagamento(db, pago); return { status: "approved", jaPago: true, ...(["ativado", "ja-pago"].includes(r) ? {} : { conferir: true }) }; }
  const analise = achados.find((x) => EM_ANALISE.includes(x.status));
  if (analise) {
    await ref.update({ mpCartao: { ...m, id: String(analise.id), status: "analise" } });
    throw new ErroPagamento("O seu cartão está em análise no Mercado Pago. Espere a resposta antes de tentar de novo: assim você não paga duas vezes.");
  }
  await db.runTransaction(async (tx) => { if ((await tx.get(ref)).data()?.mpCartao?.chave === m.chave) tx.update(ref, { mpCartao: FieldValue.delete() }); });
  return null;
}

export async function pagar({ db, mp, pedidoId, uid, email: emailLogin, metodo, cartao, notificacao = "" }) {
  const ref = db.collection("planos_pedidos").doc(pedidoId);
  const p0 = await db.runTransaction((tx) => lerPedido(tx, ref, uid));
  if (p0.status === "pago") return { status: "approved", jaPago: true };
  const email = emailLogin || p0.email;
  if (!email) throw new ErroPagamento("Sua conta precisa de um e-mail para pagar.");
  if (metodo === "cartao" && !corpoCartao(pedidoId, p0, cartao, email, notificacao)) throw new ErroPagamento("Dados do cartão incompletos. Preencha de novo.", "invalid-argument");

  // Cartão anterior sem resposta final: enquanto ele não se resolve, não nasce outra cobrança (nem Pix).
  if (p0.mpCartao) {
    const m = p0.mpCartao;
    if (m.status === "enviando" && Date.now() - m.em < ESPERA_CARTAO_MS) throw new ErroPagamento("O pagamento com cartão está sendo processado. Espere um minuto antes de tentar de novo.");
    const pronto = await resolverCartao(db, mp, ref, m);
    if (pronto) return pronto;
  }

  // Reserva: decide a chave numa transação (duas chamadas juntas recebem a mesma, ou a segunda espera).
  const agora = Date.now();
  const r = await db.runTransaction(async (tx) => {
    const p = await lerPedido(tx, ref, uid);
    if (p.status === "pago") return { pago: true };
    if (p.mpCartao) throw new ErroPagamento("O pagamento com cartão está sendo processado. Espere um minuto antes de tentar de novo.");
    if (metodo === "pix") {
      const q = p.mpPix;
      if (q?.qr && ms(q.expira) > agora + 10 * 60e3) return { qr: q.qr, expira: ms(q.expira) };
      const t = p.mpTentPix;
      // A tentativa que ainda não virou QR Code (caiu no meio) é repetida com a mesma chave e o mesmo vencimento.
      if (t?.chave && t.em > agora - DIA + 10 * 60e3 && q?.chave !== t.chave) return { p, t };
      const n = (Number(t?.n) || 0) + 1, novo = { n, chave: `pix-${pedidoId}-${n}`, em: agora };
      tx.update(ref, { mpTentPix: novo });
      return { p, t: novo };
    }
    const n = (Number(p.mpCartoes) || 0) + 1, novo = { n, chave: `cartao-${pedidoId}-${n}`, em: agora, status: "enviando" };
    tx.update(ref, { mpCartao: novo, mpCartoes: n });
    return { p, t: novo };
  });
  if (r.pago) return { status: "approved", jaPago: true };
  if (r.qr) return { status: "pending", qr: r.qr, expira: r.expira };

  if (metodo === "pix") {
    const corpo = corpoPix(pedidoId, r.p, email, notificacao, r.t.em);
    let pg;
    try { pg = await mp("/v1/payments", { metodo: "POST", corpo, chave: r.t.chave }); }
    catch (e) {
      // Recusado de vez: a próxima tentativa usa outra chave (o Mercado Pago repetiria a mesma recusa).
      if (recusou(e)) await ref.update({ "mpTentPix.em": 0 }).catch(() => {});
      throw e;
    }
    const qr = pg?.point_of_interaction?.transaction_data?.qr_code;
    if (!qr) { await ref.update({ "mpTentPix.em": 0 }).catch(() => {}); throw new Error("O Mercado Pago não devolveu o QR Code."); }
    const expira = Date.parse(pg.date_of_expiration || corpo.date_of_expiration) || agora + DIA;
    const mpPix = { id: String(pg.id), qr, expira: new Date(expira), chave: r.t.chave };
    const aberto = await db.runTransaction(async (tx) => {
      const p = (await tx.get(ref)).data();
      if (!p) return false;
      tx.update(ref, { mpPix, ...(p.status === "pendente" ? { mp: { id: String(pg.id), status: String(pg.status || ""), detalhe: String(pg.status_detail || ""), meio: "pix", em: FieldValue.serverTimestamp() } } : {}) });
      return p.status === "pendente";
    });
    // Cancelado (ou pago) enquanto o QR Code era criado: ele não pode ficar valendo.
    if (!aberto) { await cancelarPixMp(mp, { mpPix }); throw new ErroPagamento("Este pedido já foi encerrado. Escolha o plano de novo."); }
    return { status: "pending", qr, expira };
  }

  let pg;
  try { pg = await mp("/v1/payments", { metodo: "POST", corpo: corpoCartao(pedidoId, r.p, cartao, email, notificacao), chave: r.t.chave }); }
  catch (e) {
    if (recusou(e)) await ref.update({ mpCartao: FieldValue.delete() }).catch(() => {});
    throw e; // sem resposta: a trava fica e a próxima tentativa procura o pagamento antes de cobrar de novo
  }
  if (EM_ANALISE.includes(pg.status)) await ref.update({ mpCartao: { ...r.t, id: String(pg.id), status: "analise" } });
  else await ref.update({ "mpCartao.id": String(pg.id) }); // a confirmação abaixo solta a trava junto com o resultado
  const res = await confirmarPagamento(db, pg);
  if (res === "ativado") await cancelarPixMp(mp, r.p);
  return { status: pg.status, detalhe: pg.status_detail, r: res, pagamento: String(pg.id), ...(pg.status === "rejected" ? { motivo: textoRecusa(pg.status_detail) } : {}),
    ...(pg.status === "approved" && res !== "ativado" && res !== "ja-pago" ? { conferir: true } : {}) };
}
