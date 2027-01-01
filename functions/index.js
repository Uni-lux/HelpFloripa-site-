// =====================================================
// Cloud Functions do Help Floripa (região São Paulo).
// - pagarPlano (chamada pelo site, com login): cria o pagamento no Mercado Pago para um pedido de plano
//   (planos_pedidos/{id}) por Pix (devolve o QR Code) ou cartão (token do formulário do Mercado Pago).
// - webhookMercadoPago (endereço que o Mercado Pago chama): quando um pagamento muda, consulta a API e, se aprovado,
//   liga o plano sozinho.
// - montarRankingDiario (a cada 15 min) e conferirMensagem (cada mensagem nova): Etapa A, _regras/SERVIDOR-LEIA-ME.md
// Segredos (Secret Manager, nunca no código): MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET. Passo a passo: _regras/PAGAMENTO-LEIA-ME.md
// =====================================================
import { limparTexto } from "./anti-trava.js";
import { onCall, onRequest, HttpsError } from "firebase-functions/v2/https";
import { defineSecret, defineString } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { initializeApp, getApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { criarApi, pagar, ErroPagamento, confirmarPagamento, cancelarPixMp, assinaturaOk, segredoServe } from "./pagamentos.js";

initializeApp();
const db = getFirestore();
const REGIAO = "southamerica-east1";
const MP_ACCESS_TOKEN = defineSecret("MP_ACCESS_TOKEN");
const MP_WEBHOOK_SECRET = defineSecret("MP_WEBHOOK_SECRET");
const EMULADOR = process.env.FUNCTIONS_EMULATOR === "true";

// ---------- App Check nas funções chamadas pelo site ----------
// APP_CHECK (functions/.env): "nao" = não confere | "anotar" = deixa passar e registra no log quem chegou SEM a prova de
// que veio do site (para ver se alguém de verdade ficaria de fora) | "exigir" = recusa quem chegar sem a prova.
// O Help nunca é recusado (emergência: só anota), e o site cai no jeito antigo se o servidor não responder.
// Passo a passo: _regras/APPCHECK-LEIA-ME.md
const APP_CHECK = defineString("APP_CHECK", { default: "nao" });
const NUNCA_RECUSAR = new Set(["help"]);
export function conferirApp(nome, req, modo) {
  if (req.app || modo === "nao") return;
  if (modo === "exigir" && !NUNCA_RECUSAR.has(nome))
    throw new HttpsError("failed-precondition", "Não conseguimos confirmar que o pedido veio do Help Floripa. Recarregue a página e tente de novo.");
  logger.warn("app-check: chamada sem a prova do site", { funcao: nome, acao: req.data?.acao || "", uid: req.auth?.uid || "" });
}
function chamavel(nome, opcoes, fn) {
  return onCall(opcoes, async (req) => { conferirApp(nome, req, String(APP_CHECK.value() || "nao")); return fn(req); });
}
// No emulador os testes apontam para um Mercado Pago de mentira (MP_API no .env.local).
const api = () => criarApi({ token: MP_ACCESS_TOKEN.value(), base: (EMULADOR && process.env.MP_API) || "https://api.mercadopago.com" });
const enderecoAviso = () => (EMULADOR ? "" : `https://${REGIAO}-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/webhookMercadoPago`);

export const pagarPlano = chamavel("pagarPlano", { region: REGIAO, secrets: [MP_ACCESS_TOKEN], maxInstances: 10 }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Entre na sua conta para pagar.");
  const { pedidoId, metodo, cartao } = req.data || {};
  if (typeof pedidoId !== "string" || !/^[A-Za-z0-9]{1,40}$/.test(pedidoId)) throw new HttpsError("invalid-argument", "Pedido inválido.");
  if (!["pix", "cartao"].includes(metodo)) throw new HttpsError("invalid-argument", "Forma de pagamento inválida.");
  try {
    const { r, pagamento, ...resp } = await pagar({ db, mp: api(), pedidoId, uid: req.auth.uid, email: req.auth.token.email, metodo, cartao, notificacao: enderecoAviso() });
    if (metodo === "cartao") logger.info("Cartão", { pedidoId, pagamento, status: resp.status, detalhe: resp.detalhe, r });
    return resp;
  } catch (e) {
    if (e instanceof ErroPagamento) throw new HttpsError(e.codigo, e.message);
    logger.error("Mercado Pago", { pedidoId, metodo, erro: e.message, status: e.status, mp: e.mp });
    throw new HttpsError("unavailable", "Não foi possível falar com o Mercado Pago agora. Tente de novo em instantes.");
  }
});

export const webhookMercadoPago = onRequest({ region: REGIAO, secrets: [MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET], maxInstances: 10 }, async (req, res) => {
  if (req.method !== "POST") { res.status(405).send("Use POST"); return; }
  const tipo = String(req.query.type || req.query.topic || req.body?.type || "");
  const dataId = String(req.query["data.id"] || req.body?.data?.id || "");
  if (tipo !== "payment" || !/^[0-9A-Za-z]{1,40}$/.test(dataId)) { res.status(200).send("ignorado"); return; }
  const segredo = MP_WEBHOOK_SECRET.value();
  if (!segredoServe(segredo)) {
    // Sem o segredo de verdade não dá para saber quem mandou: não aceita (503 = o Mercado Pago tenta de novo depois).
    logger.error("MP_WEBHOOK_SECRET não configurado: avisos do Mercado Pago recusados (_regras/PAGAMENTO-LEIA-ME.md)");
    res.status(503).send("não configurado"); return;
  }
  if (!assinaturaOk({ assinatura: req.get("x-signature"), requestId: req.get("x-request-id"), dataId, segredo })) {
    logger.warn("Aviso com assinatura inválida", { dataId });
    res.status(401).send("assinatura inválida"); return;
  }
  try {
    // Nunca confia no corpo do aviso: busca o pagamento na API com o Access Token.
    const pg = await api()(`/v1/payments/${encodeURIComponent(dataId)}`);
    const r = await confirmarPagamento(db, pg);
    if (["pago-em-dobro", "pedido-encerrado", "valor-diferente", "negociacao-mudou", "estornado"].includes(r)) logger.error("Pagamento para conferir no painel (Planos → A resolver)", { dataId, pedido: pg.external_reference, r });
    // Pagou de um jeito e o QR Code do outro ainda valia: cancela para ninguém pagar duas vezes.
    if (r === "ativado") {
      const ped = (await db.collection("planos_pedidos").doc(String(pg.external_reference)).get()).data();
      if (ped?.mpPix?.id && ped.mpPix.id !== String(pg.id)) await cancelarPixMp(api(), ped);
    }
    logger.info("Aviso do Mercado Pago", { dataId, status: pg.status, pedido: pg.external_reference, r });
    res.status(200).json({ ok: true, r });
  } catch (e) {
    logger.error("Aviso do Mercado Pago falhou", { dataId, erro: e.message, status: e.status });
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    res.status(500).send("erro");
  }
});

// =====================================================
// Etapa A (nível nacional): Diário montado no servidor + conferências do chat. Tudo isso só roda com o plano Blaze
// (deploy das Functions). Sem ele, o site faz como antes. Passo a passo: _regras/SERVIDOR-LEIA-ME.md
// =====================================================
import { onSchedule } from "firebase-functions/v2/scheduler";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HORAS, MAX_POSTS, CONTAR, entra, preNota, notaServidor, montarListas } from "./diario-ranking.js";
import { novaMedia, passoEspera, conferirPedidoChat } from "./seguranca-chat.js";
import { nivelPlano } from "./planos-base.js";

const msDe = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);

// Rodada do ranking (também chamada pelos testes no emulador por montarRankingAgora).
async function rodarRanking(agora = Date.now()) {
  const desde = new Date(agora - HORAS * 3600e3);
  const snap = await db.collection("diario").where("criadoEm", ">=", desde).orderBy("criadoEm", "desc").limit(MAX_POSTS)
    .select("autorId", "autorUf", "autorIbge", "criadoEm", "agendadoPara", "oculto", "removido", "ocultoAte", "guardado").get();
  const posts = snap.docs.map((d) => {
    const x = d.data();
    return { id: d.id, autorId: x.autorId, uf: x.autorUf || "", ibge: Number(x.autorIbge) || 0, criadoEm: msDe(x.criadoEm), agendadoPara: msDe(x.agendadoPara), oculto: !!x.oculto || !!x.guardado || msDe(x.ocultoAte) > agora, removido: !!x.removido, total: 0, soma: 0, comentarios: 0, vistas: 0 };
  }).filter((p) => entra(p, agora));
  // Estrelas: diario_notas/{id} {total, soma} (de 300 em 300).
  for (let i = 0; i < posts.length; i += 300) {
    const lote = posts.slice(i, i + 300);
    const notas = await db.getAll(...lote.map((p) => db.doc(`diario_notas/${p.id}`)));
    notas.forEach((s, k) => { if (s.exists) { lote[k].total = Number(s.get("total")) || 0; lote[k].soma = Number(s.get("soma")) || 0; } });
  }
  // Alcance e comentários só das mais promissoras (contagem no servidor: 1 leitura a cada 1.000 entradas).
  const promissoras = posts.slice().sort((a, b) => preNota(b, agora) - preNota(a, agora)).slice(0, CONTAR);
  for (let i = 0; i < promissoras.length; i += 40) {
    await Promise.all(promissoras.slice(i, i + 40).map(async (p) => {
      const [v, c] = await Promise.all([
        db.collection(`diario/${p.id}/vistas`).count().get().catch(() => null),
        db.collection("comentarios").where("postId", "==", p.id).count().get().catch(() => null)
      ]);
      p.vistas = v?.data().count || 0; p.comentarios = c?.data().count || 0;
    }));
  }
  posts.forEach((p) => { p.nota = notaServidor({ ...p, horas: (agora - p.criadoEm) / 3600e3 }); });
  const docs = montarListas(posts, agora);
  // Estados que saíram (ninguém publicou nas últimas 48 h) ficam vazios, para o site não usar uma lista velha.
  const antigos = await db.collection("ranking_diario").select("atualizadoEm").get();
  const lote = db.batch();
  Object.entries(docs).forEach(([id, d]) => lote.set(db.doc(`ranking_diario/${id}`), d));
  antigos.docs.filter((d) => !docs[d.id]).forEach((d) => lote.set(d.ref, { itens: [], cidades: {}, total: 0, atualizadoEm: agora, versao: 1 }));
  await lote.commit();
  return { posts: posts.length, contadas: promissoras.length, listas: Object.keys(docs).length };
}

