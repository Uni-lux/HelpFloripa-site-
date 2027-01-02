// =====================================================
// Presentes (presentes.html): enviar e receber presentes.
// Mimo virtual, dinheiro (Pix direto), lanche/produto de um negócio do Help Floripa, corrida ou entrega paga por quem dá.
// Quem recebe aceita ou recusa; quem pode mandar segue a escolha da pessoa (pref_publicas.presentes).
// Parâmetros: ?para=UID (enviar para alguém), ?id=PRESENTE (abrir), ?gorjeta=CORRIDA (gorjeta para quem levou),
// ?negocio=ID (enviar um produto desse negócio), ?aba=enviados.
// =====================================================
import { $, toast, erroAmigavel, fb, eu, dados, iniciarRede, mandarMensagem, montarBarraRede, abrirOpcoes } from "./rede.js?v=290";
import { confirmarHF } from "./confirmar.js?v=33";
import { tipoChavePix } from "./pix.js?v=3";
import { valorBR } from "./valor-br.js?v=1"; // "50.00" era lido como 5000
import { TIPOS_PRESENTE, MIMOS, QUEM_PODE, STATUS_PRESENTE, reaisP, VALOR_MAX_PRESENTE, resumoPresente, proximoPasso } from "./presentes-base.js?v=2";
import { h, botao, ms, dataCurta, avatar, garantirConversa, irPara, abrirTela, semResposta, vazioRede, linha, grupo } from "./entregas-comum.js?v=55";
import { iconeEl, iconePresente, iconeMimo } from "./icones-hf.js?v=4";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";
import { gravarNaRede } from "./gravar-rede.js?v=1";
import { docsPorIds } from "./leituras.js?v=10";
import { EM_BREVE } from "./em-breve.js?v=4";
import { anotarVazia, eraVazia } from "./rapido.js?v=2";
import { chamarFuncao } from "./funcoes.js?v=9";
const OCASIOES = {
  aniversario: ["Aniversário", "Feliz aniversário! Que esse ano seja incrível."],
  namoro: ["Nosso dia", "Mais um dia do nosso fio. Obrigado por estar comigo."],
  amizade: ["Amizade", "Pela nossa amizade, que já virou família."],
  obrigado: ["Obrigado", "Obrigado por tudo. Você fez a diferença."],
  parabens: ["Parabéns", "Parabéns pela conquista! Você merece."],
  melhoras: ["Melhoras", "Melhoras! Estou torcendo por você."],
  porque: ["Só porque sim", "Lembrei de você e quis mandar um carinho."]
};
const TIPOS = ["mimo", "pix", "produto", "vale", "corrida", "entrega"].filter((k) => !(EM_BREVE.corridas && /^(corrida|entrega)$/.test(k)));
const NOME_CURTO = { mimo: "Mimo", pix: "Dinheiro", produto: "Produto", vale: "Vale", corrida: "Corrida", entrega: "Entrega" };
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const NOMES_TIPO_NEG = { servicos: "Freelances", delivery: "Delivery", lojinha: "Shopping", imoveis: "Imóveis", saude: "Saúde", automotivo: "Automotivo" };

const params = new URLSearchParams(location.search);
let aba = params.get("aba") === "enviados" ? "enviados" : "recebidos";
let lista = { recebidos: null, enviados: null }; // null = ainda não chegou
let pararR = null, pararE = null, telaApp = null, quemPode = "", falhou = false;
const corpo = () => $("prCorpo");

(async () => {
  try { await iniciarRede(); }
  catch (e) { corpo().replaceChildren(h("p", "ent-vazio", e.message || "Entre na sua conta.")); return; }
  try { montarBarraRede(""); } catch {}
  $("prEnviar").addEventListener("click", () => abrirEnviar({}));
  document.querySelectorAll("#prAbas [data-aba]").forEach((b) => b.addEventListener("click", () => { if (aba === b.dataset.aba) return; aba = b.dataset.aba; pintar(); telaApp?.ir(0); }));
  telaApp = ligarTelaNativa({ nome: "presentes", topo: () => [document.querySelector("header.topo"), $("prAbas")], pronta: () => falhou || !!lista[aba], blocos: () => [...corpo().children], atualizar: religar, menuDaPagina: abrirOpcoes });
  ouvir();
  fb.getDocFromCache?.(fb.doc(fb.db, "pref_publicas", eu.uid)).then((d) => { if (quemPode) return; const q = d.exists() && d.data().presentes; quemPode = QUEM_PODE[q] ? q : "seguindo"; pintar(); }).catch(() => {});
  lerQuemPode(eu.uid).then((q) => { quemPode = q; pintar(); });
  window.__hfTelaPronta = true;
  if (params.get("aba") === "enviar") abrirEnviar({});
  else if (params.get("gorjeta")) abrirGorjeta(params.get("gorjeta"));
  else if (params.get("para") || params.get("negocio")) abrirEnviar({ para: params.get("para") || "", negocio: params.get("negocio") || "", tipo: params.get("tipo") === "vale" ? "vale" : "" });
  if (params.get("id")) abrirPresente(params.get("id"));
})();

