// =====================================================
// Pedido do chat montado pelo SERVIDOR (13/12/2026, item 2 da lista de regras pendentes).
// Antes o cartão do pedido (itens, preços, taxa, total) era montado no aparelho de quem pede e ia livre na mensagem:
// dava para mandar um pedido com preço inventado. Agora o aparelho manda só QUAL item (índice no cardápio), quantos e as
// escolhas (entrega/retirada, endereço, pagamento, troco, observação, cupom). A função lê o negócio de agora, monta o
// cartão com os preços do cardápio e guarda em pedidos_chat/{id}. A mensagem com o cartão continua indo pelo site (a conversa
// segue as regras de sempre), mas as regras só aceitam um cartão de pedido IGUAL ao guardado aqui, da própria pessoa e
// para a mesma conversa.
// Ação:
//   criar { negocioId, linhas: [{i, qtd, tam?, cor?}] ≤30, modo, endereco?, pagamento?, troco?, obs?, cupom? }
//         ou { presenteId, endereco }  (presente de produto aceito: os itens vêm do presente, que já foi conferido)
//         → { id, cartao }
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { nivelPlano } from "./planos-base.js";

const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(v);
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const centavos = (v) => Math.round(Number(v) * 100) / 100;
const reaisBR = (v) => "R$ " + Number(v || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const MAX_LINHAS = 30;
export const POR_DIA = 60;
const PAGINA = { delivery: "delivery.html", lojinha: "shopping.html" };
const NOME_TIPO = { delivery: "Delivery", lojinha: "Shopping" };
const PAGAMENTOS = ["pix", "credito", "debito", "dinheiro", "vale"];
const diaBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);

// Mesmo filtro do site (fotoPequena): só foto do próprio site/Storage ou data:image pequena vai no cartão.
function fotoPequena(u) {
  const s = typeof u === "string" ? u : "";
  if (!(s.startsWith("https://") || /^data:image\/(jpeg|png|webp);base64,/.test(s))) return "";
  return s.length < 220000 ? s : "";
}
const negocioNoAr = (n) => !!n && !(ms(n.ocultoAte) > Date.now()) && !(ms(n.agendadoPara) > Date.now()) && n.guardado !== true;
const opcoesRecebimento = (n) => {
  if (n.tipo === "delivery") return Array.isArray(n.opcoesEntrega) && n.opcoesEntrega.length ? n.opcoesEntrega : ["entrega"];
  return Array.isArray(n.entrega) && n.entrega.length ? n.entrega : ["entrega", "retirada"];
};
const pagamentosDe = (n) => (Array.isArray(n.pagamentos) && n.pagamentos.length ? n.pagamentos.filter((k) => PAGAMENTOS.includes(k)) : ["pix", "credito", "debito", "dinheiro"]);
const limiteItem = (i) => (Number.isInteger(i.estoque) ? i.estoque : 99);

// Promoção que vale agora (só com plano e nunca em Saúde; igual ao promoAtiva do site).
function promocaoValendo(n, temPlano, agora = Date.now()) {
  const p = n?.promocao;
  if (!p || !temPlano || n.tipo === "saude") return null;
  const ate = ms(p.ate);
  if (ate && ate < agora) return null;
  return p;
}

// Monta as linhas do pedido a partir do cardápio. Pura (sem Firebase), para dar para testar sozinha.
export function montarLinhas(n, linhas) {
  const lista = Array.isArray(linhas) ? linhas : [];
  if (!lista.length) throw erro("invalid-argument", "Seu carrinho está vazio.");
  if (lista.length > MAX_LINHAS) throw erro("invalid-argument", `O pedido pode ter até ${MAX_LINHAS} itens diferentes.`);
  const itens = Array.isArray(n.itens) ? n.itens : [];
  const porItem = new Map(), vistos = new Set();
  return lista.map((x) => {
    const i = Number(x?.i), qtd = Number(x?.qtd);
    const it = itens[i];
    if (!Number.isInteger(i) || !it || !it.nome || it.disponivel === false) throw erro("failed-precondition", "Um dos itens mudou ou não está mais à venda. Confira o carrinho.");
    if (!Number.isInteger(qtd) || qtd < 1 || qtd > 99) throw erro("invalid-argument", "Quantidade inválida.");
    const tam = txt(x?.tam, 20), cor = txt(x?.cor, 20);
    if (tam && !(Array.isArray(it.tamanhos) && it.tamanhos.includes(tam))) throw erro("failed-precondition", `O tamanho de "${txt(it.nome, 40)}" mudou. Confira o carrinho.`);
    if (cor && !(Array.isArray(it.cores) && it.cores.includes(cor))) throw erro("failed-precondition", `A cor de "${txt(it.nome, 40)}" mudou. Confira o carrinho.`);
    const chave = `${i}|${tam}|${cor}`;
    if (vistos.has(chave)) throw erro("invalid-argument", "Item repetido no pedido.");
    vistos.add(chave);
    // Estoque: soma das variações do mesmo produto.
    const soma = (porItem.get(i) || 0) + qtd;
    if (soma > limiteItem(it)) throw erro("failed-precondition", `Só há ${limiteItem(it)} unidade(s) de "${txt(it.nome, 40)}".`);
    porItem.set(i, soma);
    const variacao = [tam, cor].filter(Boolean).join(", ");
    return { nome: txt(it.nome, 60) + (variacao ? ` (${variacao})` : ""), qtd, preco: Number(it.preco) > 0 ? centavos(it.preco) : 0 };
  });
}