export const montarRankingDiario = onSchedule({ region: REGIAO, schedule: "every 15 minutes", timeZone: "America/Sao_Paulo", memory: "512MiB", timeoutSeconds: 300, maxInstances: 1 }, async () => {
  const r = await rodarRanking();
  logger.info("Ranking do Diário", r);
});

// Só no emulador: roda o ranking na hora (os testes chamam por HTTP).
export const montarRankingAgora = onRequest({ region: REGIAO }, async (req, res) => {
  if (!EMULADOR) { res.status(404).send(""); return; }
  res.json(await rodarRanking(Number(req.query.agora) || Date.now()));
});

// Quem tem negócio (guardado na instância por 10 min).
const temNegocio = new Map();
async function ehNegocio(uid) {
  const x = temNegocio.get(uid);
  if (x && Date.now() - x.em < 600000) return x.v;
  const s = await db.collection("negocios").where("donoId", "==", uid).limit(1).get();
  temNegocio.set(uid, { v: !s.empty, em: Date.now() });
  return !s.empty;
}

// Cada mensagem nova: tempo de resposta do negócio e conferência do pedido.
export const conferirMensagem = onDocumentCreated({ region: REGIAO, document: "conversas/{conv}/mensagens/{msg}", maxInstances: 20 }, async (ev) => {
  const m = ev.data?.data();
  if (!m?.remetenteId) return;
  const conv = ev.params.conv;
  const quando = msDe(m.criadoEm) || Date.now();
  const tarefas = [];
  // 0) Anti-trava (anti-trava.js): mensagem feita para travar o aparelho de quem recebe (app modificado, que pula a
  // conferência do site) fica com o texto limpo. O site de quem recebe também limpa ao mostrar.
  if (typeof m.texto === "string" && m.texto && limparTexto(m.texto) !== m.texto) {
    tarefas.push(ev.data.ref.update({ texto: limparTexto(m.texto), limpaServ: true }).catch((e) => logger.warn("anti-trava", e?.message || e)));
  }
  // 1) Pedido do chat: confere com o negócio de agora e grava o resultado na própria mensagem.
  const p = m.cartao?.pedido;
  if (p && typeof p === "object") {
    tarefas.push((async () => {
      const id = (String(m.cartao.link || "").match(/[?&]negocio=([^&]+)/) || [])[1];
      const n = id ? await db.doc(`negocios/${decodeURIComponent(id)}`).get() : null;
      if (!n?.exists) { await ev.data.ref.update({ conferencia: { ok: false, avisos: ["Negócio não encontrado para conferir os valores."], total: 0, em: Date.now() } }); return; }
      const nd = n.data();
      const plano = nd.donoId ? await db.doc(`planos/${nd.donoId}`).get() : null;
      const r = conferirPedidoChat(p, nd, { agora: quando, temPlano: nivelPlano(plano?.exists ? plano.data() : null) >= 1 });
      await ev.data.ref.update({ conferencia: { ...r, em: Date.now() } });
    })());
  }
  // 2) Tempo de resposta (só conversas de negócio: contexto.tipo diferente de "pessoal").
  tarefas.push((async () => {
    const c = await db.doc(`conversas/${conv}`).get();
    const tipo = c.get("contexto.tipo");
    if (!tipo || tipo === "pessoal") return;
    const de = m.remetenteId, negocio = await ehNegocio(de);
    const refEspera = db.doc(`servidor_atendimento/${conv}`);
    await db.runTransaction(async (t) => {
      const e = await t.get(refEspera);
      const passo = passoEspera(e.exists ? e.data() : null, de, negocio, quando);
      // Transação: todas as leituras antes das gravações.
      const refPerfil = db.doc(`perfis_publicos/${de}`);
      const pf = passo.resposta != null ? await t.get(refPerfil) : null;
      t.set(refEspera, passo.espera || { de: null, desde: 0 });
      if (pf?.exists) t.update(refPerfil, { respostaServ: { ...novaMedia(pf.get("respostaServ"), passo.resposta), em: Date.now() } });
    });
  })());
  // 3) Notificação com o app fechado para a outra pessoa (Etapa B).
  tarefas.push(avisarMensagemUmaVez(conv, ev.params.msg, m));
  const r = await Promise.allSettled(tarefas);
  r.filter((x) => x.status === "rejected").forEach((x) => logger.warn("conferirMensagem", x.reason?.message || x.reason));
});
// O aviso da mensagem sai uma vez só: quem chega primeiro (o aparelho de quem mandou, pela função "ligacao", ou o gatilho do
// banco) marca servidor_eventos/msg_{conversa}_{id}. Falhou ao avisar = tira a marca e o outro caminho ainda pode avisar.
async function avisarMensagemUmaVez(conv, msgId, m) {
  const marca = db.doc(`servidor_eventos/msg_${conv}_${msgId}`);
  try { await marca.create({ em: FieldValue.serverTimestamp(), expiraEm: Timestamp.fromMillis(Date.now() + 86400000) }); }
  catch (e) { if (e?.code === 6) return false; } // já avisada; outro erro do banco não pode calar o aviso
  try {
    const c = await db.doc(`conversas/${conv}`).get();
    const para = (c.get("participantes") || []).find((u) => u !== m.remetenteId);
    if (!para) return;
    // Igual ao site: conversa silenciada por quem recebe não avisa; solicitação de mensagem ainda não aceita também não
    // (fica na pasta Solicitações); bloqueio entre os dois (uid) é conferido no avisarPush.
    if (c.get(`silenciadaPara.${para}`)) return;
    const ped = c.get("pedido");
    if (ped && ped.status !== "aceito") return;
    if (m.apagada) return;
    await avisarPush(para, "mensagem", { nome: await nomeDe(m.remetenteId), mensagem: m, conversa: conv, uid: m.remetenteId, msgId });
    return true;
  } catch (e) { await marca.delete().catch(() => {}); throw e; }
}

// =====================================================
// Etapa B: notificações com o app fechado (Firebase Cloud Messaging). Passo a passo: _regras/PUSH-LEIA-ME.md
// O site guarda o token do aparelho em usuarios/{uid}.pushTokens e as escolhas em usuarios/{uid}.pushPref (push.js).
// Mensagem só com "data": o sw.js do site desenha a notificação e, ao tocar, abre a página certa.
// No emulador não existe FCM: o aviso vai para push_teste/{auto} (os testes conferem lá).
// =====================================================
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { quer, limite, montarAviso, JANELA, corpoFcm, corpoAndroid, corpoAndroidNativo, separarTokens, TOKEN_MORTO, NAO_CONTA } from "./push.js";
import { somarLigacao, atendeuLigacao } from "./limite-ligacoes.js";
import { assinar, conferir as conferirTk, validarPedido, urlAcao, origemOk, novaChave, REACAO, reacaoNova } from "./notif-acao.js";