const provisoria = {}, semRede = {}; // a cópia do aparelho veio vazia e o servidor não respondeu
function religar() { pararR?.(); pararE?.(); ouvir(); }
window.addEventListener("online", () => setTimeout(() => { if (semRede.recebidos || semRede.enviados) religar(); }, 1500));
function ouvir() {
  falhou = false;
  const col = fb.collection(fb.db, "presentes");
  // includeMetadataChanges: a lista que esvazia avisa quando a resposta é mesmo do servidor (ficava em "não deu para carregar").
  // O servidor já tinha respondido "vazia": abre assim e confere por trás (rapido.js). Sem resposta em 5 s, diz que não carregou.
  const kv = (k) => `presentes-${k}-${eu.uid}`;
  for (const k of ["recebidos", "enviados"]) if (!lista[k] && navigator.onLine !== false && eraVazia(kv(k), 3 * 864e5)) { lista[k] = []; provisoria[k] = true; }
  if (lista[aba]) pintar();
  const espera = {}, tratar = (k) => (s) => {
    clearTimeout(espera[k]);
    if (!s.metadata.fromCache) anotarVazia(kv(k), !s.docs.length);
    if (semResposta(s) && (!lista[k] || provisoria[k]) && navigator.onLine !== false && !espera[k]) { espera[k] = setTimeout(() => tratar(k)(s), 5000); return; } // vazia e ainda sem o servidor: espera um pouco
    provisoria[k] = false; semRede[k] = semResposta(s); if (lista[k] && !s.docChanges().length && lista[k].length) return; lista[k] = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm)); pintar(); };
  const erro = () => { falhou = true; corpo().replaceChildren(vazioRede("Não deu para carregar os presentes.", religar)); telaApp?.mudou(0); };
  pararR = fb.onSnapshot(fb.query(col, fb.where("para", "==", eu.uid), fb.limit(80)), { includeMetadataChanges: true }, tratar("recebidos"), erro);
  pararE = fb.onSnapshot(fb.query(col, fb.where("de", "==", eu.uid), fb.limit(80)), { includeMetadataChanges: true }, tratar("enviados"), erro);
}