// Cartão do pedido igual ao que o site montava (cartaoDePedido em vitrine.js), mas com os números do servidor.
export function montarCartao(n, itens, extra, { temPlano = false, presente = null } = {}) {
  const subtotal = centavos(itens.reduce((s, l) => s + l.qtd * l.preco, 0));
  const modo = extra.modo === "retirada" ? "retirada" : "entrega";
  const taxa = !presente && n.tipo === "delivery" && modo === "entrega" && Number(n.taxaEntrega) > 0 ? centavos(n.taxaEntrega) : 0;
  const total = centavos(subtotal + taxa);
  const unidades = itens.reduce((s, l) => s + l.qtd, 0);
  const aCombinar = itens.some((l) => !l.preco);
  let cupom = null;
  if (extra.cupom && !presente) {
    const promo = promocaoValendo(n, temPlano);
    const cod = String(extra.cupom || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
    if (promo && (!promo.codigo || String(promo.codigo) === cod)) cupom = { codigo: String(promo.codigo || "").slice(0, 20), titulo: txt(promo.titulo, 60) };
  }
  const cartao = {
    tipo: n.tipo,
    titulo: `Pedido · ${txt(n.nome, 80) || NOME_TIPO[n.tipo]}`,
    sub: presente ? `Presente de ${txt(presente.deNome, 60) || "alguém"}` : `${unidades} ${unidades === 1 ? "item" : "itens"}`,
    preco: reaisBR(total) + (aCombinar ? " + a combinar" : ""),
    foto: fotoPequena(n.foto) || fotoPequena((n.fotos || [])[0]),
    link: `${PAGINA[n.tipo]}?negocio=${encodeURIComponent(n.id)}&de=mensagens`,
    pedido: {
      itens, subtotal, taxa, total,
      obs: presente ? `Presente de ${txt(presente.deNome, 60) || "alguém"}. O pagamento é combinado com quem enviou o presente.` : txt(extra.obs, 300),
      modo, endereco: modo === "entrega" ? txt(extra.endereco, 200) : "",
      pagamento: presente ? "" : extra.pagamento, troco: !presente && extra.pagamento === "dinheiro" && Number(extra.troco) > 0 ? centavos(Math.min(Number(extra.troco), 100000)) : null,
      cupom,
      prazo: !presente && n.tipo === "delivery" && modo !== "retirada" && (n.tempoMin || n.tempoMax) ? `${n.tempoMin || n.tempoMax}–${n.tempoMax || n.tempoMin} min` : ""
    }
  };
  if (presente) cartao.presente = { id: presente.id, deNome: txt(presente.deNome, 80), deId: presente.de };
  if (!cartao.foto) delete cartao.foto;
  return cartao;
}

async function contaLiberada(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para fazer pedidos.");
  const s = await db.doc(`sancoes/${auth.uid}`).get();
  if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > Date.now())) throw erro("permission-denied", "Sua conta está com uma restrição no momento.");
}
async function bloqueio(db, a, b) {
  const [x, y] = await Promise.all([db.doc(`bloqueios/${a}_${b}`).get(), db.doc(`bloqueios/${b}_${a}`).get()]);
  return x.exists || y.exists;
}