const nomes = new Map();
// Guarda a PROMESSA (10 min): duas leituras ao mesmo tempo do mesmo perfil viram uma só.
function perfilDe(uid) {
  const x = nomes.get(uid);
  if (x && Date.now() - x.em < 600000) return x.p;
  const p = db.doc(`perfis_publicos/${uid}`).get().catch(() => null).then((s) => {
    const foto = s?.exists ? String(s.get("fotoPerfil") || "") : "";
    return { nome: (s?.exists && s.get("nome")) || "Alguém", foto: /^https:\/\//.test(foto) && foto.length < 600 ? foto : "" };
  });
  nomes.set(uid, { p, em: Date.now() });
  return p;
}
async function nomeDe(uid) { return (await perfilDe(uid)).nome; }

// Chave das assinaturas das ações na notificação (notif-acao.js): criada sozinha na 1ª vez, só o servidor lê.
let chaveNotif = null;
async function chaveDasNotif() {
  if (chaveNotif) return chaveNotif;
  const ref = db.doc("servidor_config/notif");
  chaveNotif = await db.runTransaction(async (t) => {
    const s = await t.get(ref);
    if (s.exists && s.get("chave")) return s.get("chave");
    const k = novaChave(); t.set(ref, { chave: k, criadaEm: Date.now() }); return k;
  });
  return chaveNotif;
}
const URL_ACAO = () => urlAcao(process.env.GCLOUD_PROJECT || "demo-hf", REGIAO, EMULADOR);

// Foto, quem mandou, ids e a assinatura das ações (Responder, Curtir, Marcar como lida, Recusar).
async function completarAviso(aviso, uid, tipo, dados) {
  aviso.tipo = tipo;
  if (dados.uid) { aviso.de = dados.uid; const p = await perfilDe(dados.uid); aviso.nome = p.nome; if (p.foto) aviso.foto = p.foto; }
  if (dados.conversa) aviso.conversa = dados.conversa;
  if (tipo === "mensagem" && dados.msgId && dados.conversa) {
    aviso.msg = dados.msgId; aviso.u = uid; aviso.acaoUrl = URL_ACAO();
    aviso.tk = assinar(await chaveDasNotif(), "m", uid, dados.conversa, dados.msgId);
  }
  if (/^chamada/.test(tipo) && dados.id) {
    aviso.chamada = dados.id; aviso.modo = dados.modo || "audio"; if (dados.status) aviso.status = dados.status;
    if (tipo === "chamada") { aviso.u = uid; aviso.acaoUrl = URL_ACAO(); aviso.tk = assinar(await chaveDasNotif(), "c", uid, dados.id, ""); }
  }
}

// Manda o aviso para todos os aparelhos da pessoa (respeitando o que ela escolheu e o limite de repetição).
async function avisarPush(uid, tipo, dados) {
  const aviso = montarAviso(tipo, dados);
  if (!aviso || !uid) return null;
  const ref = db.doc(`usuarios/${uid}`);
  // Tudo ao mesmo tempo (20/12/2026: a ligação demorava para tocar, eram ~6 leituras uma depois da outra): a conta, os
  // bloqueios, o perfil de quem mandou e a chave das ações. Os dois últimos ficam guardados para o completarAviso.
  const antes = Promise.all([dados.uid ? perfilDe(dados.uid) : null, /^(mensagem|chamada)$/.test(tipo) ? chaveDasNotif() : null]).catch(() => null);
  const [u, bloq] = await Promise.all([ref.get(),
    dados.uid ? db.getAll(db.doc(`bloqueios/${uid}_${dados.uid}`), db.doc(`bloqueios/${dados.uid}_${uid}`)) : null]);
  if (!u.exists) return null;
  const pref = u.get("pushPref") || null;
  if (!aviso.forcar && !quer(pref, aviso.categoria)) return null;
  // Bloqueio entre as duas pessoas (bloqueios/{quem}_{quem}): não avisa.
  if (bloq && (bloq[0].exists || bloq[1].exists)) return null;
  const { web, android, nativo } = separarTokens(u.get("pushTokens"));
  if (aviso.silencioso && !nativo.length) return null; // só o app novo usa (para tirar a ligação que toca)
  if (!web.length && !android.length && !nativo.length) return null;
  if (JANELA[tipo]) {
    const refE = db.doc(`push_estado/${uid}`);
    const ok = await db.runTransaction(async (t) => {
      const e = await t.get(refE);
      const r = limite(e.exists ? e.get("ultimo") : {}, aviso.tag || tipo, Date.now(), JANELA[tipo]);
      if (r.pode) t.set(refE, { ultimo: r.estado });
      return r.pode;
    });
    if (!ok) return null;
  }
  // Número no ícone do app: +1 a cada aviso (o site zera quando a pessoa abre o Help Floripa).
  if (!NAO_CONTA.has(tipo)) {
    aviso.badge = Math.min(999, (Number(u.get("pushBadge")) || 0) + 1);
    await ref.update({ pushBadge: FieldValue.increment(1) }).catch(() => {});
  }
  await antes;
  await completarAviso(aviso, uid, tipo, dados);
  // Navegador (sw.js desenha), app do Android antigo (o Android mostra) e app novo (Notificador.java desenha) vão em
  // envios separados.
  const corpos = [];
  if (!aviso.silencioso) {
    if (web.length) corpos.push(corpoFcm(web, aviso));
    if (android.length) corpos.push(corpoAndroid(android, aviso));
  }
  if (nativo.length) corpos.push(corpoAndroidNativo(nativo, aviso));
  if (EMULADOR) {
    for (const corpo of corpos) await db.collection("push_teste").add(JSON.parse(JSON.stringify({ uid, tipo, alvo: corpo.data?.hf ? "nativo" : corpo.notification ? "android" : "web", ...corpo, em: Date.now() })));
    return { enviados: corpos.reduce((n, c) => n + c.tokens.length, 0) };
  }
  let enviados = 0, falhas = 0; const mortos = [];
  for (const corpo of corpos) {
    const res = await getMessaging().sendEachForMulticast(corpo);
    enviados += res.successCount; falhas += res.failureCount;
    // Tira os aparelhos que não recebem mais (desinstalou, tirou a permissão).
    res.responses.forEach((x, i) => { if (!x.success && TOKEN_MORTO.test(String(x.error?.code || ""))) mortos.push(corpo.tokens[i]); });
  }
  if (mortos.length) await ref.update({ pushTokens: (u.get("pushTokens") || []).filter((x) => !mortos.includes(x?.t)) }).catch(() => {});
  return { enviados, falhas };
}

const OPC = { region: REGIAO, maxInstances: 20 };
const tarefa = (nome, f) => async (ev) => { try { await f(ev); } catch (e) { logger.warn(nome, e?.message || e); } };

// Ligação tocando (e perdida, se ninguém atendeu).
// O aviso da ligação sai UMA vez: quem liga chama a função "ligacao" na hora (sem esperar o gatilho do banco, que leva
// alguns segundos a mais) e o gatilho pushChamada fica de reserva (app antigo, função fora do ar). Quem chegar primeiro
// cria servidor_eventos/ligacao_{id} (TTL de 1 dia) e manda; o outro vê que já existe e não manda de novo.
// Limite de ligações sem resposta (limite-ligacoes.js). Uma conta por quem liga; a mesma chamada só conta uma vez.
async function mexerLigacoes(de, conta) {
  const ref = db.doc(`servidor_ligacoes/${de}`);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref), d = s.exists ? s.data() : {}, ms = (x) => (typeof x?.toMillis === "function" ? x.toMillis() : 0);
    const r = conta({ recentes: d.recentes, travas: Object.fromEntries(Object.entries(d.travas || {}).map(([u, v]) => [u, ms(v)])), ate: ms(d.ate) });
    if (r.mudou) t.set(ref, { recentes: r.recentes, travas: Object.fromEntries(Object.entries(r.travas).map(([u, v]) => [u, Timestamp.fromMillis(v)])), ate: r.ate ? Timestamp.fromMillis(r.ate) : null });
    return r;
  });
}
async function ligacaoDemais(id, c) {
  try { return (await mexerLigacoes(c.de, (d) => somarLigacao(d, { id, para: c.para }, Date.now()))).excesso; }
  catch (e) {
    logger.warn("ligacaoDemais", id, e?.message || e);
    // 10 = muitas gravações ao mesmo tempo no documento de quem liga: só acontece com muitas chamadas juntas. Outro erro
    // não pode calar uma ligação de verdade.
    return e?.code === 10;
  }
}
async function avisarLigacaoUmaVez(id, c) {
  if (!c || c.status !== "chamando" || !c.para || !c.de) return false;
  try { await db.doc(`servidor_eventos/ligacao_${id}`).create({ em: FieldValue.serverTimestamp(), expiraEm: Timestamp.fromMillis(Date.now() + 864e5) }); }
  catch (e) { if (e?.code === 6 || /already exists/i.test(String(e?.message || ""))) return false; throw e; }
  const [nome, demais] = await Promise.all([nomeDe(c.de), ligacaoDemais(id, c)]);
  if (demais) {
    // "perdida": é o fim que o site e o app de quem liga já entendem (a tela fecha na hora).
    await db.runTransaction(async (t) => {
      const ref = db.doc(`chamadas/${id}`), s = await t.get(ref);
      if (s.exists && s.get("status") === "chamando") t.update(ref, { status: "perdida", fimEm: FieldValue.serverTimestamp(), encerradaPor: "servidor" });
    }).catch((e) => logger.warn("ligacao demais", id, e?.message || e));
    return false;
  }
  await avisarPush(c.para, "chamada", { nome, modo: c.tipo, conversa: c.conv, id, uid: c.de });
  // No emulador os gatilhos rodam um de cada vez (a espera seguraria os outros avisos); lá o processo continua vivo e
  // a espera corre por fora. No servidor de verdade cada gatilho roda separado e a função espera até o fim.
  if (EMULADOR) expirarLigacao(id); else await expirarLigacao(id);
  return true;
}
// Ninguém atendeu em 46 s: o servidor grava "perdida" (21/12/2026, relato do dono: "a chamada fica chamando infinita").
// Antes só o aparelho de quem ligou encerrava; com o app no fundo o celular congela o site, o relógio de 45 s parava e a
// chamada ficava "chamando" no banco para sempre (a outra pessoa via tocar de novo ao abrir o app). Quem chegou primeiro
// no aviso (a função "ligacao" ou o gatilho) espera aqui; atendida, recusada ou cancelada antes disso, não mexe.
const ESPERA_LIGACAO = EMULADOR && process.env.LIGACAO_ESPERA_MS ? Number(process.env.LIGACAO_ESPERA_MS) : 46000;
async function expirarLigacao(id) {
  await new Promise((ok) => setTimeout(ok, ESPERA_LIGACAO));
  const ref = db.doc(`chamadas/${id}`);
  await db.runTransaction(async (t) => {
    const s = await t.get(ref);
    if (!s.exists || s.get("status") !== "chamando") return;
    t.update(ref, { status: "perdida", fimEm: FieldValue.serverTimestamp(), encerradaPor: "servidor" });
  }).catch((e) => logger.warn("expirarLigacao", id, e?.message || e));
}
export const pushChamada = onDocumentCreated({ ...OPC, timeoutSeconds: 120, document: "chamadas/{id}" }, tarefa("pushChamada", async (ev) => {
  await avisarLigacaoUmaVez(ev.params.id, ev.data?.data());
}));
// Chamada pelo aparelho de quem liga: "aquecer" quando a pessoa toca em ligar ou abre uma conversa (a função já está
// acordada quando a ligação é criada) e "avisar" logo depois de criar a chamada. Só quem ligou pode pedir o aviso, e
// ele sai uma vez só por chamada (avisarLigacaoUmaVez).
export const ligacao = chamavel("ligacao", { region: REGIAO, maxInstances: 20, concurrency: 80, timeoutSeconds: 120 }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Entre na sua conta.");
  const { acao, id } = req.data || {};
  if (acao === "aquecer") { await aquecerAviso(); return { ok: true }; }
  // Ligações nativas do app (LigacaoNativa.java): o Firebase do Android entra na MESMA conta que já está no site. Só a
  // própria conta (o token é de quem pediu, nunca de outra pessoa).
  if (acao === "token") {
    try { return { ok: true, token: await getAuth().createCustomToken(req.auth.uid) }; }
    catch (e) { logger.warn("ligacao token", e?.message || e); throw new HttpsError("unavailable", "Não foi possível agora."); }
  }
  // Aviso da mensagem que ESTA conta acabou de mandar (até 5 min), sem esperar o gatilho do banco.
  if (acao === "mensagem") {
    const { conversa, msg } = req.data;
    if (typeof conversa !== "string" || !/^[A-Za-z0-9_-]{3,300}$/.test(conversa) || !conversa.split("_").includes(req.auth.uid) || typeof msg !== "string" || !/^[A-Za-z0-9_-]{1,200}$/.test(msg)) throw new HttpsError("invalid-argument", "Pedido inválido.");
    const sm = await db.doc(`conversas/${conversa}/mensagens/${msg}`).get(), m = sm.data();
    if (!sm.exists || m.remetenteId !== req.auth.uid) throw new HttpsError("permission-denied", "Mensagem não encontrada.");
    if (Date.now() - msDe(m.criadoEm) > 300000) return { ok: true, avisou: false };
    try { return { ok: true, avisou: await avisarMensagemUmaVez(conversa, msg, m) }; }
    catch (e) { logger.warn("aviso mensagem", e?.message || e); throw new HttpsError("unavailable", "Não foi possível avisar agora."); }
  }
  if (acao !== "avisar" || typeof id !== "string" || !/^[A-Za-z0-9]{1,40}$/.test(id)) throw new HttpsError("invalid-argument", "Pedido inválido.");
  const s = await db.doc(`chamadas/${id}`).get();
  if (!s.exists || s.get("de") !== req.auth.uid) throw new HttpsError("permission-denied", "Chamada não encontrada.");
  if (s.get("status") !== "chamando") return { ok: true, avisou: false };
  try { return { ok: true, avisou: await avisarLigacaoUmaVez(id, s.data()) }; }
  catch (e) { logger.warn("ligacao", e?.message || e); throw new HttpsError("unavailable", "Não foi possível avisar agora."); }
});
// "Aquecer" também abre o banco e pega a credencial das notificações: numa cópia recém-criada da função isso somava uns segundos
// ao 1º aviso, e a 1ª ligação demorava a tocar do outro lado (relato do dono, 23/12/2026).
let aquecida = 0;
async function aquecerAviso() {
  if (Date.now() - aquecida < 20 * 60000) return;
  aquecida = Date.now();
  await Promise.race([
    Promise.allSettled([chaveDasNotif(), db.doc("servidor_config/notif").get(), EMULADOR ? null : getApp().options.credential?.getAccessToken?.()]),
    new Promise((ok) => setTimeout(ok, 4000))
  ]);
}
async function limparConexao(ref) {
  const tirar = FieldValue.delete();
  await ref.update({ oferta: tirar, resposta: tirar, reoferta: tirar, reresposta: tirar });
  const cs = await ref.collection("candidatos").limit(400).get();
  if (cs.empty) return;
  const lote = db.batch(); cs.forEach((c) => lote.delete(c.ref)); await lote.commit();
}
export const pushChamadaPerdida = onDocumentUpdated({ ...OPC, document: "chamadas/{id}" }, tarefa("pushChamadaPerdida", async (ev) => {
  const a = ev.data?.before.data(), d = ev.data?.after.data();
  if (!a || !d) return;
  // Acabou: os dados da conexão (que têm o endereço de internet dos dois) não servem para mais nada e saem do banco. Fica
  // só o registro: quem, quando, voz ou vídeo e o resultado.
  if (!["chamando", "aceita"].includes(d.status) && (d.oferta || d.resposta || d.reoferta || d.reresposta)) {
    await limparConexao(ev.data.after.ref).catch((e) => logger.warn("limparConexao", ev.params.id, e?.message || e));
  }
  if (a.status !== "chamando" || d.status === "chamando") return;
  if (d.status === "aceita") await mexerLigacoes(d.de, (x) => atendeuLigacao(x, d.para, Date.now())).catch((e) => logger.warn("atendeu", e?.message || e));
  else if (["perdida", "cancelada", "ocupada"].includes(d.status) && await ligacaoDemais(ev.params.id, d)) return; // passou do limite: nem "ligação perdida"
  if (["perdida", "cancelada", "ocupada"].includes(d.status)) {
    await avisarPush(d.para, "chamada_perdida", { nome: await nomeDe(d.de), modo: d.tipo, conversa: d.conv, id: ev.params.id, uid: d.de, status: d.status });
    return;
  }
  // Atendida (em qualquer aparelho) ou recusada: o app do Android para de tocar em todos os aparelhos da pessoa.
  await avisarPush(d.para, "chamada_fim", { id: ev.params.id, status: d.status });
}));