const nome1 = (n, reserva = "alguém") => String(n || "").trim().split(/\s+/)[0] || reserva;
function pintar() {
  const pend = (lista.recebidos || []).filter((p) => p.status === "pendente").length;
  document.querySelectorAll("#prAbas [data-aba]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === aba)));
  $("prN").textContent = pend ? String(pend) : "";
  const l = lista[aba]; if (!l || falhou) return;
  const c = document.createDocumentFragment();
  if (!l.length && semRede[aba]) c.appendChild(vazioRede("Não deu para carregar. Confira a internet.", religar));
  else if (!l.length) {
    const v = h("div", "ent-vazio pr-vazio");
    v.append(iconeEl("presente", { tam: 34 }), h("b", null, aba === "recebidos" ? "Nenhum presente ainda" : "Você ainda não enviou presentes"), botao("Enviar um presente", "ent-mini", () => abrirEnviar({})));
    c.appendChild(v);
  } else {
    // Primeiro o que ainda espera resposta.
    const agora = l.filter((p) => p.status === "pendente"), resto = l.filter((p) => p.status !== "pendente");
    const bloco = (titulo, itens) => { if (itens.length) c.append(h("h3", "pr-sec", titulo), ...itens.map(linhaPresente)); };
    bloco(aba === "recebidos" ? "Esperando você" : "Esperando resposta", agora);
    if (agora.length) bloco("Anteriores", resto); else c.append(...resto.map(linhaPresente));
  }
  if (aba === "recebidos" && quemPode) { const q = linha("Quem pode me enviar", QUEM_CURTO[quemPode] || QUEM_CURTO.seguindo, escolherQuemPode, { id: "prQuem" }); q.classList.add("pr-quem"); c.appendChild(q); }
  corpo().replaceChildren(c); telaApp?.mudou(0);
}
function linhaPresente(p) {
  const recebi = p.para === eu.uid, st = STATUS_PRESENTE[p.status] || ["", ""], falta = p.status === "pendente" && recebi;
  const b = h("button", "pr-linha"); b.type = "button"; b.dataset.presente = p.id;
  const t = h("span", "pr-tx");
  t.append(h("b", null, resumoPresente(p)), h("small", null, `${recebi ? "De" : "Para"} ${nome1(recebi ? p.deNome : p.paraNome)} · ${dataCurta(p.criadoEm)}`));
  if (p.mensagem) t.appendChild(h("small", "pr-msg", p.mensagem));
  b.append(iconeEl(iconePresente(p)[0], { tam: 22, fundo: true }), t);
  if (falta) b.appendChild(h("span", "ent-mini", "Ver")); // só quando falta a pessoa fazer algo
  else if (p.status !== "pendente") b.appendChild(h("span", "pr-st " + st[1], st[0]));
  b.addEventListener("click", () => abrirPresente(p.id));
  return b;
}

// ---------- quem pode me mandar presentes ----------
const QUEM_CURTO = { todos: "Todo mundo", seguindo: "Quem eu sigo", vinculos: "Só minhas conexões", ninguem: "Ninguém" };
async function lerQuemPode(uid) {
  try { const d = await fb.getDoc(fb.doc(fb.db, "pref_publicas", uid)); return (d.exists() && QUEM_PODE[d.data().presentes] && d.data().presentes) || "seguindo"; } catch { return "seguindo"; }
}
function escolherQuemPode() {
  abrirOpcoes("Quem pode me enviar", Object.entries(QUEM_CURTO).map(([k, nome]) => ({ rotulo: k === "seguindo" ? "Quem eu sigo e minhas conexões" : nome, marcado: k === quemPode, fn: async () => {
    try {
      await gravarNaRede(() => fb.setDoc(fb.doc(fb.db, "pref_publicas", eu.uid), { presentes: k, atualizadoEm: fb.serverTimestamp() }, { merge: true }), toast);
      quemPode = k; pintar(); toast("Salvo");
    } catch (e) { toast(e?.semRede ? e.message : "Não foi possível salvar: " + erroAmigavel(e)); }
  } })), "Você sempre pode recusar. Quem envia nunca vê o seu endereço.");
}
// A pessoa aceita presentes de mim? (a mesma conta das regras; a regra confere de novo)
async function podeMandarPara(uid) {
  const q = await lerQuemPode(uid);
  if (q === "todos") return { ok: true };
  if (q === "ninguem") return { ok: false, motivo: "não recebe presentes" };
  const ids = [eu.uid, uid].sort();
  const [v, r] = await Promise.all([
    fb.getDoc(fb.doc(fb.db, "vinculos", `${ids[0]}_${ids[1]}`)).catch(() => null),
    fb.getDoc(fb.doc(fb.db, "relacoes", `${uid}_${eu.uid}`)).catch(() => null)
  ]);
  const social = !!v?.exists() && v.data().status === "aceito";
  if (social) return { ok: true };
  if (q === "seguindo" && r?.exists()) return { ok: true };
  return { ok: false, motivo: q === "vinculos" ? "só recebe presentes de quem está no Social dela" : "só recebe presentes de quem ela segue" };
}

// ---------- enviar ----------
async function perfil(uid) {
  try { const p = await fb.getDoc(fb.doc(fb.db, "perfis_publicos", uid)); return p.exists() ? { uid, ...p.data() } : null; } catch { return null; }
}
async function abrirEnviar({ para = "", negocio = "", tipo = "", corridaId = "", valor = 0 }) {
  const { corpo: c, fechar, folha } = abrirTela(corridaId ? "Dar uma gorjeta" : "Enviar um presente");
  folha.classList.add("pr-folha", "ent");
  // Já começa no mimo (o mais simples): falta só a pessoa.
  const S = { para: null, tipo: tipo || (negocio ? "produto" : "mimo"), mimo: "coracao", valor: valor || 0, negocio: null, qtd: {}, mensagem: "", corridaId };
  const passoPara = h("div"), passoTipo = h("div"), passoDetalhe = h("div"), passoMsg = h("div"), pe = h("div", "ent-pe");
  const resumo = h("p", "pr-resumo"), enviar = botao("Enviar", "ent-btn", () => mandar());
  resumo.id = "prResumo"; enviar.id = "prMandar"; pe.append(resumo, enviar);
  c.append(passoPara, passoTipo, passoDetalhe, passoMsg, pe);
  let pronto = false;
  const atualizar = () => {
    let falta = !S.para ? "Escolha para quem" : S.bloqueio ? "Não dá para enviar" : "";
    if (!falta && ["pix", "corrida", "entrega"].includes(S.tipo) && !(S.valor >= 1)) falta = "Escolha o valor";
    if (!falta && S.tipo === "produto" && !Object.values(S.qtd).some((q) => q > 0)) falta = "Escolha os itens";
    if (!falta && S.tipo === "vale" && !S.negocio) falta = "Escolha o negócio";
    if (!falta && S.tipo === "vale" && !(S.valor >= 1)) falta = "Escolha o valor";
    enviar.disabled = !!falta;
    enviar.textContent = falta || (corridaId ? "Enviar gorjeta" : `Enviar para ${nome1(S.para.nome, "a pessoa")}`);
    const n = Object.values(S.qtd).reduce((s, q) => s + q, 0);
    resumo.textContent = S.bloqueio || falta ? "" : [corridaId ? "Gorjeta" : S.tipo === "mimo" ? MIMOS[S.mimo]?.[1] : S.tipo === "produto" ? `${n} ${n === 1 ? "item" : "itens"} de ${S.negocio?.nome || "loja"}` : S.tipo === "vale" ? `Vale em ${S.negocio.nome || "negócio"}` : TIPOS_PRESENTE[S.tipo]?.nome,
      S.valor >= 1 && S.tipo !== "mimo" ? `${S.tipo === "corrida" || S.tipo === "entrega" ? "até " : ""}${reaisP(S.valor)}` : ""].filter(Boolean).join(" · ");
  };
  const mexeu = () => { if (pronto) folha.marcarMexido?.(); };
  const cartaoDe = (foto, nome, sub, trocar, rotulo) => {
    const b = h("div", "pr-escolhido"), av = h("span", "avatar"); avatar(av, foto, nome);
    const tx = h("span", "pr-tx"); tx.append(h("b", null, nome), h("small", null, sub)); b.append(av, tx);
    if (trocar) { const x = botao("Trocar", "pr-trocar", trocar); x.setAttribute("aria-label", rotulo); b.appendChild(x); }
    return b;
  };
  // 1) Para quem
  const pintarPara = () => {
    passoPara.replaceChildren(h("h3", null, "Para"));
    if (S.para) {
      passoPara.appendChild(cartaoDe(S.para.fotoPerfil, S.para.nome || "Pessoa", S.para.nickname ? "@" + S.para.nickname : "", corridaId ? null : () => { S.para = null; S.bloqueio = ""; pintarPara(); atualizar(); }, "Trocar a pessoa"));
      if (S.bloqueio) passoPara.appendChild(h("p", "pr-aviso", S.bloqueio));
      return;
    }
    const campo = h("input", "pr-campo"); campo.type = "search"; campo.placeholder = "Nome de quem você segue ou @"; campo.id = "prBusca"; campo.autocomplete = "off"; campo.setAttribute("aria-label", "Para quem"); campo.autocapitalize = "none";
    const res = h("div", "pr-res"), fila = h("div", "pr-pessoas"); passoPara.append(campo, res, fila);
    let sigo = [], vez = 0, tm = 0;
    const achado = (p) => {
      const b = h("button", "ent-res"); b.type = "button"; b.dataset.achado = p.uid; const i = h("span", "ic"); avatar(i, p.fotoPerfil, p.nome);
      const tx = h("span"); tx.append(h("b", null, p.nome || "Pessoa"), h("small", null, p.nickname ? "@" + p.nickname : "")); b.append(i, tx); b.addEventListener("click", () => escolherPara(p)); return b;
    };
    // Pessoas que eu sigo
    fb.getDocs(fb.query(fb.collection(fb.db, "relacoes"), fb.where("seguidorId", "==", eu.uid), fb.limit(60))).then(async (s) => {
      const ids = s.docs.map((d) => d.data().alvoId), m = await docsPorIds(fb, "perfis_publicos", ids, 30 * 60000);
      sigo = ids.map((uid) => ({ uid, ...(m.get?.(uid) || {}) })).filter((p) => p.nome);
      if (S.para) return;
      fila.replaceChildren(...sigo.slice(0, 24).map((p) => { const b = h("button", "pr-pessoa"); b.type = "button"; const av = h("span", "avatar"); avatar(av, p.fotoPerfil, p.nome); b.append(av, h("small", null, nome1(p.nome))); b.addEventListener("click", () => escolherPara(p)); return b; }));
      if (campo.value) buscar();
    }).catch(() => {});
    const buscar = () => {
      clearTimeout(tm); const eu1 = ++vez, q = campo.value.trim(), nick = q.replace(/^@/, "").toLowerCase(), t = semAcento(nick);
      fila.hidden = !!q; if (!q) { res.replaceChildren(); return; }
      const meus = sigo.filter((p) => semAcento(p.nome).includes(t) || String(p.nickname || "").includes(nick)).slice(0, 6);
      res.replaceChildren(...meus.map(achado));
      if (!/^[a-z0-9._]{3,20}$/.test(nick)) { if (!meus.length) res.appendChild(h("p", "pr-aviso", "Escreva o @ da pessoa.")); return; }
      tm = setTimeout(async () => { // o @ de quem você não segue
        let p = null, uid = "", erro = false;
        try { const n = await fb.getDoc(fb.doc(fb.db, "nicknames", nick)); uid = n.exists() ? n.data().uid : ""; p = uid && uid !== eu.uid ? await perfil(uid) : null; } catch { erro = true; }
        if (eu1 !== vez || S.para) return;
        if (p && !meus.some((x) => x.uid === uid)) res.prepend(achado(p));
        else if (!p && !meus.length) res.replaceChildren(h("p", "pr-aviso", erro ? "Não deu para procurar. Confira a internet." : uid === eu.uid ? "Esse é você." : `Ninguém com o @${nick}.`));
      }, 350);
    };
    campo.addEventListener("input", buscar);
  };
  const escolherPara = async (p) => {
    S.para = p; S.bloqueio = ""; mexeu(); pintarPara(); atualizar();
    if (corridaId) return;
    const r = await podeMandarPara(p.uid); if (S.para !== p) return;
    if (!r.ok) { S.bloqueio = `${nome1(p.nome, "A pessoa")} ${r.motivo}.`; pintarPara(); atualizar(); }
  };
  // 2) O presente
  const pintarTipo = () => {
    if (corridaId) return;
    const g = h("div", "pr-tipos"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", "O presente");
    for (const k of TIPOS) {
      const b = h("button", "pr-tipo"); b.type = "button"; b.dataset.tipo = k; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(S.tipo === k));
      b.append(iconeEl(k === "mimo" ? "coracao" : iconePresente({ tipo: k })[0], { tam: 22 }), h("span", null, NOME_CURTO[k]));
      b.addEventListener("click", () => { if (S.tipo === k) return; S.negocio = null; S.qtd = {}; S.valor = 0; S.tipo = k; mexeu(); g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-checked", String(x === b))); pintarDetalhe(); atualizar(); });
      g.appendChild(b);
    }
    passoTipo.replaceChildren(h("h3", null, "Presente"), g);
  };
  // 3) Detalhe
  const chipsValor = (valores) => {
    const chips = h("div", "ent-chips pr-valores");
    const campo = h("input"); campo.inputMode = "decimal"; campo.placeholder = "Outro"; campo.id = "prValor"; campo.className = "pr-valor"; campo.setAttribute("aria-label", "Outro valor em reais");
    const marcar = (b) => chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    valores.forEach((v) => { const b = h("button", "ent-chip", `R$\u00a0${v}`); b.type = "button"; b.setAttribute("aria-pressed", String(S.valor === v)); b.addEventListener("click", () => { S.valor = v; campo.value = ""; marcar(b); mexeu(); atualizar(); }); chips.appendChild(b); });
    if (S.valor && !valores.includes(S.valor)) campo.value = String(S.valor).replace(".", ",");
    campo.addEventListener("input", () => { const v = valorBR(campo.value); S.valor = Number.isFinite(v) ? Math.min(VALOR_MAX_PRESENTE, Math.round(v * 100) / 100) : 0; marcar(null); atualizar(); });
    const lv = h("label", "pr-valor-box"); lv.append(h("span", null, "R$"), campo); chips.appendChild(lv);
    return chips;
  };
  const nota = (t) => h("p", "pr-nota", t);
  let vezDet = 0;
  const pintarDetalhe = () => {
    const vez = ++vezDet; passoDetalhe.replaceChildren();
    if (S.tipo === "mimo") {
      const g = h("div", "pr-mimos");
      for (const [k, [, nome]] of Object.entries(MIMOS)) {
        const b = h("button", "pr-mimo"); b.type = "button"; b.dataset.mimo = k; b.setAttribute("aria-pressed", String(S.mimo === k)); b.setAttribute("aria-label", nome);
        b.append(iconeEl(iconeMimo(k)[0], { tam: 26 }), h("small", null, nome.replace(/^Uma? /, "").replace(/^./, (x) => x.toUpperCase())));
        b.addEventListener("click", () => { S.mimo = k; g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); mexeu(); atualizar(); });
        g.appendChild(b);
      }
      passoDetalhe.appendChild(g);
    } else if (S.tipo === "pix") passoDetalhe.append(h("h3", null, corridaId ? "Valor da gorjeta" : "Quanto"), chipsValor(corridaId ? [3, 5, 10, 20] : [10, 20, 50, 100]), nota("Quando a pessoa aceitar, ela manda a chave Pix e você paga pelo seu banco."));
    else if (S.tipo === "corrida" || S.tipo === "entrega") passoDetalhe.append(h("h3", null, "Valor máximo"), chipsValor([20, 30, 50, 100]), nota(`A pessoa pede a ${S.tipo} quando quiser e você paga direto a quem levar.`));
    else if (S.negocio) S.tipo === "vale" ? pintarVale() : pintarItens();
    else pintarBuscaNeg(vez);
  };
  const pintarBuscaNeg = async (vez) => {
    const vale = S.tipo === "vale", campo = h("input", "pr-campo"); campo.type = "search"; campo.placeholder = vale ? "Nome, área ou cidade" : "Nome da loja ou do delivery"; campo.id = "prLoja"; campo.setAttribute("aria-label", vale ? "Procurar negócio" : "Procurar loja");
    const res = h("div", "pr-res"); passoDetalhe.append(h("h3", null, vale ? "Em qual negócio" : "De qual loja"), campo, res); res.appendChild(h("p", "pr-aviso", "Carregando..."));
    let todos = [], erro = false;
    try {
      const col = fb.collection(fb.db, "negocios"), s = await fb.getDocs(vale ? fb.query(col, fb.limit(200)) : fb.query(col, fb.where("tipo", "in", ["delivery", "lojinha"]), fb.limit(120)));
      erro = semResposta(s);
      todos = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((n) => n.nome && (vale || (Array.isArray(n.itens) && n.itens.some((i) => Number(i.preco) > 0))) && !(n.ocultoAte && ms(n.ocultoAte) > Date.now()) && n.donoId !== eu.uid);
      if (negocio && !todos.some((x) => x.id === negocio)) { try { const d = await fb.getDoc(fb.doc(fb.db, "negocios", negocio)); if (d.exists() && d.data().nome) todos.unshift({ id: d.id, ...d.data() }); } catch {} }
    } catch { erro = true; }
    if (vez !== vezDet) return; // trocou de presente enquanto carregava
    const mostrar = () => {
      const q = semAcento(campo.value.trim()), l = todos.filter((n) => !q || semAcento([n.nome, n.categoria, n.categoriaPersonalizada, n.cidade, n.bairro].filter(Boolean).join(" ")).includes(q)).slice(0, 12);
      if (!l.length) { res.replaceChildren(erro ? vazioRede("Não deu para carregar.", pintarDetalhe) : h("p", "pr-aviso", todos.length ? "Nada com esse nome." : vale ? "Nenhum negócio ainda." : "Nenhuma loja com produtos ainda.")); return; }
      res.replaceChildren(...l.map((n) => {
        const b = h("button", "ent-res"); b.type = "button"; b.dataset.loja = n.id; const i = h("span", "ic"); avatar(i, n.foto, n.nome);
        const tx = h("span"); tx.append(h("b", null, n.nome), h("small", null, [NOMES_TIPO_NEG[n.tipo] || "Negócio", n.cidade].filter(Boolean).join(" · "))); b.append(i, tx);
        b.addEventListener("click", () => { S.negocio = n; S.qtd = {}; mexeu(); pintarDetalhe(); atualizar(); }); return b;
      }));
    };
    campo.addEventListener("input", mostrar);
    const n = negocio && todos.find((x) => x.id === negocio);
    if (n) { S.negocio = n; negocio = ""; pintarDetalhe(); atualizar(); } else mostrar();
  };
  const cabNeg = () => cartaoDe(S.negocio.foto, S.negocio.nome, [NOMES_TIPO_NEG[S.negocio.tipo] || "Negócio", S.negocio.cidade].filter(Boolean).join(" · "), () => { S.negocio = null; S.qtd = {}; S.valor = 0; pintarDetalhe(); atualizar(); }, "Trocar de negócio");
  const pintarVale = () => passoDetalhe.append(h("h3", null, "Em qual negócio"), cabNeg(), h("h3", null, "Valor"), chipsValor([30, 50, 100, 200]), nota("A pessoa usa pelo Mensagens e você paga direto ao negócio."));
  const pintarItens = () => {
    const n = S.negocio, itens = h("div", "pr-itens"), total = h("p", "pr-total"); total.setAttribute("role", "status");
    const somar = () => { const t = n.itens.reduce((s, i, k) => s + (S.qtd[k] || 0) * (Number(i.preco) || 0), 0); S.valor = Math.round(t * 100) / 100; total.textContent = t ? `Total ${reaisP(t)} + entrega, se houver` : ""; atualizar(); };
    n.itens.forEach((it, k) => {
      if (!(Number(it.preco) > 0) || it.disponivel === false) return;
      const lin = h("div", "pr-item-l"), tx = h("span", "pr-tx"); tx.append(h("b", null, it.nome || "Item"), h("small", null, reaisP(it.preco)));
      const ctl = h("div", "pr-qtd"), menos = botao("−", ""), q = h("strong", null, ""), mais = botao("+", ""); menos.setAttribute("aria-label", `Menos ${it.nome || "item"}`); mais.setAttribute("aria-label", `Mais ${it.nome || "item"}`); mais.dataset.item = String(k);
      const ver = () => { q.textContent = S.qtd[k] ? String(S.qtd[k]) : ""; menos.hidden = q.hidden = !S.qtd[k]; };
      const mudar = (d) => { const antes = S.qtd[k] || 0; S.qtd[k] = Math.max(0, Math.min(9, antes + d)); if (Object.values(S.qtd).filter((v) => v > 0).length > 10) { S.qtd[k] = antes; toast("Até 10 itens diferentes."); } mexeu(); ver(); somar(); };
      menos.addEventListener("click", () => mudar(-1)); mais.addEventListener("click", () => mudar(1)); ver();
      ctl.append(menos, q, mais); lin.append(tx, ctl); itens.appendChild(lin);
    });
    passoDetalhe.append(h("h3", null, "De qual loja"), cabNeg(), itens, total, nota("A pessoa escolhe onde receber (você não vê o endereço) e você paga direto à loja."));
    somar();
  };
  // 4) Recado, com frases prontas por ocasião (vão só no texto; a pessoa muda como quiser)
  const area = h("textarea", "pr-campo"); area.maxLength = 300; area.placeholder = "Escreva um recado"; area.id = "prMensagem"; area.rows = 3; area.setAttribute("aria-label", "Recado");
  area.addEventListener("input", () => (S.mensagem = area.value));
  const sugeridos = Object.values(OCASIOES).map((o) => o[1]), ocs = h("div", "pr-ocasioes"); ocs.setAttribute("role", "group"); ocs.setAttribute("aria-label", "Ocasião"); ocs.dataset.semDeslizar = "";
  const marcarOc = (k) => ocs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ocasiao === k)));
  for (const [k, [nome, recado]] of Object.entries(OCASIOES)) {
    const b = h("button", "ent-chip", nome); b.type = "button"; b.dataset.ocasiao = k; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { if (area.value.trim() && !sugeridos.includes(area.value.trim())) { toast("Apague o seu recado para usar este."); return; } area.value = S.mensagem = recado; marcarOc(k); mexeu(); });
    ocs.appendChild(b);
  }
  passoMsg.append(h("h3", null, "Recado (opcional)")); if (!corridaId) passoMsg.appendChild(ocs); passoMsg.appendChild(area);
  const oc = params.get("ocasiao");
  if (Object.hasOwn(OCASIOES, oc || "") && !corridaId) { area.value = S.mensagem = OCASIOES[oc][1]; marcarOc(oc); }

  // Pelo servidor (função "presentes", 09/12/2026): ele confere quem pode mandar, o negócio e o preço de cada item
  // pelo cardápio (aqui vai só qual item e quantos).
  async function mandar() {
    if (enviar.disabled) return;
    enviar.disabled = true; enviar.textContent = "Enviando...";
    const dadosP = { para: S.para.uid, tipo: S.tipo, mensagem: S.mensagem.trim().slice(0, 300) };
    if (S.tipo === "mimo") dadosP.mimo = S.mimo;
    else if (S.tipo !== "produto") dadosP.valor = Math.min(VALOR_MAX_PRESENTE, S.valor);
    if (S.tipo === "vale" || S.tipo === "produto") dadosP.negocioId = S.negocio.id;
    if (S.tipo === "produto") dadosP.itens = Object.entries(S.qtd).filter(([, q]) => q > 0).map(([i, qtd]) => ({ i: Number(i), qtd })).slice(0, 10);
    if (S.corridaId) dadosP.corridaId = S.corridaId;
    try {
      const r = await chamarFuncao("presentes", "enviar", dadosP);
      await mandarMensagem(S.para.uid, { tipoArquivo: "cartao", cartao: { tipo: "presente", id: r.id, ptipo: S.tipo, resumo: r.resumo, emoji: r.emoji } }, `${corridaId ? "Gorjeta" : "Presente"}: ${r.resumo}`).catch(() => {});
      toast(corridaId ? "Gorjeta enviada!" : "Presente enviado! Agora é só esperar a resposta.");
      fechar(); aba = "enviados"; pintar();
    } catch (e) {
      enviar.disabled = false; atualizar();
      toast("Não foi possível enviar: " + (e?.message || erroAmigavel(e)));
    }
  }

  pintarPara(); pintarTipo(); pintarDetalhe(); atualizar();
  if (para && para !== eu.uid) { const p = await perfil(para); if (p) await escolherPara(p); }
  pronto = true;
}
async function abrirGorjeta(corridaId) {
  if (EM_BREVE.corridas) { toast("Corridas e entregas chegam na próxima atualização."); return; }
  try {
    const c = await fb.getDoc(fb.doc(fb.db, "corridas", corridaId));
    if (!c.exists() || c.data().clienteId !== eu.uid || c.data().status !== "concluida") { toast("Gorjeta só depois de uma entrega ou corrida concluída."); return; }
    abrirEnviar({ para: c.data().entregadorId, tipo: "pix", corridaId });
  } catch { toast("Não foi possível abrir."); }
}