async function criar(db, auth, d) {
  await contaLiberada(db, auth);
  const eu = auth.uid;
  let n, itens, presente = null;
  const extra = { modo: "entrega", endereco: "", pagamento: "", troco: null, obs: "", cupom: "" };
  if (d.presenteId) {
    if (!idOk(d.presenteId)) throw erro("invalid-argument", "Presente inválido.");
    const ps = await db.doc(`presentes/${d.presenteId}`).get();
    const p = ps.exists ? ps.data() : null;
    if (!p || p.para !== eu || p.tipo !== "produto" || p.status !== "aceito") throw erro("failed-precondition", "Este presente não pode virar pedido agora.");
    // Um presente vira UM pedido só: pedir de novo devolve o mesmo cartão (não dá para mandar o mesmo presente várias vezes).
    if (p.pedidoChat && idOk(p.pedidoChat)) {
      const ja = await db.doc(`pedidos_chat/${p.pedidoChat}`).get();
      if (ja.exists && ja.get("clienteId") === eu) return { id: ja.id, cartao: ja.get("cartao") };
    }
    presente = { id: ps.id, deNome: p.deNome, de: p.de };
    const ns = await db.doc(`negocios/${p.negocioId}`).get();
    n = ns.exists ? { id: ns.id, ...ns.data() } : null;
    if (!negocioNoAr(n) || !PAGINA[n.tipo]) throw erro("failed-precondition", "Esta loja não está disponível no momento.");
    // Os itens do presente já foram conferidos com o cardápio quando ele foi enviado.
    itens = (Array.isArray(p.itens) ? p.itens : []).slice(0, 10).map((x) => ({ nome: txt(x.nome, 60), qtd: Math.max(1, Math.min(99, parseInt(x.qtd, 10) || 1)), preco: centavos(x.preco) || 0 }));
    if (!itens.length) throw erro("failed-precondition", "Este presente não tem itens.");
    extra.endereco = txt(d.endereco, 200);
    if (extra.endereco.length < 4) throw erro("invalid-argument", "Escreva a rua e o número.");
  } else {
    if (!idOk(d.negocioId)) throw erro("invalid-argument", "Negócio inválido.");
    const ns = await db.doc(`negocios/${d.negocioId}`).get();
    n = ns.exists ? { id: ns.id, ...ns.data() } : null;
    if (!negocioNoAr(n) || !PAGINA[n.tipo]) throw erro("failed-precondition", "Este negócio não está disponível no momento.");
    itens = montarLinhas(n, d.linhas);
    const receb = opcoesRecebimento(n);
    extra.modo = receb.includes(d.modo) ? d.modo : receb[0];
    extra.endereco = txt(d.endereco, 200);
    if (extra.modo === "entrega" && extra.endereco.length < 6) throw erro("invalid-argument", "Informe o endereço de entrega.");
    const pags = pagamentosDe(n);
    extra.pagamento = pags.includes(d.pagamento) ? d.pagamento : pags[0] || "";
    extra.troco = d.troco;
    extra.obs = d.obs;
    extra.cupom = d.cupom;
    const subtotal = itens.reduce((s, l) => s + l.qtd * l.preco, 0);
    const minimo = Number(n.pedidoMinimo) > 0 ? Number(n.pedidoMinimo) : 0;
    if (minimo && subtotal < minimo - 0.009) throw erro("failed-precondition", `O pedido mínimo é ${reaisBR(minimo)}.`);
  }
  const dono = n.donoId;
  if (!idOk(dono)) throw erro("failed-precondition", "Este negócio não está disponível no momento.");
  if (dono === eu) throw erro("failed-precondition", "Esse é o seu próprio negócio.");
  if (await bloqueio(db, eu, dono)) throw erro("permission-denied", "Não é possível fazer pedidos para este negócio.");
  let temPlano = false;
  if (!presente && n.promocao) {
    const pl = await db.doc(`planos/${dono}`).get();
    temPlano = nivelPlano(pl.exists ? pl.data() : null) >= 1;
  }
  const cartao = montarCartao(n, itens, extra, { temPlano, presente });
  const ref = db.collection("pedidos_chat").doc();
  cartao.pedidoChat = ref.id;
  const refLim = db.doc(`servidor_limites/${eu}`), dia = diaBR();
  const refPres = presente ? db.doc(`presentes/${presente.id}`) : null;
  const jaFeito = await db.runTransaction(async (tx) => {
    const [lim, pres] = await Promise.all([tx.get(refLim), refPres ? tx.get(refPres) : null]);
    if (pres) {
      // Outro pedido do mesmo presente ao mesmo tempo: fica o primeiro.
      if (pres.get("status") !== "aceito" || pres.get("para") !== eu) throw erro("failed-precondition", "Este presente não pode virar pedido agora.");
      if (pres.get("pedidoChat")) return pres.get("pedidoChat");
    }
    const ped = lim.exists && lim.get("dia") === dia ? lim.get("ped") || 0 : 0;
    if (ped >= POR_DIA) throw erro("resource-exhausted", "Você chegou ao limite de pedidos de hoje. Tente amanhã.");
    tx.set(refLim, lim.exists && lim.get("dia") === dia ? { ped: ped + 1 } : { dia, ped: 1 }, { merge: lim.exists && lim.get("dia") === dia });
    tx.set(ref, { clienteId: eu, donoId: dono, negocioId: n.id, conversaId: par(eu, dono), cartao, presenteId: presente ? presente.id : null, criadoEm: FieldValue.serverTimestamp() });
    if (pres) tx.update(refPres, { pedidoChat: ref.id });
    return null;
  });
  if (jaFeito) {
    const ja = await db.doc(`pedidos_chat/${jaFeito}`).get();
    return { id: ja.id, cartao: ja.get("cartao") };
  }
  return { id: ref.id, cartao };
}

export async function acaoPedidos(db, auth, d = {}) {
  if (d.acao === "criar") return criar(db, auth, d);
  throw erro("invalid-argument", "Ação desconhecida.");
}