// =====================================================
// Ações tocadas na notificação, com o app/site fechado (notif-acao.js): entregue, lida, curtir, responder, recusar.
// POST JSON {acao, u, c, m, tk, texto?}. Respostas: 200 {ok:true} · 400 pedido errado · 403 assinatura/permissão.
// =====================================================
export const notifAcao = onRequest({ region: REGIAO, maxInstances: 20, cors: false }, async (req, res) => {
  const origem = req.get("origin") || "";
  if (origem && origemOk(origem)) { res.set("Access-Control-Allow-Origin", origem); res.set("Vary", "Origin"); }
  if (req.method === "OPTIONS") { res.set("Access-Control-Allow-Methods", "POST"); res.set("Access-Control-Allow-Headers", "content-type"); res.set("Access-Control-Max-Age", "86400"); res.status(204).send(""); return; }
  if (req.method !== "POST" || (origem && !origemOk(origem))) { res.status(405).json({ ok: false }); return; }
  let corpo = req.body;
  if (typeof corpo === "string") { try { corpo = JSON.parse(corpo); } catch { corpo = null; } }
  const v = validarPedido(corpo);
  if (!v.ok) { res.status(400).json({ ok: false, erro: v.erro }); return; }
  const { acao, u, c, m, tk, texto } = v.pedido;
  const chave = await chaveDasNotif();
  const ehChamada = acao === "recusar";
  if (!conferirTk(chave, ehChamada ? "c" : "m", u, c, ehChamada ? "" : m, tk)) { res.status(403).json({ ok: false, erro: "assinatura" }); return; }
  try {
    const r = await (ehChamada ? recusarPelaNotificacao(u, c) : acaoNaMensagem(acao, u, c, m, texto));
    res.status(r.ok ? 200 : 403).json(r);
  } catch (e) {
    logger.warn("notifAcao", acao, e?.message || e);
    res.status(500).json({ ok: false, erro: "servidor" });
  }
});

async function recusarPelaNotificacao(u, id) {
  const ref = db.doc(`chamadas/${id}`);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref);
    if (!s.exists || s.get("para") !== u) return { ok: false, erro: "chamada" };
    if (s.get("status") !== "chamando") return { ok: true, ja: s.get("status") };
    t.update(ref, { status: "recusada", fimEm: FieldValue.serverTimestamp(), encerradaPor: u });
    return { ok: true };
  });
}