// ---------- ver e responder ----------
async function abrirPresente(id) {
  const { corpo: c, fechar, folha } = abrirTela("Presente"); folha.classList.add("pr-folha", "ent"); c.classList.add("pr-ver");
  let parar = null, ocupado = false;
  c.appendChild(h("p", "pr-aviso", "Carregando..."));
  const pintarUm = (p, erro) => {
    c.replaceChildren();
    if (!p) { c.appendChild(h("p", "ent-vazio", erro ? "Não deu para abrir. Confira a internet." : "Presente não encontrado.")); return; }
    const recebi = p.para === eu.uid, outro = nome1(recebi ? p.deNome : p.paraNome, "a pessoa"), st = STATUS_PRESENTE[p.status] || ["", ""];
    const cart = h("div", "pr-cartao");
    cart.append(iconeEl(iconePresente(p)[0], { tam: 40, fundo: true, redondo: true }), h("h2", null, resumoPresente(p)), h("small", null, `${recebi ? "De" : "Para"} ${(recebi ? p.deNome : p.paraNome) || outro} · ${dataCurta(p.criadoEm)}`));
    if (p.mensagem) cart.appendChild(h("p", "pr-cartao-msg", p.mensagem));
    c.appendChild(cart);
    if (p.tipo === "produto" && p.itens?.length) {
      const r = h("div", "pr-itens");
      p.itens.forEach((i) => { const d = h("div", "pr-item-l"); d.append(h("span", null, `${i.qtd}× ${i.nome}`), h("b", null, reaisP(i.qtd * i.preco))); r.appendChild(d); });
      c.appendChild(r);
    }
    const passo = proximoPasso(p, recebi), acabou = /^(recusado|cancelado|concluido)$/.test(p.status);
    c.appendChild(h("p", "pr-passo" + (acabou ? " " + st[1] : ""), acabou || !passo ? st[0] : passo));
    if (recebi && p.status === "pendente") c.lastChild.remove(); // os botões já dizem
    const pe = h("div", "ent-pe"), mais = [];
    // Cada mudança passa pelo servidor (função "presentes"): responder, cancelar, usar e concluir.
    const mudar = async (acao, dadosA, ok) => {
      if (ocupado) return false; ocupado = true; pe.querySelectorAll("button").forEach((b) => (b.disabled = true));
      try { await chamarFuncao("presentes", acao, { id: p.id, ...dadosA }); if (ok) toast(ok); return true; }
      catch (e) { toast("Não foi possível: " + (e?.message || erroAmigavel(e))); return false; }
      finally { ocupado = false; pe.querySelectorAll("button").forEach((b) => (b.disabled = false)); }
    };
    const principal = (t, fn) => pe.appendChild(botao(t, "ent-btn", fn)), segundo = (t, fn) => pe.appendChild(botao(t, "ent-btn sec", fn));
    if (p.status === "pendente") {
      if (recebi) {
        principal("Aceitar", () => mudar("responder", { aceitar: true }, "Presente aceito!"));
        segundo("Recusar", () => confirmarHF({ titulo: "Recusar o presente?", texto: `${outro} vê que você recusou.`, ok: "Recusar", icone: "alerta", aoConfirmar: () => mudar("responder", { aceitar: false }, "Presente recusado") }));
      } else mais.push(linha("Desistir do presente", "", () => confirmarHF({ titulo: "Desistir do presente?", texto: `${outro} não vai mais poder aceitar.`, ok: "Desistir", icone: "alerta", aoConfirmar: () => mudar("cancelar", {}, "Presente cancelado") }), { perigo: true }));
    }
    if (p.status === "aceito") {
      if (recebi && p.tipo === "pix") principal("Mandar minha chave Pix", () => mandarChavePix(p));
      if (recebi && p.tipo === "produto") principal("Escolher onde receber", () => pedirNaLoja(p));
      if (recebi && p.tipo === "vale") principal("Usar o vale", () => usarVale(p, mudar));
      if (recebi && (p.tipo === "corrida" || p.tipo === "entrega")) principal(p.tipo === "corrida" ? "Pedir a corrida" : "Pedir a entrega", () => irPara(`entregas.html?presente=${encodeURIComponent(p.id)}`));
      if (p.tipo === "pix") segundo(recebi ? "Já recebi" : "Já paguei", () => mudar("concluir", {}, "Pronto!"));
    }
    if (p.status === "usado") {
      if ((p.tipo === "corrida" || p.tipo === "entrega") && p.corridaId) principal("Acompanhar no mapa", () => irPara(`entregas.html?id=${encodeURIComponent(p.corridaId)}`));
      if ((p.tipo === "produto" && !recebi) || p.tipo === "vale") principal(`Falar com ${p.tipo === "vale" ? "o negócio" : "a loja"}`, () => abrirConversaCom(p.donoId));
      segundo("Marcar como concluído", () => mudar("concluir", {}, "Pronto!"));
    }
    c.appendChild(grupo(linha(`Conversar com ${outro}`, "", () => abrirConversaCom(recebi ? p.de : p.para)), ...mais));
    if (pe.childElementCount) c.appendChild(pe);
  };
  parar = fb.onSnapshot(fb.doc(fb.db, "presentes", id), (s) => pintarUm(s.exists() ? { id: s.id, ...s.data() } : null, s.metadata?.fromCache), (e) => pintarUm(null, e?.code !== "permission-denied"));
  folha.addEventListener("fechada", () => parar?.());
}
// Usar o vale: manda o cartão do presente para o negócio no Mensagens (ele vê quem deu e o valor) e marca como usado.
async function usarVale(p, mudar) {
  if (!(await confirmarHF({ titulo: "Usar o vale agora?", texto: `${p.negocioNome || "O negócio"} recebe o vale de ${reaisP(p.valor)} no Mensagens para combinar com você.`, ok: "Usar o vale", icone: "check", cor: "normal" }))) return;
  // Marca como usado ANTES (o servidor recusa usar duas vezes) e depois manda o cartão para o negócio.
  if (!(await mudar("usar", {}, "Vale enviado ao negócio. Combine por lá!"))) return;
  try {
    let tipoNeg = ""; try { tipoNeg = (await fb.getDoc(fb.doc(fb.db, "negocios", p.negocioId))).data()?.tipo || ""; } catch {}
    await mandarMensagem(p.donoId, { tipoArquivo: "cartao", cartao: { tipo: "presente", id: p.id, ptipo: "vale", resumo: resumoPresente(p).slice(0, 80), emoji: "🎟️", acao: "usar", deNome: String(p.deNome || "").slice(0, 80) } },
      `Vale-presente de ${reaisP(p.valor)} (de ${(p.deNome || "alguém").split(" ")[0]})`, tipoNeg ? { contexto: { tipo: tipoNeg, titulo: `Vale-presente · ${p.negocioNome || "Negócio"}`.slice(0, 80) } } : undefined).catch(() => {});
    abrirConversaCom(p.donoId);
  } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); }
}
async function abrirConversaCom(uid) {
  try { const id = await garantirConversa(fb, eu.uid, uid, "", true); const m = await import("./chat-gaveta.js?v=6"); m.abrirChat(`mensagens.html?conversa=${encodeURIComponent(id)}`); }
  catch (e) { toast("Não foi possível abrir a conversa: " + erroAmigavel(e)); }
}
// Dinheiro: quem recebe manda um cartão de Pix no chat de quem deu (com o valor do presente).
async function mandarChavePix(p) {
  let salvo = {};
  try { salvo = (await fb.getDoc(fb.doc(fb.db, "usuarios", eu.uid))).data()?.pix || {}; } catch {}
  const { corpo: c, fechar, folha } = abrirTela("Receber por Pix"); folha.classList.add("pr-folha", "ent");
  c.appendChild(h("p", "pr-nota", `${nome1(p.deNome, "A pessoa")} recebe no chat um cartão de Pix de ${reaisP(p.valor)}.`));
  const iChave = campoForm(c, "Chave Pix", salvo.chave, "prChave");
  const tipoTx = h("small", "pr-nota", ""); iChave.after(tipoTx);
  const pintarTipo = () => { const t = tipoChavePix(iChave.value); tipoTx.textContent = !iChave.value.trim() ? "" : t ? t.tipo : "Chave inválida: confira os números."; };
  iChave.addEventListener("input", pintarTipo); pintarTipo();
  const iNome = campoForm(c, "Seu nome no banco", salvo.nome || dados.nome, "prNomePix");
  const iCid = campoForm(c, "Cidade", salvo.cidade || dados.cidade, "prCidPix");
  const pe = h("div", "ent-pe"), bt = botao("Mandar no chat", "ent-btn", async () => {
    const tk = tipoChavePix(iChave.value);
    if (!tk) { toast("Confira a chave Pix."); iChave.focus(); return; }
    bt.disabled = true;
    try {
      await mandarMensagem(p.de, { tipoArquivo: "cartao", cartao: { tipo: "pix", chave: tk.chave, tipoChave: tk.tipo, nome: iNome.value.trim().slice(0, 60), cidade: iCid.value.trim().slice(0, 40), valor: Number(p.valor) || null, descricao: "Presente" } }, `Pix: ${reaisP(p.valor)}`);
      fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { pix: { chave: tk.chave, nome: iNome.value.trim().slice(0, 60), cidade: iCid.value.trim().slice(0, 40) } }, { merge: true }).catch(() => {});
      toast("Chave enviada no chat"); fechar();
    } catch (e) { bt.disabled = false; toast("Não foi possível enviar: " + erroAmigavel(e)); }
  });
  pe.appendChild(bt); c.appendChild(pe);
}
const campoForm = (c, rot, v, id, max = 120) => { const l = h("label", "ent-campo"), i = h("input", "pr-campo"); i.value = v || ""; i.id = id; i.maxLength = max; l.append(h("span", null, rot), i); c.appendChild(l); return i; };
// Produto: quem recebe escolhe onde receber; o pedido vai como cartão de pedido para a loja (só a loja vê o endereço).
async function pedirNaLoja(p) {
  const { corpo: c, fechar, folha } = abrirTela("Onde receber"); folha.classList.add("pr-folha", "ent");
  c.appendChild(h("p", "pr-nota", `O endereço vai só para ${p.negocioNome || "a loja"}. ${nome1(p.deNome, "Quem enviou")} não vê.`));
  const iRua = campoForm(c, "Rua e número", [dados.rua, dados.numero].filter(Boolean).join(", "), "prRua");
  const iBairro = campoForm(c, "Bairro", dados.bairro, "prBairro", 60);
  const iCid = campoForm(c, "Cidade", dados.cidade, "prCidade", 60);
  const iRef = campoForm(c, "Complemento", dados.complemento, "prRef", 100);
  const bt = botao("Enviar para a loja", "ent-btn", async () => {
    if (iRua.value.trim().length < 4) { toast("Escreva a rua e o número."); iRua.focus(); return; }
    bt.disabled = true;
    const endereco = [iRua.value.trim(), iBairro.value.trim(), iCid.value.trim(), iRef.value.trim()].filter(Boolean).join(" · ").slice(0, 200);
    // O cartão do pedido é montado pelo servidor (função "pedidos") com os itens do presente; o chat só aceita esse.
    let cartao;
    try { cartao = (await chamarFuncao("pedidos", "criar", { presenteId: p.id, endereco }))?.cartao; }
    catch (e) { bt.disabled = false; toast("Não foi possível montar o pedido: " + erroAmigavel(e)); return; }
    const itens = cartao?.pedido?.itens || [];
    try {
      await mandarMensagem(p.donoId, { tipoArquivo: "cartao", cartao }, `Pedido: ${itens.length} ${itens.length === 1 ? "item" : "itens"} (presente)`,
        cartao?.tipo ? { contexto: { tipo: cartao.tipo, titulo: String(cartao.titulo || p.negocioNome || "Pedido").slice(0, 120) } } : undefined); // cai na aba Negócios da loja
      await chamarFuncao("presentes", "usar", { id: p.id });
      toast("Pedido enviado para a loja!"); fechar();
    } catch (e) { bt.disabled = false; toast("Não foi possível enviar: " + erroAmigavel(e)); }
  });
  bt.id = "prPedirLoja";
  const pe = h("div", "ent-pe"); pe.appendChild(bt); c.appendChild(pe);
}