// Mesmo critério do app (mensagens-app.js campoLeitura): confirmação de leitura da conta (usuarios.privacidade) e quem
// a pessoa restringiu (usuarios.restritos) não recebem "Lida".
async function campoLeituraServ(u, outro) {
  try {
    const s = await db.doc(`usuarios/${u}`).get();
    const conf = s.get("privacidade.confirmacaoLeitura") !== false;
    const restritos = Array.isArray(s.get("restritos")) ? s.get("restritos") : [];
    return conf && !(outro && restritos.includes(outro)) ? "lidoEm" : "vistoEm";
  } catch { return "vistoEm"; }
}

async function acaoNaMensagem(acao, u, conv, msgId, texto) {
  const refC = db.doc(`conversas/${conv}`);
  const c = await refC.get();
  const part = c.exists ? c.get("participantes") || [] : [];
  if (!part.includes(u)) return { ok: false, erro: "conversa" };
  const outro = part.find((x) => x !== u);
  if (acao === "entregue") { await refC.set({ entregueEm: { [u]: FieldValue.serverTimestamp() } }, { merge: true }); return { ok: true }; }
  if (acao === "lida") {
    // Como no app: com a confirmação de leitura ligada (e a outra pessoa não restrita) quem mandou vê "Lida" (lidoEm);
    // desligada, conta só para o número de não lidas (vistoEm). Antes era sempre vistoEm e nunca aparecia "Lida".
    const campo = await campoLeituraServ(u, outro);
    await refC.set({ [campo]: { [u]: FieldValue.serverTimestamp() }, entregueEm: { [u]: FieldValue.serverTimestamp() } }, { merge: true });
    return { ok: true };
  }
  // Curtir e responder: bloqueio entre os dois e solicitação ainda não aceita não passam (iguais às regras).
  if (outro) {
    const [b1, b2] = await db.getAll(db.doc(`bloqueios/${u}_${outro}`), db.doc(`bloqueios/${outro}_${u}`));
    if (b1.exists || b2.exists) return { ok: false, erro: "bloqueio" };
  }
  const ped = c.get("pedido");
  if (ped && ped.status !== "aceito") return { ok: false, erro: "solicitacao" };
  if (acao === "curtir") {
    const refM = refC.collection("mensagens").doc(msgId);
    const msg = await refM.get();
    if (!msg.exists || msg.get("apagada") || msg.get("remetenteId") === u) return { ok: false, erro: "mensagem" };
    // Curtir = leu (23/12/2026, relato do dono): quem mandou via a curtida com a mensagem ainda "Entregue".
    const campoC = await campoLeituraServ(u, outro), agoraC = FieldValue.serverTimestamp();
    await refM.update({ [`reacoes.${u}`]: REACAO });
    await refC.set({ vistoEm: { [u]: agoraC }, ...(campoC === "lidoEm" ? { lidoEm: { [u]: agoraC } } : {}), entregueEm: { [u]: agoraC } }, { merge: true });
    return { ok: true };
  }
  // responder: limite do dia (200 respostas pela notificação) e o mesmo texto limpo que o servidor usa no chat.
  const limpo = limparTexto(texto).trim();
  if (!limpo) return { ok: false, erro: "vazio" };
  const dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  const refL = db.doc(`servidor_limites/${u}`);
  const pode = await db.runTransaction(async (t) => {
    const l = await t.get(refL);
    const x = l.exists ? l.get("notifResp") || {} : {};
    const n = x.dia === dia ? Number(x.n) || 0 : 0;
    if (n >= 200) return false;
    t.set(refL, { notifResp: { dia, n: n + 1 } }, { merge: true });
    return true;
  });
  if (!pode) return { ok: false, erro: "limite" };
  const agora = FieldValue.serverTimestamp();
  const lote = db.batch();
  lote.set(refC.collection("mensagens").doc(), { remetenteId: u, texto: limpo, criadoEm: agora, viaNotificacao: true });
  // Responder = leu (como no WhatsApp): as mensagens da outra pessoa ficam "Lida" se a confirmação de leitura estiver ligada.
  const campo = await campoLeituraServ(u, outro);
  const leitura = campo === "lidoEm" ? { vistoEm: { [u]: agora }, lidoEm: { [u]: agora } } : { vistoEm: { [u]: agora } };
  lote.set(refC, { ultimaMensagem: limpo.slice(0, 120), ultimaMensagemRemetenteId: u, atualizadoEm: agora, ...leitura, entregueEm: { [u]: agora }, falaram: { [u]: true } }, { merge: true });
  await lote.commit();
  return { ok: true };
}
// Reação numa mensagem: avisa quem escreveu (as mesmas travas da mensagem nova: silenciada, solicitação, bloqueio).
export const pushReacao = onDocumentUpdated({ ...OPC, document: "conversas/{conv}/mensagens/{msg}" }, tarefa("pushReacao", async (ev) => {
  const m = ev.data?.after?.data(), r = reacaoNova(ev.data?.before?.data(), m);
  if (!r || !m.remetenteId) return;
  const { conv, msg } = ev.params;
  const c = await db.doc(`conversas/${conv}`).get();
  const part = c.exists ? c.get("participantes") || [] : [];
  if (!part.includes(r.uid) || !part.includes(m.remetenteId) || c.get(`silenciadaPara.${m.remetenteId}`)) return;
  const ped = c.get("pedido");
  if (ped && ped.status !== "aceito") return;
  await avisarPush(m.remetenteId, "reacao", { nome: await nomeDe(r.uid), emoji: r.emoji, mensagem: m, conversa: conv, uid: r.uid, msgId: msg });
}));
export const pushSeguidor = onDocumentCreated({ ...OPC, document: "relacoes/{id}" }, tarefa("pushSeguidor", async (ev) => {
  const r = ev.data?.data();
  if (r?.tipo !== "seguir" || !r.alvoId || r.alvoId === r.seguidorId) return;
  // Seguir em massa: passou do limite do dia, o servidor desfaz e ninguém é avisado (limite-dia.js).
  if (!(await cabeHoje(db, r.seguidorId, "seguir"))) { await ev.data.ref.delete(); return; }
  await avisarPush(r.alvoId, "seguidor", { nome: await nomeDe(r.seguidorId), uid: r.seguidorId });
}));
export const pushEstrelas = onDocumentCreated({ ...OPC, document: "curtidas/{id}" }, tarefa("pushEstrelas", async (ev) => {
  const c = ev.data?.data();
  if (!c?.postAutorId || c.postAutorId === c.uid || !(Number(c.nota) > 0)) return;
  await avisarPush(c.postAutorId, "curtida", { nome: await nomeDe(c.uid), nota: Number(c.nota), postId: c.postId, uid: c.uid });
}));
export const pushComentario = onDocumentCreated({ ...OPC, document: "comentarios/{id}" }, tarefa("pushComentario", async (ev) => {
  const c = ev.data?.data();
  if (!c?.autorId) return;
  const nome = c.nome || await nomeDe(c.autorId);
  const feitos = [];
  if (c.respostaAutorId && c.respostaAutorId !== c.autorId) { feitos.push(c.respostaAutorId); await avisarPush(c.respostaAutorId, "resposta", { nome, texto: c.texto, postId: c.postId, uid: c.autorId }); }
  if (c.postAutorId && c.postAutorId !== c.autorId && !feitos.includes(c.postAutorId)) await avisarPush(c.postAutorId, "comentario", { nome, texto: c.texto, postId: c.postId, uid: c.autorId });
}));
export const pushMarcacao = onDocumentCreated({ ...OPC, document: "diario/{id}" }, tarefa("pushMarcacao", async (ev) => {
  const p = ev.data?.data();
  const marcados = Array.isArray(p?.marcados) ? p.marcados.slice(0, 10) : [];
  if (!marcados.length || (p.agendadoPara && p.agendadoPara.toMillis?.() > Date.now())) return;
  const nome = p.nome || await nomeDe(p.autorId);
  await Promise.all(marcados.filter((u) => u !== p.autorId).map((u) => avisarPush(u, "marcacao", { nome, postId: ev.params.id, uid: p.autorId })));
}));
export const pushSocial = onDocumentCreated({ ...OPC, document: "vinculos/{id}" }, tarefa("pushSocial", async (ev) => {
  const v = ev.data?.data();
  if (!v?.para || v.status === "aceito") return;
  if (v.de && !(await cabeHoje(db, v.de, "vinculo"))) { await ev.data.ref.delete(); return; }
  await avisarPush(v.para, "social", { nome: await nomeDe(v.de), uid: v.de });
}));
export const pushAvisoEquipe = onDocumentCreated({ ...OPC, document: "avisos/{id}" }, tarefa("pushAvisoEquipe", async (ev) => {
  const a = ev.data?.data();
  if (!a?.uid) return;
  await avisarPush(a.uid, "aviso", { id: ev.params.id, titulo: a.titulo, texto: a.texto });
}));
export const pushSuporte = onDocumentCreated({ ...OPC, document: "suporte/{id}/mensagens/{msg}" }, tarefa("pushSuporte", async (ev) => {
  const m = ev.data?.data();
  if (!m?.equipe) return;
  const ch = await db.doc(`suporte/${ev.params.id}`).get();
  if (ch.exists && ch.get("uid")) await avisarPush(ch.get("uid"), "suporte", { id: ev.params.id, texto: m.texto });
}));

// "Enviar um teste" das Configurações: manda para os aparelhos da própria pessoa.
export const pushTeste = chamavel("pushTeste", { region: REGIAO, maxInstances: 5 }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Entre na sua conta.");
  const r = await avisarPush(req.auth.uid, "teste", {});
  if (!r) throw new HttpsError("failed-precondition", "Nenhum aparelho com as notificações ligadas.");
  return r;
});

// =====================================================
// Etapa C: TURN das ligações (Cloudflare Realtime TURN). Passo a passo: _regras/TURN-LEIA-ME.md
// =====================================================
import { TTL, urlCloudflare, lerServidores, limiteDia } from "./turn.js";
const CF_TURN_KEY_ID = defineSecret("CF_TURN_KEY_ID");
const CF_TURN_TOKEN = defineSecret("CF_TURN_TOKEN");

export const credenciaisTurn = chamavel("credenciaisTurn", { region: REGIAO, secrets: [CF_TURN_KEY_ID, CF_TURN_TOKEN], maxInstances: 10 }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Entre na sua conta para ligar.");
  // Limite por pessoa e por dia (o site guarda a credencial por 4 h: uma ligação atrás da outra não pede de novo).
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const ref = db.doc(`turn_uso/${req.auth.uid}`);
  const pode = await db.runTransaction(async (t) => {
    const e = await t.get(ref);
    const r = limiteDia(e.exists ? e.data() : null, hoje);
    t.set(ref, r.estado);
    return r.pode;
  });
  if (!pode) throw new HttpsError("resource-exhausted", "Muitas ligações hoje. Tente amanhã.");
  const base = (EMULADOR && process.env.TURN_API) || "https://rtc.live.cloudflare.com";
  const res = await fetch(urlCloudflare(base, CF_TURN_KEY_ID.value()), {
    method: "POST",
    headers: { Authorization: `Bearer ${CF_TURN_TOKEN.value()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: TTL })
  });
  if (!res.ok) { logger.warn("TURN: Cloudflare respondeu", res.status); throw new HttpsError("unavailable", "Serviço de ligação indisponível agora."); }
  const iceServers = lerServidores(await res.json());
  if (!iceServers.length) throw new HttpsError("unavailable", "Serviço de ligação indisponível agora.");
  return { iceServers, ate: Date.now() + (TTL - 600) * 1000 };
});

// =====================================================
// Etapa D: passar as fotos antigas (data:image dentro dos documentos) para o Storage. Só os donos, pelo painel
// (Publicações › "Passar fotos para o Storage"), em lotes: cada chamada lê até `lote` documentos de uma coleção e
// devolve `proximo` para continuar. simular: true só conta. Passo a passo: _regras/STORAGE-LEIA-ME.md
// =====================================================
import { getStorage } from "firebase-admin/storage";
import { randomUUID } from "node:crypto";
import { COLECOES, fotosDoDoc, documentoNovo, lerData, linkDoStorage } from "./migrar-fotos.js";

async function ehDono(uid) {
  const a = await db.doc(`admins/${uid}`).get();
  return a.exists && a.get("papel") === "dono";
}
async function subir(bucket, pasta, valor) {
  const x = lerData(valor);
  if (!x) return null;
  const caminho = `${pasta}.${x.ext}`, token = randomUUID();
  await bucket.file(caminho).save(x.bytes, { contentType: x.tipo, resumable: false, metadata: { cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: token, migradoDe: "documento" } } });
  const base = EMULADOR && process.env.FIREBASE_STORAGE_EMULATOR_HOST ? `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}` : "https://firebasestorage.googleapis.com";
  return { link: linkDoStorage(base, bucket.name, caminho, token), bytes: x.bytes.length };
}

export const migrarFotos = chamavel("migrarFotos", { region: REGIAO, memory: "1GiB", timeoutSeconds: 300, maxInstances: 2 }, async (req) => {
  if (!req.auth || !(await ehDono(req.auth.uid))) throw new HttpsError("permission-denied", "Só os donos do site.");
  const { colecao, depois = null, simular = true } = req.data || {};
  const lote = Math.min(Math.max(Number(req.data?.lote) || 25, 1), 60);
  if (!COLECOES.includes(colecao)) throw new HttpsError("invalid-argument", "Coleção inválida.");
  if (depois != null && (typeof depois !== "string" || depois.length > 200)) throw new HttpsError("invalid-argument", "Continuação inválida.");
  let q = db.collection(colecao).orderBy("__name__").limit(lote);
  if (depois) q = q.startAfter(depois);
  const snap = await q.get();
  const bucket = getStorage().bucket();
  const r = { colecao, lidos: snap.size, comFotos: 0, fotos: 0, bytes: 0, trocados: 0, mudaram: 0, erros: 0, proximo: snap.size === lote ? snap.docs.at(-1).id : null };
  for (const s of snap.docs) {
    const d = s.data();
    const fotos = fotosDoDoc(colecao, s.id, d);
    if (!fotos.length) continue;
    r.comFotos++;
    const unicas = [...new Map(fotos.map((f) => [f.valor, f])).values()];
    r.fotos += unicas.length;
    if (simular) { r.bytes += unicas.reduce((t, f) => t + Math.round(f.valor.length * 0.75), 0); continue; }
    try {
      const links = new Map();
      for (const f of unicas) { const up = await subir(bucket, f.pasta, f.valor); if (up) { links.set(f.valor, up.link); r.bytes += up.bytes; } }
      const novo = documentoNovo(d, fotos, links);
      // Só troca se o documento não mudou desde a leitura (a pessoa pode ter editado no meio): senão fica para a próxima.
      try { await s.ref.update(novo, { lastUpdateTime: s.updateTime }); r.trocados++; }
      catch (e) { if (/FAILED_PRECONDITION|precondition/i.test(String(e?.message || e?.code))) r.mudaram++; else throw e; }
      // O perfil público repete a foto da conta: troca junto pelo mesmo link (sem enviar de novo).
      if (colecao === "usuarios") {
        const pp = await db.doc(`perfis_publicos/${s.id}`).get();
        if (pp.exists) {
          const fp = fotosDoDoc("perfis_publicos", s.id, pp.data()).filter((f) => links.has(f.valor));
          if (fp.length) await pp.ref.update(documentoNovo(pp.data(), fp, links), { lastUpdateTime: pp.updateTime }).catch(() => {});
        }
      }
    } catch (e) { r.erros++; logger.warn("migrarFotos", colecao, s.id, e?.message || e); }
  }
  return r;
});

// =====================================================
// Apagar conta pelo painel (só os donos do site): a mesma limpeza da exclusão automática de 30 dias
// (scripts/limpeza/limpeza-conta.mjs, copiado para cá no predeploy). Não apaga a própria conta nem a de alguém da equipe.
// =====================================================
import { getAuth } from "firebase-admin/auth";
import { criarLimpeza } from "./limpeza-conta.mjs";
import { listarSobras, limparSobras, UID_OK } from "./sobras.js";

export const apagarConta = chamavel("apagarConta", { region: REGIAO, memory: "512MiB", timeoutSeconds: 300, maxInstances: 2 }, async (req) => {
  if (!req.auth || !(await ehDono(req.auth.uid))) throw new HttpsError("permission-denied", "Só os donos do Help Floripa apagam contas.");
  const { uid, motivo = "", acao = "" } = req.data || {};
  // Contas apagadas pela metade (functions/sobras.js): listar e limpar.
  if (acao === "sobras") return listarSobras({ db, auth: getAuth() });
  if (acao === "limparSobras") {
    const { uids = [], nicks = [] } = req.data;
    if (![uids, nicks].every(Array.isArray) || uids.length > 10 || nicks.length > 50 || !uids.every((x) => typeof x === "string" && UID_OK.test(x)) || !nicks.every((x) => typeof x === "string" && /^[A-Za-z0-9._-]{1,60}$/.test(x))) throw new HttpsError("invalid-argument", "Escolha até 10 contas por vez.");
    const porNome = (await db.doc(`usuarios/${req.auth.uid}`).get()).get("nome") || "";
    const { limpar } = criarLimpeza({ db, auth: getAuth(), FieldValue, pegarBucket: async () => getStorage().bucket() });
    const registrar = (a, alvo, detalhe) => db.collection("admin_log").add({ acao: a, alvo, detalhe: detalhe.slice(0, 1000), por: req.auth.uid, porNome, em: FieldValue.serverTimestamp() });
    return limparSobras({ db, auth: getAuth(), limpar, registrar }, { uids: uids.filter((x) => x !== req.auth.uid), nicks });
  }
  if (typeof uid !== "string" || !/^[A-Za-z0-9]{20,40}$/.test(uid)) throw new HttpsError("invalid-argument", "Conta inválida.");
  if (uid === req.auth.uid) throw new HttpsError("failed-precondition", "Você não pode apagar a sua própria conta por aqui.");
  if ((await db.doc(`admins/${uid}`).get()).exists) throw new HttpsError("failed-precondition", "Tire a pessoa da equipe antes de apagar a conta.");
  const u = await db.doc(`usuarios/${uid}`).get();
  const antes = { nome: u.get("nome") || "", email: u.get("email") || "" };
  const { limpar } = criarLimpeza({ db, auth: getAuth(), FieldValue, pegarBucket: async () => getStorage().bucket() });
  const r = await limpar(uid);
  const quem = await db.doc(`usuarios/${req.auth.uid}`).get();
  await db.collection("admin_log").add({ acao: "apagar_conta", alvo: uid, detalhe: `${antes.nome || "sem nome"}${antes.email ? " · " + antes.email : ""}${motivo ? " · " + String(motivo).slice(0, 200) : ""}`, por: req.auth.uid, porNome: quem.get("nome") || "", em: FieldValue.serverTimestamp() });
  return { ok: true, resumo: r };
});

// =====================================================
// Entregas e corridas (25/11/2026): todas as mudanças nos pedidos passam por aqui (functions/corridas.js).
// O aparelho só grava direto a posição ao vivo de quem leva. corridas-base.js é copiado no predeploy.
// =====================================================
import { acaoCorrida } from "./corridas.js";
export const corrida = chamavel("corrida", { region: REGIAO, maxInstances: 20, concurrency: 40 }, async (req) => {
  try { return await acaoCorrida(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("corrida", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Roubos, furtos, golpes e veículos pelo servidor (25/11/2026, etapa 2): functions/roubos.js confere tudo.
// alertas-base.js e veiculos-base.js são copiados no predeploy.
// =====================================================
import { acaoRoubos } from "./roubos.js";
export const roubos = chamavel("roubos", { region: REGIAO, maxInstances: 20, concurrency: 40 }, async (req) => {
  try { return await acaoRoubos(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("roubos", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Planos pelo servidor (09/12/2026): pedidos, condição especial/parceria e as ações do painel (functions/planos.js).
// As regras de planos_pedidos, planos_negociacoes e planos ficam só de leitura.
// =====================================================
import { acaoPlanos } from "./planos.js";
export const planos = chamavel("planos", { region: REGIAO, secrets: [MP_ACCESS_TOKEN], maxInstances: 10, concurrency: 40, memory: "512MiB" }, async (req) => {
  try { return await acaoPlanos(db, req.auth, req.data, { cancelarPix: (p) => cancelarPixMp(api(), p) }); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("planos", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Moderação pelo servidor (09/12/2026): sanções, selo, esconder/mostrar, banir de programa, má-fé, denúncias e
// reportes (functions/moderacao.js). O servidor confere o papel e grava o registro de ações.
// =====================================================
import { acaoModeracao } from "./moderacao.js";
export const moderacao = chamavel("moderacao", { region: REGIAO, maxInstances: 10, concurrency: 20, memory: "512MiB", timeoutSeconds: 300 }, async (req) => {
  try { return await acaoModeracao(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("moderacao", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Contadores pelo servidor (09/12/2026): resumo das estrelas, contagem das enquetes e números dos negócios
// (functions/contadores.js). O aparelho grava só a nota, o voto ou a visita; estes gatilhos sobem os números.
// =====================================================
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { contarNota, contarVoto, contarVisita, contarVotoComentario } from "./contadores.js";
const OPC_CONTA = { region: REGIAO, maxInstances: 30, concurrency: 40 };
const antesDepois = (ev) => [ev.data?.before?.exists ? ev.data.before.data() : null, ev.data?.after?.exists ? ev.data.after.data() : null];
const contador = (nome, f) => async (ev) => {
  try { const [a, d] = antesDepois(ev); await f(db, ev.id, a, d); }
  catch (e) { logger.error(nome, ev.id, e?.message || e); }
};
export const contarEstrelas = onDocumentWritten({ ...OPC_CONTA, document: "curtidas/{id}" }, contador("contarEstrelas", contarNota));
export const contarVotoEnquete = onDocumentWritten({ ...OPC_CONTA, document: "enquete_votos/{id}" }, contador("contarVotoEnquete", contarVoto));
export const contarVotoAnonimo = onDocumentWritten({ ...OPC_CONTA, document: "enquete_anon/{id}" }, contador("contarVotoAnonimo", contarVoto));
export const contarVotoComentarioEnq = onDocumentWritten({ ...OPC_CONTA, document: "comentario_votos/{id}" }, contador("contarVotoComentarioEnq", contarVotoComentario));
export const contarVisitaNegocio = onDocumentWritten({ ...OPC_CONTA, document: "neg_visitas/{id}" }, contador("contarVisitaNegocio", contarVisita));

// =====================================================
// Avaliações e reclamações pelo servidor (09/12/2026): avaliar negócio/cliente, responder e resolver reclamações e
// abrir/reabrir queixas (functions/avaliacoes.js). O servidor confere conta com 3 dias, conversa, bloqueio e cota.
// =====================================================
import { acaoAvaliacoes, rodadaTopo } from "./avaliacoes.js";
import { rodadaReclamacoes } from "./reclamacoes-indice.js";
// Foto de uma reclamação → Storage (a pasta não abre pelo aplicativo; só o link com token, como as outras).
const fotoReclamacao = async (id, uid, valor) => (await subir(getStorage().bucket(), `reclamacoes/${uid}/${id}_${Date.now().toString(36)}`, valor))?.link || "";
const tirarFotoQueixa = async (ref, d) => {
  if (!String(d.foto || "").startsWith("data:image/")) return;
  const link = await fotoReclamacao(ref.id, d.autorId, d.foto);
  if (link) await db.runTransaction(async (tx) => { if ((await tx.get(ref)).get("foto") === d.foto) tx.update(ref, { foto: link }); });
};
const rodarReclamacoes = (op = {}) => rodadaReclamacoes(db, { tirarFoto: tirarFotoQueixa, ...op }).catch((e) => { logger.error("Reclamações: índice", e?.message || e); return { erro: String(e?.message || e) }; });
export const avaliacoes = chamavel("avaliacoes", { region: REGIAO, maxInstances: 20, concurrency: 40 }, async (req) => {
  try { return await acaoAvaliacoes(db, req.auth, req.data, { tirarFoto: tirarFotoQueixa }); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("avaliacoes", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Suporte pelo servidor, lado da pessoa (09/12/2026): abrir chamado (com anexos), escrever e encerrar/reabrir
// (functions/suporte.js). O servidor confere o limite de 3 em andamento e 5 por dia e calcula a prioridade.
// =====================================================
import { acaoSuporte } from "./suporte.js";
export const suporte = chamavel("suporte", { region: REGIAO, maxInstances: 20, concurrency: 40, memory: "512MiB" }, async (req) => {
  try { return await acaoSuporte(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("suporte", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Presentes pelo servidor (09/12/2026, item 6): enviar (quem pode mandar, preço dos itens pelo cardápio, negócio no ar,
// gorjeta), responder, cancelar, usar e concluir (functions/presentes.js).
// =====================================================
import { acaoPresentes } from "./presentes.js";
export const presentes = chamavel("presentes", { region: REGIAO, maxInstances: 20, concurrency: 40 }, async (req) => {
  try { return await acaoPresentes(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("presentes", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Help e localização ao vivo pelo servidor (09/12/2026, item 6): pedir ajuda (avisados só do Social, chamado urgente da
// equipe), vou ajudar, desistir, encerrar, avisar quem está perto e começar a compartilhar a localização no chat
// (functions/help.js). A posição que muda a cada poucos segundos continua pelas regras.
// =====================================================
import { acaoHelp } from "./help.js";
// Sem cópia sempre ligada (decidido em 10/12/2026: US$ 8,39/mês). Para ligar: minInstances: 1.
// É a única função assim (custo de uma instância parada; as outras acordam quando alguém usa).
export const help = chamavel("help", { region: REGIAO, maxInstances: 20, concurrency: 40, memory: "512MiB" }, async (req) => {
  try { return await acaoHelp(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("help", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Verificação do perfil pelo servidor (09/12/2026): pedido com o documento e a selfie, cancelar e a decisão da
// moderação (functions/verificacao.js). As regras de verificacoes ficam só de leitura.
// =====================================================
import { acaoVerificacao } from "./verificacao.js";
export const verificacao = chamavel("verificacao", { region: REGIAO, maxInstances: 10, concurrency: 20, memory: "512MiB" }, async (req) => {
  try { return await acaoVerificacao(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("verificacao", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// ---------------------------------------------------------------
// PERFIL PÚBLICO (09/12/2026): salvar o perfil público e o @ (reserva e libera na mesma gravação) e desativar/reativar
// a conta (functions/perfil.js). As regras deixam a pessoa gravar só o "online agora" e apagar o próprio perfil.
// ---------------------------------------------------------------
import { acaoPerfil } from "./perfil.js";
export const perfil = chamavel("perfil", { region: REGIAO, maxInstances: 20, concurrency: 40, memory: "512MiB" }, async (req) => {
  try { return await acaoPerfil(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("perfil", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// ---------------------------------------------------------------
// NEGÓCIOS E ANÚNCIOS (10/12/2026): criar e editar perfis de negócio e anúncios de imóveis (functions/negocios.js).
// As regras deixam o dono só ler e apagar o que é dele (e esconder/devolver pela conta).
// ---------------------------------------------------------------
import { acaoNegocios } from "./negocios.js";
import { cabeHoje } from "./limite-dia.js";
export const negocios = chamavel("negocios", { region: REGIAO, maxInstances: 20, concurrency: 40, memory: "512MiB" }, async (req) => {
  try { return await acaoNegocios(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("negocios", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Pedido do chat montado pelo servidor (13/12/2026): o aparelho manda só qual item e quantos; o cartão sai com os preços
// do cardápio e fica guardado em pedidos_chat/{id}. As regras só aceitam no chat um cartão de pedido igual ao guardado
// (functions/pedidos.js).
// =====================================================
import { acaoPedidos } from "./pedidos.js";
export const pedidos = chamavel("pedidos", { region: REGIAO, maxInstances: 20, concurrency: 40 }, async (req) => {
  try { return await acaoPedidos(db, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("pedidos", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Agendadas e escondidos na hora certa (13/12/2026): a cada 5 min publica as agendadas vencidas (entrando como o autor,
// pelas regras de sempre) e devolve o que uma suspensão ou desativação com data escondeu (functions/hora-certa.js).
// =====================================================
import { rodadaHoraCerta } from "./hora-certa.js";
export const horaCerta = onSchedule({ region: REGIAO, schedule: "every 5 minutes", timeZone: "America/Sao_Paulo", memory: "512MiB", timeoutSeconds: 300, maxInstances: 1 }, async () => {
  const r = await rodadaHoraCerta(db);
  await rodadaTopo(db).then((t) => { if (t.feitos) logger.info("Mais bem avaliados", t); }, (e) => logger.error("Mais bem avaliados", e?.message || e));
  const rec = await rodarReclamacoes(); // índice nacional das Reclamações: fila e antigas
  if (rec.refeitas || rec.antigas || rec.erro) logger.info("Reclamações", rec);
  if (r.publicadas || r.devolvidos || r.acertados || r.erros || r.sosExpirados || r.falha_agendadas || r.falha_guardados || r.falha_help) logger.info("Hora certa", r);
});
// Só no emulador: roda na hora (os testes chamam por HTTP).
export const horaCertaAgora = onRequest({ region: REGIAO }, async (req, res) => {
  if (!EMULADOR) { res.status(404).send(""); return; }
  if (req.query.so === "topo") { res.json(await rodadaTopo(db, { lote: Number(req.query.lote) || 300 })); return; }
  if (req.query.so === "reclamacoes") { res.json(await rodarReclamacoes({ tempo: Number(req.query.tempo) || 50000, lote: Number(req.query.lote) || 200 })); return; }
  res.json(await rodadaHoraCerta(db, Number(req.query.agora) || Date.now()));
});

// =====================================================
// Conferência do conteúdo dos arquivos do Storage (13/12/2026, functions/conferir-arquivo.js): depois de cada envio,
// lê os primeiros bytes e apaga o arquivo se ele não for do tipo que disse ser (ex.: página HTML chamada de foto).
// Roda na região do bucket (US-EAST1): o gatilho do Storage precisa estar na mesma região que ele.
// =====================================================
import { onObjectFinalized } from "firebase-functions/v2/storage";
import { conferirArquivo } from "./conferir-arquivo.js";
export const conferirArquivoEnviado = onObjectFinalized({ bucket: "helpfloripa-61e0d.firebasestorage.app", region: "us-east1", memory: "1GiB", maxInstances: 20, concurrency: 4 }, async (ev) => {
  try {
    const r = await conferirArquivo({ db, bucket: getStorage().bucket(ev.data.bucket), objeto: ev.data, FieldValue, logger });
    if (EMULADOR) logger.info("conferirArquivoEnviado", ev.data.name, r);
  } catch (e) { logger.error("conferirArquivoEnviado", ev.data?.name, e?.message || e); }
});

// Arquivos das conversas e das Notas (22/12/2026): examina antes de existir um link (functions/arquivos.js). Um por vez em cada
// cópia (abrir um documento de 20 MB ocupa bastante memória).
import { acaoArquivos } from "./arquivos.js";
export const arquivos = chamavel("arquivos", { region: REGIAO, memory: "1GiB", timeoutSeconds: 120, maxInstances: 10, concurrency: 1 }, async (req) => {
  const ctx = { db, bucket: getStorage().bucket("helpfloripa-61e0d.firebasestorage.app"), base: "https://firebasestorage.googleapis.com", logger };
  try { return await acaoArquivos(ctx, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("arquivos", req.data?.acao, e?.message || e); throw new HttpsError("unavailable", "Não foi possível agora. Tente de novo."); }
});

// =====================================================
// Falhas do App Check (13/12/2026): o aparelho que não conseguiu a prova do site avisa (uma vez por sessão) e o painel
// mostra quantos foram, por motivo e página. Sem conferir a prova (quem falhou precisa conseguir avisar).
// functions/appcheck-falhas.js
// =====================================================
import { anotarFalha, verFalhas } from "./appcheck-falhas.js";
export const appCheckFalha = onCall({ region: REGIAO, maxInstances: 2, concurrency: 40 }, async (req) => {
  try {
    if (req.data?.acao === "ver") return await verFalhas(db, req.auth);
    return await anotarFalha(db, FieldValue, req.auth, req.data, ipDe(req.rawRequest));
  } catch (e) { if (e instanceof HttpsError) throw e; logger.error("appCheckFalha", e?.message || e); throw new HttpsError("internal", "Não foi possível agora."); }
});

// =====================================================
// E-mails da conta (18/12/2026): senha nova, confirmação e troca de e-mail com a página do site (conta-acao.html) e o
// texto do Help Floripa, enviados pelo Resend (functions/emails-conta.js). O Firebase não deixa editar os modelos.
// Segredo RESEND_API_KEY. Passo a passo: _regras/EMAILS-LEIA-ME.md
// =====================================================
import { acaoEmailConta, enviarPorResend, ipDe, SITE } from "./emails-conta.js";
const RESEND_API_KEY = defineSecret("RESEND_API_KEY");
const EMAIL_REMETENTE = defineString("EMAIL_REMETENTE", { default: "Help Floripa <noreply@helpfloripa.com.br>" });
const EMAIL_TETO_DIA = defineString("EMAIL_TETO_DIA", { default: "90" });
export const emailConta = chamavel("emailConta", { region: REGIAO, secrets: [RESEND_API_KEY], maxInstances: 10, concurrency: 40 }, async (req) => {
  const base = (EMULADOR && process.env.SITE_TESTE) || SITE;
  const enviar = (m) => enviarPorResend({ chave: RESEND_API_KEY.value(), base: (EMULADOR && process.env.RESEND_API) || "https://api.resend.com", de: EMAIL_REMETENTE.value(), ...m });
  try { return await acaoEmailConta({ auth: getAuth(), db, enviar, base, ip: ipDe(req.rawRequest), teto: Number(EMAIL_TETO_DIA.value()) || 90 }, req.auth, req.data); }
  catch (e) {
    if (e instanceof HttpsError) throw e;
    logger.error("emailConta", req.data?.acao, e?.message || e);
    throw new HttpsError("unavailable", "Não foi possível enviar o e-mail agora.");
  }
});

// ---------- Entrar com @usuário ou celular (pedido do dono, 19/12/2026) ----------
// A chave web é pública (está no firebase.js do site); o servidor só a usa para conferir a senha no Firebase.
import { acaoEntrar } from "./entrar.js";
const CHAVE_WEB = "AIzaSyBbRxwW0RdSNxRtdC6vKt3Ql66Y1lyVvO8";
export const entrar = chamavel("entrar", { region: REGIAO, maxInstances: 10, concurrency: 40 }, async (req) => {
  try {
    return await acaoEntrar({ db, auth: getAuth(), ip: ipDe(req.rawRequest), chave: CHAVE_WEB,
      emulador: EMULADOR ? process.env.FIREBASE_AUTH_EMULATOR_HOST : "" }, req.data);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    logger.error("entrar", e?.message || e);
    throw new HttpsError("unavailable", "Não foi possível entrar agora. Tente de novo em instantes.", { hf: true });
  }
});

// ---------- Resumo do painel: Estatísticas, Relatórios e Receita contados no servidor (28/12/2026) ----------
// De hora em hora confere se já é hora de contar de novo (quanto maior a plataforma, mais espaçado). resumo-painel.js
import { acaoResumo, rodarResumo } from "./resumo-painel.js";
export const montarResumoPainel = onSchedule({ region: REGIAO, schedule: "every 60 minutes", timeZone: "America/Sao_Paulo", memory: "1GiB", timeoutSeconds: 1800, maxInstances: 1 }, async () => {
  const r = await rodarResumo(db); if (r.feito) logger.info("Resumo do painel", r);
});
export const resumoPainel = chamavel("resumoPainel", { region: REGIAO, memory: "1GiB", timeoutSeconds: 540, maxInstances: 3 }, async (req) => {
  try { return await acaoResumo(db, HttpsError, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("resumoPainel", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível contar agora. Tente de novo."); }
});

// ---------- Documentos baixados pela equipe: código de autenticação e conferência (28/12/2026) ----------
import { acaoDocumentos } from "./documentos.js";
export const documentos = chamavel("documentos", { region: REGIAO, maxInstances: 5, concurrency: 40 }, async (req) => {
  try { return await acaoDocumentos(db, HttpsError, req.auth, req.data); }
  catch (e) { if (e instanceof HttpsError) throw e; logger.error("documentos", req.data?.acao, e?.message || e); throw new HttpsError("internal", "Não foi possível agora. Tente de novo."); }
});
